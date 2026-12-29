// dependencies
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

// components
import { NestItemSummary } from "../../nest/NestDetailPanel";
import { FactList, ProgressBar } from "../../ui/Display";
import { buttonClasses } from "../../ui/styles";

// utility
import { factRows, type NestItem } from "../../../utility/nest";
import type { TvMazeRawShow } from "../../../utility/interfaces";


// two column add page layout: form on the left, sticky preview on the right
export const AddFormLayout = ({
    header,
    preview,
    children,
}: {
    header?: ReactNode;
    preview: ReactNode;
    children: ReactNode;
}) => (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-16">
        <div className="flex min-w-0 flex-col gap-14">
            {header}
            {children}
        </div>
        <aside className="order-last lg:order-none">
            <div className="lg:sticky lg:top-6">{preview}</div>
        </aside>
    </div>
);


// "Where I'm up to" / "The details" section
export const FormSection = ({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: ReactNode;
}) => (
    <section className="flex flex-col gap-7">
        <div className="flex flex-col gap-2">
            <h2 className="font-display text-3xl font-bold">{title}</h2>
            {subtitle && <p className="text-[16px] text-nest-muted">{subtitle}</p>}
        </div>
        {children}
    </section>
);


// "choosing" = search came back with several hits and we are waiting on the user to pick one
export type GrabState = "idle" | "loading" | "choosing" | "found" | "notFound";

// title input row with the amber grabbit button + lookup status line
export const TitleLookup = ({
    value,
    onChange,
    onGrab,
    grabState,
    source,
    onClear,
    disabledHint,
}: {
    value: string;
    onChange: (value: string) => void;
    onGrab?: () => void;
    grabState: GrabState;
    source: string;
    onClear: () => void;
    disabledHint?: string;
}) => (
    <div className="flex flex-col gap-3">
        <label className="text-[15px] font-semibold" htmlFor="nest-title">Title</label>
        <div className="flex gap-3">
            <input
                id="nest-title"
                value={value}
                placeholder="What are we adding?"
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" && onGrab) {
                        e.preventDefault();
                        onGrab();
                    }
                }}
                className="w-full min-w-0 rounded-2xl border border-nest-line bg-transparent px-5 py-4 text-lg text-nest-text
                placeholder:text-nest-muted/70 focus:outline-none focus:border-nest-amber focus:ring-1 focus:ring-nest-amber"
            />
            <button
                type="button"
                onClick={onGrab}
                disabled={!onGrab || grabState === "loading" || !value.trim()}
                title={disabledHint}
                className={buttonClasses("amber", "lg", "px-8 text-lg rounded-full")}
            >
                {grabState === "loading" ? "Grabbing…" : "Grabbit"}
            </button>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3 text-[15px]">
            <p className={grabState === "notFound" ? "text-nest-danger" : "text-nest-muted"}>
                {disabledHint
                    ? disabledHint
                    : grabState === "choosing"
                        ? `Found a few on ${source}. Pick the right one.`
                    : grabState === "found"
                        ? `Found on ${source}. The details below are filled in.`
                        : grabState === "notFound"
                            ? `Couldn't find that on ${source}. Fill in the details yourself below.`
                            : `Type a title and hit Grabbit to fill in the details from ${source}.`}
            </p>
            {grabState === "found" && (
                <button type="button" onClick={onClear} className={buttonClasses("link")}>
                    Clear and type it in myself
                </button>
            )}
        </div>
    </div>
);


// small list of search hits under the title row, click one to pick it
export const SeriesPicker = ({
    shows,
    onPick,
}: {
    shows: Array<TvMazeRawShow>;
    onPick: (show: TvMazeRawShow) => void;
}) => (
    <ul className="flex flex-col gap-2 mt-[-40px] rounded-2xl border border-nest-line p-2" aria-label="Search results">
        {shows.map((show) => (
            <li key={show.id}>
                <button
                    type="button"
                    onClick={() => onPick(show)}
                    className="flex w-full cursor-pointer items-center gap-4 rounded-xl p-2 text-left transition-colors
                    hover:bg-nest-chip focus:outline-none focus-visible:ring-1 focus-visible:ring-nest-amber"
                >
                    {show.imgUrl ? (
                        <img
                            src={show.imgUrl}
                            alt=""
                            className="h-16 w-11 shrink-0 rounded-md object-cover"
                        />
                    ) : (
                        <div className="h-16 w-11 shrink-0 rounded-md bg-nest-chip" />
                    )}
                    <span className="text-[16px] font-medium">{show.name}</span>
                </button>
            </li>
        ))}
    </ul>
);


// right hand "how it will look in the nest" card
export const AddPreviewPanel = ({
    item,
    submitLabel,
    onSubmit,
    submitting,
    error,
    progressLabel,
}: {
    item: NestItem;
    progressLabel?: string;
    submitLabel: string;
    onSubmit: () => void;
    submitting: boolean;
    error?: string | null;
}) => (
    <div className="flex flex-col gap-7 rounded-3xl bg-nest-panel p-6 sm:p-7">
        <p className="-mb-1 text-[15px] text-nest-muted">How it will look in the nest</p>

        <NestItemSummary item={item} />

        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-[15px]">
                <span className="font-semibold">{item.statusLabel}</span>
                {item.progress.total ? (
                    <span className="text-nest-muted">{item.progress.current} of {item.progress.total}</span>
                ) : null}
            </div>
            <ProgressBar percent={item.progress.percent} />
            <p className="text-[15px] text-nest-muted">{progressLabel ?? item.progress.label}</p>
        </div>

        <FactList rows={factRows(item, "preview")} />

        <div className="flex flex-col items-center gap-5 pt-1">
            {error && <p className="text-[15px] text-nest-danger text-center">{error}</p>}
            <button
                type="button"
                onClick={onSubmit}
                disabled={submitting}
                className={buttonClasses("amber", "lg", "w-full py-4 text-lg")}
            >
                {submitting ? "Saving…" : submitLabel}
            </button>
            <Link to="/" className={buttonClasses("link")}>Back to the nest</Link>
        </div>
    </div>
);
