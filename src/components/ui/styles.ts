// shared tailwind class recipes for the nest UI

export type ButtonVariant = "amber" | "chip" | "outline" | "ghost" | "link" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
    amber: "bg-nest-amber text-nest-bg font-semibold rounded-full hover:bg-nest-amber-hover",
    chip: "bg-nest-chip text-nest-text font-medium rounded-full hover:bg-nest-chip-hover",
    outline: "border border-nest-line text-nest-text font-medium rounded-full hover:border-nest-muted",
    ghost: "text-nest-text font-medium rounded-full hover:bg-nest-chip",
    link: "text-nest-text font-medium underline underline-offset-4 hover:text-nest-amber",
    danger: "text-nest-danger font-medium rounded-full hover:bg-nest-danger/10",
};

const sizeClasses: Record<ButtonSize, string> = {
    sm: "px-4 py-2 text-sm",
    md: "px-5 py-2.5 text-[15px]",
    lg: "px-6 py-3.5 text-base",
};

export const buttonClasses = (variant: ButtonVariant = "chip", size: ButtonSize = "md", extra = "") => {
    const sizing = variant === "link" ? "" : sizeClasses[size];
    return `inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizing} ${extra}`;
};

export const inputClasses = `w-full rounded-xl border border-nest-line bg-transparent px-5 py-3 text-nest-text
    placeholder:text-nest-muted/70 focus:outline-none focus:border-nest-amber focus:ring-1 focus:ring-nest-amber
    transition-colors disabled:opacity-60`;

export const panelClasses = "rounded-3xl bg-nest-panel";
