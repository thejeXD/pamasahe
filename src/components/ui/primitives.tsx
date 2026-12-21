import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-extrabold tracking-[0.1em] uppercase",
  {
    variants: {
      variant: {
        brand: "bg-brand text-white",
        asphalt: "bg-asphalt text-kalsada",
        kalsada: "bg-kalsada text-asphalt",
        cream: "border border-line bg-cream-deep text-ink",
        success: "bg-success-soft text-success border border-success/30",
        discount: "bg-discount-soft text-discount border border-discount/30",
        warning: "bg-warning-soft text-amber-900 border border-warning/40"
      }
    },
    defaultVariants: {
      variant: "cream"
    }
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center border-2 border-asphalt/30 bg-chrome-bright transition-colors data-[state=checked]:border-brand data-[state=checked]:bg-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kalsada disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      className={cn(
        "pointer-events-none block size-4 bg-white shadow transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-kalsada data-[state=unchecked]:translate-x-0.5"
      )}
    />
  </SwitchPrimitive.Root>
));
Switch.displayName = SwitchPrimitive.Root.displayName;

export function SignboardCard({
  className,
  accentColor,
  rivets = false,
  children
}: {
  className?: string;
  accentColor?: string;
  rivets?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "jeepney-board overflow-hidden",
        rivets && "jeepney-board-rivets",
        className
      )}
      style={
        accentColor
          ? { borderTopWidth: "4px", borderTopColor: accentColor }
          : { borderTopWidth: "4px", borderTopColor: "var(--color-asphalt)" }
      }
    >
      {children}
    </section>
  );
}

export const FieldInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "min-h-10 w-full border border-line bg-paper px-3 py-2 text-sm font-medium text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-cream-deep/60 disabled:text-muted",
      className
    )}
    {...props}
  />
));
FieldInput.displayName = "FieldInput";

export const FieldSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "min-h-10 w-full cursor-pointer border border-line bg-paper px-3 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:bg-cream-deep/60",
      className
    )}
    {...props}
  />
));
FieldSelect.displayName = "FieldSelect";
