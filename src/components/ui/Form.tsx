// dependencies
import { useState, type ReactNode, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";

// styles
import { inputClasses } from "./styles";


// label + optional muted hint, e.g. "Notes optional"
export const Field = ({
    label,
    hint,
    children,
    className = "",
    aside,
}: {
    label: string;
    hint?: string;
    children: ReactNode;
    className?: string;
    aside?: ReactNode;
}) => (
    <div className={`flex flex-col gap-2.5 w-full ${className}`}>
        <div className="flex items-end justify-between gap-4">
            <label className="text-[15px] font-semibold text-nest-text">
                {label}
                {hint && <span className="font-normal text-nest-muted"> {hint}</span>}
            </label>
            {aside}
        </div>
        {children}
    </div>
);


export const TextInput = ({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} className={`${inputClasses} ${className}`} />
);


export const TextArea = ({ className = "", rows = 3, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
    <textarea {...props} rows={rows} className={`${inputClasses} resize-y ${className}`} />
);


export const Select = ({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
    <select {...props} className={`nest-select ${inputClasses} cursor-pointer ${className}`}>
        {children}
    </select>
);


// amber number box + slider
export const RatingInput = ({
    label = "My rating",
    value,
    onChange,
    disabled = false,
}: {
    label?: string;
    value: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}) => {
    const safe = isNaN(value) ? 0 : value;
    const fill = `${(safe / 10) * 100}%`;

    return (
        <div className="flex flex-col gap-4 w-full">
            <div className="flex items-center justify-between gap-4">
                <label className="text-[15px] font-semibold">{label}</label>
                <div className="flex items-center gap-2.5">
                    <input
                        type="number"
                        min={0}
                        max={10}
                        step={0.5}
                        disabled={disabled}
                        value={safe === 0 ? "" : safe}
                        placeholder="–"
                        onChange={(e) => {
                            const next = parseFloat(e.target.value);
                            onChange(isNaN(next) ? 0 : Math.min(Math.max(next, 0), 10));
                        }}
                        className="w-24 rounded-xl border border-nest-line bg-transparent px-3 py-2.5 text-center text-xl
                        font-semibold text-nest-amber focus:outline-none focus:border-nest-amber
                        [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="text-nest-muted text-[15px]">out of 10</span>
                </div>
            </div>
            <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                disabled={disabled}
                value={safe}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="nest-range"
                style={{ ["--fill" as string]: fill }}
                aria-label={label}
            />
        </div>
    );
};


// genre chips with remove + an input that adds on Enter
export const ChipInput = ({
    values,
    onChange,
    placeholder = "Add a genre, press Enter",
}: {
    values: string[];
    onChange: (values: string[]) => void;
    placeholder?: string;
}) => {
    const [draft, setDraft] = useState("");

    const addDraft = () => {
        const next = draft.trim();
        if (!next) return;
        if (!values.some((v) => v.toLowerCase() === next.toLowerCase())) onChange([...values, next]);
        setDraft("");
    };

    return (
        <div className="flex flex-wrap items-center gap-2.5">
            {values.map((value) => (
                <span
                    key={value}
                    className="inline-flex items-center gap-2 rounded-full bg-nest-chip-hover px-4 py-2.5 text-[15px] font-medium"
                >
                    {value}
                    <button
                        type="button"
                        aria-label={`Remove ${value}`}
                        className="text-nest-text/80 hover:text-nest-danger cursor-pointer"
                        onClick={() => onChange(values.filter((v) => v !== value))}
                    >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </span>
            ))}
            <input
                value={draft}
                placeholder={placeholder}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addDraft();
                    }
                }}
                onBlur={addDraft}
                className={`${inputClasses} rounded-full py-2.5 flex-1 min-w-48`}
            />
        </div>
    );
};
