import { api } from "@/api";

// online users
export async function getOnlineUsers(venueId: string, token: string) {
    const response = await api.get(`/venue/${venueId}/online-users`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.data) {
        throw new Error("Online siyahısı yüklənmədi.");
    }

    return response.data;
}

// sessions
export async function startSession(data: {
    nickname: string;
    gender: "male" | "female";
    bio: string;
    instagram?: string;
    venueId: string;
    termsAccepted: boolean;
}) {
    const response = await api.post("/sessions/start", data);

    if (!response.data) {
        throw new Error("Sessiya başlatıla bilmədi.");
    }

    return response.data;
}

// match requests
export async function sendMatchRequest(toSessionId: string, token: string) {
    const response = await api.post(
        "/requests/send",
        { toSessionId },
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    if (!response.data) {
        throw new Error("Sorğu göndərilə bilmədi.");
    }

    return response.data;
}

export async function getIncomingCount(token: string) {
    const response = await api.get("/requests/incoming/count", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.data) {
        throw new Error("Sorğu göndərilə bilmədi.");
    }

    return response.data;
}

export async function getIncomingRequests(token: string) {
    const response = await api.get("/requests/incoming", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.data) {
        throw new Error("Sorğu göndərilə bilmədi.");
    }

    return response.data;
}

export async function acceptRequest(requestId: string, token: string) {
    const response = await api.post(
        `/requests/${requestId}/accept`,
        {},
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        },
    );

    if (!response.data) {
        throw new Error("Sorğu qəbul edilə bilmədi.");
    }

    return response.data;
}
