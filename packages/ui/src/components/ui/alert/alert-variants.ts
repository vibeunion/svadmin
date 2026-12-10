import { alertRecipe, type AlertRecipeVariant } from "../../../recipes.js";

export type AlertVariant = AlertRecipeVariant;

export const alertVariants = ({
  variant = "default",
  banner = false,
  class: className = "",
  className: extraClassName = "",
}: { variant?: AlertVariant | null; banner?: boolean; class?: string; className?: string } = {}): string =>
  alertRecipe({
    variant,
    banner,
    classNames: { root: [className, extraClassName].filter(Boolean).join(" ") || undefined },
  }).root;
