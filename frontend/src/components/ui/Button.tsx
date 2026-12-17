import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-slate-900 bg-gradient-to-b from-slate-800 to-slate-950 text-white shadow-2xs hover:from-slate-700 hover:to-slate-900 active:scale-[0.99] disabled:border-slate-300 disabled:from-slate-300 disabled:to-slate-300 disabled:text-slate-500",
  secondary:
    "border border-slate-300 bg-white text-slate-700 shadow-2xs hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99] disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400",
  ghost:
    "border border-transparent bg-transparent text-slate-700 hover:bg-slate-100 active:scale-[0.99] disabled:text-slate-400 disabled:hover:bg-transparent",
  danger:
    "border border-rose-600 bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-2xs hover:from-rose-600 hover:to-rose-700 active:scale-[0.99] disabled:border-rose-300 disabled:from-rose-300 disabled:to-rose-300",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-xs gap-1.5",
  md: "h-9 px-3.5 text-sm gap-2",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled,
  leftIcon,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-medium transition-[transform,opacity,background-color,border-color] duration-150 ease-out cursor-pointer disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
    </button>
  );
}