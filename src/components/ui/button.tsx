"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[background-color,color,box-shadow,transform,border-color] duration-300 ease-out disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985] select-none",
  {
    variants: {
      variant: {
        default:
          "bg-ink text-paper hover:bg-ink/90 shadow-[0_1px_2px_rgba(0,0,0,0.08)]",
        accent:
          "cta-accent bg-[var(--accent-cta)] text-white hover:bg-[var(--accent-cta-hover)] shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--accent-cta)_65%,transparent)] hover:shadow-[0_12px_28px_-12px_color-mix(in_srgb,var(--accent-cta)_70%,transparent)]",
        outline:
          "border border-line bg-transparent text-ink hover:bg-surface-2 hover:border-ink/15",
        subtle:
          "border border-line bg-surface text-ink hover:bg-surface-2 hover:border-ink/20 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
        ghost: "text-ink-soft hover:bg-ink/[0.055] hover:text-ink",
        danger:
          "bg-red-600 text-white hover:bg-red-700 shadow-[0_8px_24px_-10px_rgba(220,38,38,0.6)]",
        link: "text-accent underline-offset-4 hover:underline p-0 h-auto rounded-none",
      },
      size: {
        xs: "h-7 px-2.5 text-[11px]",
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
