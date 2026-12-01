"use client";

export type BannerTone = "info" | "pending" | "success" | "warning" | "error";

interface StatusBannerProps {
  message: string | null;
  tone?: BannerTone;
  // Transaction hash shown with a pending or success message.
  txHash?: string | null;
  // When provided on an error, a Retry action is displayed.
  onRetry?: () => void;
  onDismiss?: () => void;
}

// Tones follow the banner colors in docs/SCENARIOS_AND_UI.md.
const TONES: Record<BannerTone, string> = {
  info: "bg-[#F3F4F6] text-[#2B3647]",
  pending: "bg-[#EEF0FB] text-[#2E3A8C]",
  success: "bg-[#E9F5EF] text-[#11603F]",
  warning: "bg-[#FBF3E4] text-[#7A4B0B]",
  error: "bg-[#FBECEC] text-[#8A1F1F]",
};

export function StatusBanner({ message, tone = "info", txHash, onRetry, onDismiss }: StatusBannerProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      data-tone={tone}
      className={`relative flex flex-wrap items-baseline gap-x-6 gap-y-1 overflow-hidden rounded-md px-4 py-3 text-[14px] leading-snug ${TONES[tone]}`}
    >
      <p className="min-w-0 flex-1">
        {message}
        {txHash && (
          <span className="mt-0.5 block truncate font-[family-name:var(--font-mono)] text-[12px] opacity-70" title={txHash}>
            {txHash}
          </span>
        )}
      </p>
      {onRetry && tone === "error" && (
        <button
          type="button"
          onClick={onRetry}
          className="font-medium underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          Retry
        </button>
      )}
      {onDismiss && tone !== "pending" && (
        <button
          type="button"
          onClick={onDismiss}
          className="opacity-70 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          Dismiss
        </button>
      )}
      {tone === "pending" && (
        // Indeterminate line at the bottom edge while the receipt is awaited.
        <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden" aria-hidden="true">
          <style>{"@keyframes escrow-pending{from{transform:translateX(-100%)}to{transform:translateX(300%)}}"}</style>
          <span className="block h-full w-1/3 animate-[escrow-pending_1.4s_ease-in-out_infinite] bg-current opacity-50 motion-reduce:hidden" />
        </span>
      )}
    </div>
  );
}
