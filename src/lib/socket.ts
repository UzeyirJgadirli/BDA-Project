/**
 * Realtime WebSocket manager.
 *
 * Connects to NEXT_PUBLIC_WS_URL (falls back to deriving wss:// from
 * NEXT_PUBLIC_API_BASE_URL). One singleton per browser tab with auto-reconnect.
 *
 * Supported inbound event types (server → client):
 *   "message" | "new_message" | "chat_message"  – new chat message
 *   "conversation_updated"                        – conversation metadata changed
 *   "presence"                                    – user presence change
 *   "typing"                                      – someone is typing
 *   "pong"                                        – heartbeat reply
 *
 * Outbound event types (client → server):
 *   { type: "auth", token }
 *   { type: "join", conversationId }
 *   { type: "leave", conversationId }
 *   { type: "typing", conversationId }
 *   { type: "ping" }
 */

type Listener = (data: unknown) => void;

const RECONNECT_BASE_DELAY_MS = 2_000;
const RECONNECT_MAX_DELAY_MS = 30_000;
const MAX_RECONNECT_ATTEMPTS = 8;
const PING_INTERVAL_MS = 25_000;

class SocketManager {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<Listener>> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private explicitlyClosed = false;
  private token: string | null = null;
  private reconnectAttempts = 0;

  // ─── Public API ─────────────────────────────────────────────────────────────

  connect(token: string): void {
    if (typeof window === "undefined") return; // SSR guard
    if (this.ws?.readyState === WebSocket.OPEN) return;
    this.token = token;
    this.explicitlyClosed = false;
    this._open();
  }

  disconnect(): void {
    this.explicitlyClosed = true;
    this._clearReconnect();
    this._clearPing();
    this.ws?.close();
    this.ws = null;
  }

  send(data: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  on(event: string, listener: Listener): void {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
  }

  off(event: string, listener: Listener): void {
    this.listeners.get(event)?.delete(listener);
  }

  get connected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private _open(): void {
    const url = this._buildUrl();
    if (!url) return; // WS not configured — silent no-op

    try {
      this.ws = new WebSocket(url);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      // Reset backoff on successful connection
      this.reconnectAttempts = 0;
      // Send auth frame first
      if (this.token) {
        this.send({ type: "auth", token: this.token });
      }
      this._startPing();
      this._emit("_connected", null);
    };

    this.ws.onmessage = (ev) => {
      try {
        const payload = JSON.parse(ev.data as string);
        const eventType: string =
          payload?.type ?? payload?.event ?? payload?.action ?? "";
        this._emit(eventType, payload);
        this._emit("*", payload); // wildcard — useful for debugging
      } catch {
        // ignore malformed frames
      }
    };

    this.ws.onclose = () => {
      this._clearPing();
      this._emit("_disconnected", null);
      if (!this.explicitlyClosed) {
        this._scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      // onerror is always followed by onclose — let onclose handle reconnect
      this.ws?.close();
    };
  }

  private _buildUrl(): string | null {
    // 1) Explicit WS URL
    const explicit = (
      process.env.NEXT_PUBLIC_WS_URL ?? ""
    ).trim();
    if (explicit) {
      const sep = explicit.includes("?") ? "&" : "?";
      return this.token
        ? `${explicit}${sep}token=${encodeURIComponent(this.token)}`
        : explicit;
    }

    // 2) Derive from REST base URL  (http → ws,  https → wss)
    const base = (
      process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
    )
      .trim()
      .replace(/\/$/, "");
    if (!base) return null;

    const wsBase = base
      .replace(/^https:\/\//, "wss://")
      .replace(/^http:\/\//, "ws://");

    return this.token
      ? `${wsBase}/ws?token=${encodeURIComponent(this.token)}`
      : `${wsBase}/ws`;
  }

  private _scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      if (process.env.NODE_ENV !== "production") {
        console.warn(`[WS] Max reconnect attempts (${MAX_RECONNECT_ATTEMPTS}) reached. Giving up.`);
      }
      this._emit("_disconnected", null);
      return;
    }
    const delay = Math.min(
      RECONNECT_BASE_DELAY_MS * Math.pow(2, this.reconnectAttempts),
      RECONNECT_MAX_DELAY_MS,
    );
    this.reconnectAttempts++;
    if (process.env.NODE_ENV !== "production") {
      console.debug(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`);
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this._open();
    }, delay);
  }

  private _clearReconnect(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private _startPing(): void {
    this._clearPing();
    this.pingTimer = setInterval(() => {
      this.send({ type: "ping" });
    }, PING_INTERVAL_MS);
  }

  private _clearPing(): void {
    if (this.pingTimer !== null) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private _emit(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((fn) => {
      try {
        fn(data);
      } catch {
        // prevent one bad listener from killing others
      }
    });
  }
}

// ─── Singleton ───────────────────────────────────────────────────────────────

let _instance: SocketManager | null = null;

/** Returns the app-wide singleton SocketManager instance. */
export function getSocket(): SocketManager {
  if (!_instance) _instance = new SocketManager();
  return _instance;
}
