import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-asphalt/70 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

interface DialogContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  hideCloseButton?: boolean;
  maxWidthClass?: string;
}

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DialogContentProps
>(({ className, children, hideCloseButton = false, maxWidthClass = "max-w-2xl", ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogOverlay />
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-4">
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "relative flex max-h-[92vh] w-full flex-col overflow-hidden border-2 border-asphalt bg-cream shadow-2xl focus:outline-none",
          maxWidthClass,
          className
        )}
        {...props}
      >
        <div className="chrome-trim h-1 w-full shrink-0" aria-hidden="true" />
        {children}
        {!hideCloseButton && (
          <DialogPrimitive.Close
            aria-label="Close dialog"
            className="absolute top-3.5 right-3.5 z-20 inline-flex size-9 items-center justify-center border border-asphalt-soft bg-asphalt-elevated text-cream/80 transition hover:border-kalsada hover:text-kalsada focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kalsada"
          >
            <X className="size-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </div>
  </DialogPrimitive.Portal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

export function DialogHeader({
  className,
  kicker,
  title,
  subtitle,
  children
}: {
  className?: string;
  kicker?: string;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-between gap-3 border-b-2 border-kalsada bg-asphalt px-4 py-3.5 pr-14 text-cream sm:px-6",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <img
          src="/brand/pamasahe-icon.svg"
          alt=""
          aria-hidden="true"
          className="size-9 shrink-0"
        />
        <div className="min-w-0">
          {kicker && (
            <span className="block text-[10px] font-extrabold tracking-[0.16em] text-kalsada uppercase">
              {kicker}
            </span>
          )}
          <DialogPrimitive.Title className="font-signboard truncate text-xl font-extrabold leading-tight tracking-[0.07em] text-white">
            {title}
          </DialogPrimitive.Title>
          {subtitle && (
            <DialogPrimitive.Description className="mt-0.5 truncate text-[11px] font-medium text-chrome">
              {subtitle}
            </DialogPrimitive.Description>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

export function DialogBody({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5", className)}>
      {children}
    </div>
  );
}

export function DialogFooter({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-cream-deep/70 px-4 py-3 sm:px-6",
        className
      )}
    >
      {children}
    </div>
  );
}
