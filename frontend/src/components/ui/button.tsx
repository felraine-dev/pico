import { Slot } from "radix-ui";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";
const styles = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 font-semibold text-sm transition hover:brightness-110 disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        outline: "border bg-card text-foreground",
      },
    },
  },
);
export function Button({
  asChild,
  variant = "default",
  className,
  ...props
}: ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "outline";
}) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component className={cn(styles({ variant }), className)} {...props} />
  );
}
