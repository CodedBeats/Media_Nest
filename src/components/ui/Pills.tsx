// single-select pill group + underline tabs

export interface PillOption<T extends string | number> {
    value: T;
    label: string;
    disabled?: boolean;
}

export const PillGroup = <T extends string | number>({
    options,
    value,
    onChange,
    shape = "pill",
    size = "md",
    ariaLabel,
    className = "flex-wrap",
}: {
    options: Array<PillOption<T>>;
    value: T | null;
    onChange: (value: T) => void;
    shape?: "pill" | "circle";
    size?: "sm" | "md";
    ariaLabel?: string;
    className?: string;
}) => (
    <div className={`flex gap-2.5 ${className}`} role="radiogroup" aria-label={ariaLabel}>
        {options.map((option) => {
            const active = option.value === value;
            const sizing =
                shape === "circle"
                    ? "w-12 h-12 justify-center text-[15px]"
                    : size === "sm"
                        ? "px-4 py-2 text-sm"
                        : "px-5 py-3 text-[15px]";
            return (
                <button
                    key={String(option.value)}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={option.disabled}
                    onClick={() => onChange(option.value)}
                    className={`inline-flex items-center rounded-full font-medium transition-colors whitespace-nowrap
                    disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${sizing}
                    ${active ? "bg-nest-text text-nest-bg" : "bg-nest-chip text-nest-text hover:bg-nest-chip-hover"}`}
                >
                    {option.label}
                </button>
            );
        })}
    </div>
);


export const UnderlineTabs = <T extends string>({
    options,
    value,
    onChange,
}: {
    options: Array<{ value: T; label: string }>;
    value: T;
    onChange: (value: T) => void;
}) => (
    <div className="flex gap-1 overflow-x-auto -mb-px" role="tablist">
        {options.map((option) => {
            const active = option.value === value;
            return (
                <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChange(option.value)}
                    className={`px-3.5 pt-2 pb-3 text-[15px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer
                    ${active ? "border-nest-amber text-nest-amber" : "border-transparent text-nest-muted hover:text-nest-text"}`}
                >
                    {option.label}
                </button>
            );
        })}
    </div>
);
