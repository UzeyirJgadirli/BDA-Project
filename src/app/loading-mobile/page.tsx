import Image from "next/image";
import styles from "./style.module.css";

export default function LoadingMobile() {
    return (
        <div className="relative min-h-screen py-8 px-4">
            <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
                <div className="absolute -left-40 top-0 h-130 w-130 rounded-full bg-yellow-500/20 blur-[140px]" />
                <div className="absolute -bottom-52 -right-40 h-130 w-130 rounded-full bg-emerald-400/20 blur-[160px]" />
                <div className="absolute inset-0 bg-linear-to-b from-white/10 via-transparent to-black/40" />
            </div>
            <div className="max-w-6xl mx-auto flex flex-col gap-16 justify-center items-center absolute inset-0">
                <Image
                    className={styles.loadingMobile}
                    src="/coffee-logo.svg"
                    alt="loading mobile"
                    width={200}
                    height={200}
                />
                <Image
                    className={`${styles.cloud1} absolute top-40 -left-full`}
                    src={"/cloud.svg"}
                    alt="cloud"
                    width={144}
                    height={144}
                />
                <Image
                    className={`${styles.cloud2} absolute bottom-40 -left-full`}
                    src={"/cloud.svg"}
                    alt="cloud"
                    width={144}
                    height={144}
                />
            </div>
        </div>
    );
}
