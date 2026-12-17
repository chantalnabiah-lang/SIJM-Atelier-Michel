import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
const button = cva("btn", {
  variants: { variant: { default: "primary", outline: "outline-btn" } },
});
export function Button({
  asChild,
  variant = "default",
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "outline";
}) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      {...props}
      className={button({ variant, className: props.className })}
    />
  );
}
