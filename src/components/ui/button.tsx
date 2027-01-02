import type { ComponentProps } from "react";

const variants = {
  primary: "bg-forest text-ivory hover:bg-emerald-deep",
  outline: "border border-line bg-white text-forest hover:bg-sage",
  inverse: "bg-ivory text-forest hover:bg-sage",
};

export function buttonStyles(variant: keyof typeof variants = "primary") {
  return `group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold motion-safe:transition-colors focus-visible:outline-forest focus-visible:ring-2 focus-visible:ring-white ${variants[variant]}`;
}

export function Button({
  variant,
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return <button type="button" className={buttonStyles(variant)} {...props} />;
}
