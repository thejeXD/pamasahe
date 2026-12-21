import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUiStore, type ToastVariant } from "@/stores/useUiStore";

const VARIANT_STYLES: Record<ToastVariant, { border: string; icon: React.ComponentType<{ className?: string }>; iconColor: string }> = {
  info: { border: "border-l-brand-bright", icon: Info, iconColor: "text-brand-bright" },
  success: { border: "border-l-success", icon: CheckCircle2, iconColor: "text-success" },
  warning: { border: "border-l-kalsada", icon: AlertCircle, iconColor: "text-amber-700" },
  error: { border: "border-l-discount", icon: AlertCircle, iconColor: "text-discount" }
};

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const swUpdateAvailable = useUiStore((s) => s.swUpdateAvailable);
  const swUpdateHandler = useUiStore((s) => s.swUpdateHandler);
  const setSwUpdateAvailable = useUiStore((s) => s.setSwUpdateAvailable);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="no-print pointer-events-none fixed right-3 bottom-20 z-[100] flex w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-2 md:right-4 md:bottom-4"
    >
      {swUpdateAvailable && (
        <div
          role="status"
          className="pointer-events-auto flex items-center justify-between gap-3 border-2 border-asphalt border-l-4 border-l-kalsada bg-asphalt px-3.5 py-3 text-xs font-semibold text-cream shadow-xl"
        >
          <div className="flex items-center gap-2.5">
            <RefreshCw className="size-4 shrink-0 text-kalsada" />
            <span>A newer version of PAMASAHE is ready offline.</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => swUpdateHandler?.()}
              className="bg-kalsada px-2.5 py-1 text-[11px] font-extrabold text-asphalt hover:bg-[#e5a800]"
            >
              UPDATE
            </button>
            <button
              type="button"
              onClick={() => setSwUpdateAvailable(false)}
              aria-label="Dismiss update notification"
              className="p-1 text-chrome hover:text-white"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {toasts.map((toast) => {
        const cfg = VARIANT_STYLES[toast.variant];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role={toast.variant === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start justify-between gap-3 border border-line border-l-4 bg-paper px-3.5 py-3 text-xs font-semibold text-ink shadow-xl",
              cfg.border
            )}
          >
            <div className="flex items-start gap-2.5">
              <Icon className={cn("mt-0.5 size-4 shrink-0", cfg.iconColor)} />
              {/* Strictly JSX text interpolation — zero innerHTML XSS vector */}
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="grid size-6 shrink-0 place-items-center text-muted hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
