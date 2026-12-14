import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium font-mono-num tracking-tight",
  {
    variants: {
      variant: {
        default: "border-transparent bg-indigo-soft text-indigo-deep",
        amber: "border-transparent bg-amber-soft text-amber",
        green: "border-transparent bg-green-soft text-green",
        red: "border-transparent bg-red-soft text-red",
        outline: "border-border text-ink-soft",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
