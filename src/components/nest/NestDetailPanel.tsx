// dependencies
import { useState } from "react";
import { Link } from "react-router-dom";

// components
import { FactList, GenreChips, Poster, ProgressBar, SaveIndicator } from "../ui/Display";
import { Field, RatingInput, Select, TextArea } from "../ui/Form";
import { buttonClasses } from "../ui/styles";

// hooks
import type { SaveState } from "../../hooks/useNestUpdate";

// utility
import type { MangaItem, MovieItem, SeriesItem } from "../../utility/interfaces";
import {
    STATUS_OPTIONS,
    externalLink,
    eyebrow,
    factRows,
    formatRating,
    parseMangaProgress,
    parseSeriesProgress,
    parseWatchMinutes,
    scoreSource,
    seasonCounts,
    seriesSeasonBreakdown,
    stepPatch,
    yearsLine,
    type NestItem,
} from "../../utility/nest";


// poster + eyebrow + title + description + genres (shared with the add page preview)
export const NestItemSummary = ({ item }: { item: NestItem }) => {
    const years = yearsLine(item);
    const description = item.raw.description;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex gap-5">
                <Poster src={item.imgUrl} title={item.title || "Untitled"} className="aspect-[2/3] w-32 sm:w-36 shrink-0" />
                <div className="flex min-w-0 flex-col justify-end pb-1">
                    <p className="text-[15px] font-semibold text-nest-amber">{eyebrow(item)}</p>
                    <h2 className="mt-1 font-display text-3xl font-bold leading-[1.05] break-words">
                        {item.title || "Untitled"}
                    </h2>
                    {years && <p className="mt-2 text-[15px] text-nest-muted">{years}</p>}
                </div>
            </div>

            {description ? (
                <p className="text-[16px] leading-relaxed text-nest-text/90 line-clamp-6" title={description}>{description}</p>
            ) : (
                <p className="text-[15px] italic text-nest-muted/70">No description yet. It'll show up here once it's added.</p>
            )}

            <GenreChips genres={item.raw.genres} />
        </div>
    );
};


// stepper numbers per kind, e.g. "Season 2 episode" 4 of 10
const stepperInfo = (item: NestItem) => {
    if (item.kind === "series") {
        const s = item.raw as SeriesItem;
        const { season, episode } = parseSeriesProgress(s.progress);
        const count = seasonCounts(s.seriesEpisodeDetails).find((c) => c.season === season)?.count;
        return { label: season > 0 ? `Season ${season} episode` : "Episode", current: episode, total: count };
    }
    if (item.kind === "movie") {
        const m = item.raw as MovieItem;
        return { label: "Minutes watched", current: parseWatchMinutes(m.watchProgressTime), total: m.runtime };
    }
    const { current, total } = parseMangaProgress(item.raw as MangaItem);
    return { label: "Chapter", current, total };
};

