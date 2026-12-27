// dependencies
import { useState, type ReactNode } from "react";

// utility
import { NOT_ADDED } from "../../utility/nest";


export const ProgressBar = ({ percent, className = "" }: { percent: number; className?: string }) => (
    <div className={`h-1.5 w-full rounded-full bg-nest-line overflow-hidden ${className}`}>
        <div
            className="h-full rounded-full bg-nest-amber transition-[width] duration-300"
            style={{ width: `${Math.min(Math.max(percent, percent > 0 ? 2 : 0), 100)}%` }}
        />
    </div>
);


export const GenreChips = ({ genres }: { genres?: string[] }) => {
    if (!genres || genres.length === 0) return null;
    return (
        <div className="flex flex-wrap gap-2">
            {genres.map((genre) => (
                <span key={genre} className="rounded-full bg-nest-chip px-3.5 py-1.5 text-sm font-medium">
                    {genre}
                </span>
            ))}
        </div>
    );
};


// label / value rows, missing values get a soft default
export const FactList = ({ rows }: { rows: Array<{ label: string; value?: ReactNode }> }) => (
    <dl className="grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-6 gap-y-3 text-[15px]">
        {rows.map((row) => {
            const missing = row.value === undefined || row.value === null || row.value === "";
            return (
                <div key={row.label} className="contents">
                    <dt className="text-nest-muted">{row.label}</dt>
                    <dd className={missing ? "text-nest-muted/60 italic" : "text-nest-text"}>
                        {missing ? NOT_ADDED : row.value}
                    </dd>
                </div>
            );
        })}
    </dl>
);


// geometric placeholder posters in the brand palette
const POSTER_PALETTES = [
    ["#2f7f73", "#174b47", "#eef3ec"],
    ["#d4493a", "#1f5677", "#f3c843"],
    ["#22472f", "#f0883e", "#8ab84a"],
    ["#2b2a33", "#efe3c4", "#e6b34a"],
    ["#3b5068", "#0f1520", "#efe3c4"],
    ["#a5463b", "#233a33", "#5e2a26"],
];

const hashString = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(hash);
};

const PosterArt = ({ seed }: { seed: string }) => {
    const hash = hashString(seed || "nest");
    const [a, b, c] = POSTER_PALETTES[hash % POSTER_PALETTES.length];
    const shape = Math.floor(hash / 7) % 4;

    return (
        <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden>
            <rect width="200" height="300" fill={a} />
            {shape === 0 && (
                <>
                    <rect y="150" width="200" height="150" fill={b} />
                    <circle cx="100" cy="150" r="48" fill={c} />
                </>
            )}
            {shape === 1 && (
                <>
                    <rect y="150" width="200" height="150" fill={b} />
                    <rect x="92" width="16" height="300" fill={c} />
                </>
            )}
            {shape === 2 && (
                <>
                    <circle cx="200" cy="0" r="150" fill={c} opacity="0.9" />
                    <circle cx="0" cy="300" r="170" fill={b} />
                </>
            )}
            {shape === 3 && (
                <>
                    <polygon points="0,300 200,60 200,300" fill={b} />
                    <circle cx="60" cy="80" r="30" fill={c} />
                </>
            )}
        </svg>
    );
};


// cover image with a generated fallback when the url is missing or broken
export const Poster = ({
    src,
    title,
    className = "",
    children,
}: {
    src?: string;
    title: string;
    className?: string;
    children?: ReactNode;
}) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const showImage = !!src && failedSrc !== src;

    return (
        <div className={`relative overflow-hidden rounded-xl bg-nest-chip ${className}`}>
            {showImage ? (
                <img
                    src={src}
                    alt={title}
                    loading="lazy"
                    onError={() => setFailedSrc(src ?? null)}
                    className="absolute inset-0 w-full h-full object-cover"
                />
            ) : (
                <PosterArt seed={title} />
            )}
            {children}
        </div>
    );
};


export const RatingBadge = ({ label }: { label: string }) => (
    <span className="absolute top-2.5 right-2.5 rounded-md bg-nest-bg/90 px-2 py-0.5 text-sm font-semibold text-nest-amber">
        {label}
    </span>
);


export const SaveIndicator = ({ state }: { state: "idle" | "saving" | "saved" | "error" }) => {
    if (state === "idle") return null;
    const text = state === "saving" ? "Saving…" : state === "saved" ? "Saved" : "Couldn't save";
    const color = state === "error" ? "text-nest-danger" : state === "saved" ? "text-nest-green" : "text-nest-muted";
    return <span className={`text-sm ${color}`} aria-live="polite">{text}</span>;
};
