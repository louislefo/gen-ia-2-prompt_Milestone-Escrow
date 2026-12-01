"use client";

interface StatusBannerProps {
  message: string | null;
  tone?: "info" | "success" | "warning" | "error";
}

// TODO (Pair B - Dev 3): Display Pending, Success, Cancelled, and Error recovery messages with Retry action.
export function StatusBanner({ message, tone = "info" }: StatusBannerProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-lg border border-slate-300 bg-slate-100 p-4 text-sm text-slate-800"
      data-tone={tone}
    >
      {message}
    </div>
  );
}
