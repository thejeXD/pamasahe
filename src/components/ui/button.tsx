import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kalsada disabled:pointer-events-none disabled:opacity-50 active:translate-y-[0.5px]",
  {
    variants: {
      variant: {
        primary:
          "bg-brand text-white border border-brand-strong shadow-[inset_0_-3px_0_var(--color-kalsada)] hover:bg-brand-strong",
        asphalt:
          "bg-asphalt text-cream border border-asphalt-soft shadow-[inset_0_-2px_0_var(--color-kalsada)] hover:bg-asphalt-elevated",
        kalsada:
          "bg-kalsada text-asphalt border border-kalsada-strong hover:bg-[#e5a800]",
        outline:
          "bg-paper text-brand border border-line hover:border-brand hover:bg-cream",
        chrome:
          "bg-cream text-ink border border-chrome hover:border-asphalt hover:bg-paper",
        ghost: "text-muted hover:bg-cream-deep/70 hover:text-ink",
        danger:
          "bg-discount-soft text-discount border border-discount/40 hover:bg-discount hover:text-white",
        dangerSolid:
          "bg-discount text-white border border-red-900 hover:bg-red-800"
      },
      size: {
        sm: "min-h-8 px-2.5 text-[11px]",
        md: "min-h-10 px-3.5 text-xs",
        lg: "min-h-12 px-5 text-xs tracking-[0.09em]",
        icon: "size-10 p-0"
      }
    },
    defaultVariants: {
      variant: "outline",
      size: "md"
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