const StepButton = ({ onClick, label, primary = false }: { onClick: () => void; label: string; primary?: boolean }) => (
    <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl font-medium transition-colors cursor-pointer
        ${primary ? "bg-nest-amber text-nest-bg hover:bg-nest-amber-hover" : "bg-nest-chip text-nest-text hover:bg-nest-chip-hover"}`}
    >
        {primary ? "+" : "–"}
    </button>
);


export interface NestUpdater {
    save: (item: NestItem, patch: object) => Promise<void>;
    saveDebounced: (item: NestItem, patch: object, field: string, delay?: number) => void;
    remove: (item: NestItem) => Promise<void>;
    saveState: SaveState;
}


// right-hand detail panel for the selected nest item (autosaves when logged in)
const NestDetailPanel = ({
    item,
    canEdit,
    updater,
    onClose,
    onDeleted,
}: {
    item: NestItem;
    canEdit: boolean;
    updater: NestUpdater;
    onClose?: () => void;
    onDeleted?: () => void;
}) => {
    // local state so typing / dragging isn't overwritten by background refetches
    const [rating, setRating] = useState<number>(item.rating);
    const [notes, setNotes] = useState<string>(item.raw.notes ?? "");

    const stepper = stepperInfo(item);
    const link = externalLink(item);
    const score = item.raw.generalScore;
    const seasons = item.kind === "series" ? seriesSeasonBreakdown(item.raw as SeriesItem) : [];

    const handleStep = (delta: number) => {
        const patch = stepPatch(item, delta);
        if (patch) updater.save(item, patch);
    };

    const handleDelete = async () => {
        if (!confirm(`Delete "${item.title}"?`)) return;
        await updater.remove(item);
        onDeleted?.();
    };

    return (
        <div className="flex flex-col gap-8 rounded-3xl bg-nest-panel p-6 sm:p-7">
            {onClose && (
                <div className="flex justify-end -mb-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className={buttonClasses("chip", "sm")}
                    >
                        Close
                    </button>
                </div>
            )}

            <NestItemSummary item={item} />

            {/* status */}
            <Field label="Status">
                {canEdit ? (
                    <Select
                        value={item.statusLabel}
                        onChange={(e) => updater.save(item, { status: e.target.value })}
                    >
                        {STATUS_OPTIONS[item.kind].map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </Select>
                ) : (
                    <p className="text-[16px]">{item.statusLabel}</p>
                )}
            </Field>

            {/* progress */}
            <div className="flex flex-col gap-4">
                <p className="text-[15px] font-semibold">{stepper.label}</p>
                <div className="flex items-center justify-between gap-4">
                    {canEdit && <StepButton label="Step back" onClick={() => handleStep(-1)} />}
                    <p className={`flex-1 ${canEdit ? "text-center" : ""}`}>
                        <span className="font-display text-3xl font-bold">{stepper.current}</span>
                        {stepper.total ? <span className="text-nest-muted text-[16px]"> of {stepper.total}</span> : null}
                    </p>
                    {canEdit && <StepButton label="Step forward" primary onClick={() => handleStep(1)} />}
                </div>

                {item.kind === "series" && seasons.length > 0 ? (
                    <div className="flex max-h-56 flex-col gap-3 overflow-y-auto pr-1">
                        {seasons.map((s) => (
                            <div key={s.season} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3 text-[15px]">
                                <span className="text-nest-muted">Season {s.season}</span>
                                <ProgressBar percent={(s.watched / s.count) * 100} />
                                <span className="text-right text-nest-muted">{s.watched}/{s.count}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <ProgressBar percent={item.progress.percent} />
                )}
            </div>

            {/* scores */}
            <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <p className="text-[15px] font-semibold">
                        General score <span className="font-normal text-nest-muted">{scoreSource(item.kind)}</span>
                    </p>
                    <p className={`font-display text-2xl font-bold ${score ? "" : "text-nest-muted/60"}`}>
                        {score ? score.toFixed(1) : "–"}
                    </p>
                </div>

                {canEdit ? (
                    <RatingInput
                        value={rating}
                        onChange={(next) => {
                            setRating(next);
                            updater.saveDebounced(item, { rating: next }, "rating");
                        }}
                    />
                ) : (
                    <div className="flex items-center justify-between">
                        <p className="text-[15px] font-semibold">My rating</p>
                        <p className="font-display text-2xl font-bold text-nest-amber">{formatRating(item.rating)}</p>
                    </div>
                )}
            </div>

            <div className="border-t border-nest-line/60 pt-7">
                <FactList rows={factRows(item, "panel")} />
            </div>

            {/* notes */}
            {canEdit ? (
                <Field label="Notes">
                    <TextArea
                        value={notes}
                        placeholder="Add a note"
                        rows={4}
                        onChange={(e) => {
                            setNotes(e.target.value);
                            updater.saveDebounced(item, { notes: e.target.value }, "notes", 800);
                        }}
                    />
                </Field>
            ) : (
                item.raw.notes && (
                    <Field label="Notes">
                        <p className="whitespace-pre-line text-[15px] text-nest-text/90">{item.raw.notes}</p>
                    </Field>
                )
            )}

            {/* actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                    {link && (
                        <a href={link.url} target="_blank" rel="noreferrer" className={buttonClasses("chip", "md", "bg-nest-chip-hover")}>
                            {link.label}
                        </a>
                    )}
                    {canEdit && (
                        <Link to={`/add?type=${item.kind}&edit=${item.id}`} className={buttonClasses("outline", "md")}>
                            Edit details
                        </Link>
                    )}
                </div>
                <div className="flex items-center gap-3">
                    <SaveIndicator state={updater.saveState} />
                    {canEdit && (
                        <button type="button" onClick={handleDelete} className={buttonClasses("danger", "md")}>
                            Delete
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NestDetailPanel;
