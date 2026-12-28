import { PALETTE_DATA_COLOR_VARS } from "../../../palette-color-classes.js";

export type AvatarSize = "mini" | "small" | "sm" | "default" | "large" | "lg" | "xl" | number;
export type AvatarShape = "circle" | "square";

const SIZE_CLASS_MAP: Record<string, string> = {
  mini: "mini",
  small: "sm",
  sm: "sm",
  default: "default",
  large: "lg",
  lg: "lg",
  xl: "xl",
};

const SIZE_UTILITY_MAP: Record<string, string> = {
  mini: "size-6 text-xs",
  sm: "size-8",
  default: "size-10",
  lg: "size-12",
  xl: "size-16",
};

export const avatarVariants = ({
  size = "default", shape = "circle", class: className = "", className: extraClassName = "",
}: { size?: AvatarSize | null; shape?: AvatarShape | null; class?: string; className?: string } = {}): string => {
  const sizeClass = typeof size === "string" && size in SIZE_CLASS_MAP ? SIZE_CLASS_MAP[size] : undefined;
  return [
    `svadmin-avatar flex shrink-0 overflow-hidden select-none items-center justify-center data-[size=mini]:size-6 data-[size=mini]:text-xs data-[size=small]:size-8 data-[size=sm]:size-8 data-[size=large]:size-12 data-[size=lg]:size-12 data-[size=xl]:size-16 data-[shape=square]:rounded-md ${PALETTE_DATA_COLOR_VARS} data-[color]:border-[var(--_sv-bd)] data-[color]:bg-[var(--_sv-bg)] data-[color]:text-[var(--_sv-fg)] [&[data-color]_.svadmin-avatar-fallback]:bg-[var(--_sv-bg)] [&[data-color]_.svadmin-avatar-fallback]:text-[var(--_sv-fg)]`,
    sizeClass && `svadmin-avatar-size--${sizeClass}`,
    sizeClass && SIZE_UTILITY_MAP[sizeClass],
    shape && `svadmin-avatar-shape--${shape}`,
    shape === "square" ? "rounded-md" : "rounded-full",
    className,
    extraClassName,
  ].filter(Boolean).join(" ");
};
