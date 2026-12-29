// view-model helpers that turn series / movie / manga items into one shape for the nest UI

// utility
import type { MangaItem, MangaItemWithCover, MovieItem, SeriesItem } from "./interfaces";


export type NestKind = "series" | "movie" | "manga";
export type NestBucket = "inProgress" | "planned" | "onHold" | "completed" | "dropped";
export type NestRaw = SeriesItem | MovieItem | MangaItemWithCover;

export interface NestProgress {
    current: number;
    total?: number;
    // e.g. "Season 2, episode 4" / "21 of 45 min" / "Chapter 20 of 1335"
    label: string;
    // 0 - 100
    percent: number;
    // e.g. "+1 episode"
    stepLabel: string;
}

export interface NestItem {
    key: string;
    kind: NestKind;
    id: string;
    title: string;
    imgUrl: string;
    subtitle: string;
    statusLabel: string;
    bucket: NestBucket;
    rating: number;
    updatedAt: number;
    progress: NestProgress;
    raw: NestRaw;
}


// === labels === //
export const KIND_LABELS: Record<NestKind, string> = {
    series: "Series",
    movie: "Movie",
    manga: "Manga",
};

export const STATUS_OPTIONS: Record<NestKind, string[]> = {
    series: ["Watching", "Plan to Watch", "Completed", "Completed and re-watching", "On Hold", "Dropped"],
    movie: ["Watching", "Plan to Watch", "Completed", "Completed and re-watching", "On Hold", "Dropped"],
    manga: ["Reading", "Plan to Read", "Completed", "Completed and re-reading", "On Hold", "Dropped"],
};

export const BUCKET_TABS: Array<{ value: NestBucket | "all"; label: string }> = [
    { value: "all", label: "All" },
    { value: "inProgress", label: "In progress" },
    { value: "planned", label: "Planned" },
    { value: "onHold", label: "On Hold" },
    { value: "completed", label: "Completed" },
    { value: "dropped", label: "Dropped" },
];

export const NOT_ADDED = "Not added yet";

// any old / placeholder status ("Status: None", "none") reads as planned
export const normaliseStatus = (kind: NestKind, status?: string): string => {
    const options = STATUS_OPTIONS[kind];
    if (status && options.includes(status)) return status;
    return options[1];
};

// 

export const statusToBucket = (status: string): NestBucket => {
    switch (status) {
        case "Watching":
        case "Reading":
        case "Completed and re-watching":
        case "Completed and re-reading":
            return "inProgress";
        case "On Hold":
            return "onHold";
        case "Completed":
            return "completed";
        case "Dropped":
            return "dropped";
        default:
            return "planned";
    }
};

export const formatRating = (rating?: number): string => {
    if (typeof rating !== "number" || isNaN(rating) || rating <= 0) return "Unrated";
    return rating.toFixed(1);
};

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

// firestore rejects undefined values, so strip them (and NaN) before saving
export const cleanForSave = <T extends object>(obj: T): T => {
    return Object.fromEntries(
        Object.entries(obj).filter(([, v]) => v !== undefined && !(typeof v === "number" && isNaN(v)))
    ) as T;
};

// "Drama, Sci-fi" <-> ["Drama", "Sci-fi"]
export const splitList = (str: string): string[] =>
    str.split(",").map((s) => s.trim()).filter(Boolean);



// === SERIES === //
type Episode = SeriesItem["seriesEpisodeDetails"][number];

export const sortedEpisodes = (episodes: Episode[] = []): Episode[] =>
    episodes
        .filter((ep) => typeof ep.seasonNum === "number" && typeof ep.episodeNum === "number")
        .slice()
        .sort((a, b) => a.seasonNum - b.seasonNum || a.episodeNum - b.episodeNum);

// "S3 EP4 And Now His Watch is Ended" -> { season: 3, episode: 4, name }
export const parseSeriesProgress = (progress?: string) => {
    const match = /^\s*S(\d+)\s+EP(\d+)\s*(.*)$/.exec(progress ?? "");
    if (!match) return { season: 0, episode: 0, name: "" };
    const name = match[3].trim();
    return {
        season: parseInt(match[1]) || 0,
        episode: parseInt(match[2]) || 0,
        name: name === "episodeTitle" ? "" : name,
    };
};

export const buildSeriesProgress = (season: number, episode: number, name: string) =>
    `S${season} EP${episode} ${name}`.trimEnd();

// episode counts per season, in order
export const seasonCounts = (episodes: Episode[] = []): Array<{ season: number; count: number }> => {
    const counts = new Map<number, number>();
    sortedEpisodes(episodes).forEach((ep) => counts.set(ep.seasonNum, (counts.get(ep.seasonNum) ?? 0) + 1));
    return Array.from(counts.entries()).map(([season, count]) => ({ season, count }));
};

const seriesIndex = (item: SeriesItem): number => {
    const { season, episode } = parseSeriesProgress(item.progress);
    return sortedEpisodes(item.seriesEpisodeDetails).findIndex(
        (ep) => ep.seasonNum === season && ep.episodeNum === episode
    );
};

export const seriesProgress = (item: SeriesItem, status: string): NestProgress => {
    const episodes = sortedEpisodes(item.seriesEpisodeDetails);
    const { season, episode } = parseSeriesProgress(item.progress);
    const total = episodes.length || undefined;
    const index = seriesIndex(item);
    const watched = index >= 0 ? index + 1 : 0;

    let percent = total ? (watched / total) * 100 : 0;
    if (status === "Completed") percent = 100;

    return {
        current: watched,
        total,
        label: season > 0 ? `Season ${season}, episode ${episode}` : "Not started yet",
        percent,
        stepLabel: "+1 episode",
    };
};

// per season watched counts for the detail panel
export const seriesSeasonBreakdown = (item: SeriesItem) => {
    const { season, episode } = parseSeriesProgress(item.progress);
    return seasonCounts(item.seriesEpisodeDetails).map(({ season: s, count }) => {
        let watched = 0;
        if (s < season) watched = count;
        else if (s === season) watched = Math.min(episode, count);
        return { season: s, count, watched };
    });
};

export const seriesNextUp = (item: SeriesItem): string | undefined => {
    const episodes = sortedEpisodes(item.seriesEpisodeDetails);
    const next = episodes[seriesIndex(item) + 1];
    if (!next) return undefined;
    const { season } = parseSeriesProgress(item.progress);
    const name = next.episodeName ? `, ${next.episodeName}` : "";
    return next.seasonNum === season
        ? `Episode ${next.episodeNum}${name}`
        : `Season ${next.seasonNum}, episode ${next.episodeNum}${name}`;
};

// move progress forward / back by n episodes, rolling over seasons
export const stepSeries = (item: SeriesItem, delta: number): string | null => {
    const episodes = sortedEpisodes(item.seriesEpisodeDetails);
    if (episodes.length === 0) return null;
    const index = seriesIndex(item);
    const nextIndex = clamp(index + delta, -1, episodes.length - 1);
    if (nextIndex === index) return null;
    if (nextIndex < 0) return buildSeriesProgress(0, 0, "");
    const ep = episodes[nextIndex];
    return buildSeriesProgress(ep.seasonNum, ep.episodeNum, ep.episodeName ?? "");
};

export const seriesYears = (item: SeriesItem): string | undefined => {
    if (!item.firstAired) return undefined;
    if (item.lastAired && item.lastAired !== item.firstAired) return `${item.firstAired} to ${item.lastAired}`;
    if (item.lastAired || item.seriesStatus === "Finished") return `${item.firstAired}`;
    return `${item.firstAired} to now`;
};



// === MOVIES === //
// "01:05:00" -> 65
export const parseWatchMinutes = (time?: string): number => {
    if (!time) return 0;
    const parts = time.split(":").map((p) => parseInt(p) || 0);
    if (parts.length === 3) return parts[0] * 60 + parts[1] + Math.floor(parts[2] / 60);
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] ?? 0;
};

// 65 -> "01:05:00"
export const formatWatchTime = (minutes: number): string => {
    const m = Math.max(0, Math.round(minutes));
    const pad = (n: number) => n.toString().padStart(2, "0");
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`;
};

export const movieProgress = (item: MovieItem, status: string): NestProgress => {
    const watched = parseWatchMinutes(item.watchProgressTime);
    const total = item.runtime || undefined;
    let percent = total ? (watched / total) * 100 : 0;
    if (status === "Completed") percent = 100;

    return {
        current: watched,
        total,
        label: total ? `${watched} of ${total} min` : watched > 0 ? `${watched} min in` : "Not started yet",
        percent,
        stepLabel: "+5 min",
    };
};

export const stepMovie = (item: MovieItem, delta: number): string | null => {
    const watched = parseWatchMinutes(item.watchProgressTime);
    const next = clamp(watched + delta * 5, 0, item.runtime || Number.MAX_SAFE_INTEGER);
    if (next === watched) return null;
    return formatWatchTime(next);
};



// === MANGA === //
// "20/1335" | "/" | "20" -> { current, total }
export const parseMangaProgress = (item: MangaItem) => {
    const [rawCurrent, rawTotal] = (item.progress ?? "").split("/");
    const current = parseInt(rawCurrent) || 0;
    const total = item.totalChapters || parseInt(rawTotal) || undefined;
    return { current, total };
};

export const buildMangaProgress = (current: number, total?: number) =>
    `${current || ""}/${total || ""}`;

export const mangaProgress = (item: MangaItem, status: string): NestProgress => {
    const { current, total } = parseMangaProgress(item);
    let percent = total ? (current / total) * 100 : 0;
    if (status === "Completed") percent = 100;

    return {
        current,
        total,
        label: current > 0 ? (total ? `Chapter ${current} of ${total}` : `Chapter ${current}`) : "Not started yet",
        percent,
        stepLabel: "+1 chapter",
    };
};

export const stepManga = (item: MangaItem, delta: number): string | null => {
    const { current, total } = parseMangaProgress(item);
    const next = clamp(current + delta, 0, total || Number.MAX_SAFE_INTEGER);
    if (next === current) return null;
    return buildMangaProgress(next, total);
};



// === MAPPERS === //
export const fromSeries = (item: SeriesItem): NestItem => {
    const status = normaliseStatus("series", item.status);
    const { season } = parseSeriesProgress(item.progress);
    const seasons = seasonCounts(item.seriesEpisodeDetails).length;
    return {
        key: `series:${item.id}`,
        kind: "series",
        id: item.id ?? "",
        title: item.title,
        imgUrl: item.imgUrl ?? "",
        subtitle: season > 0 ? `Season ${season}` : seasons > 0 ? `${seasons} season${seasons === 1 ? "" : "s"}` : "Series",
        statusLabel: status,
        bucket: statusToBucket(status),
        rating: item.rating ?? 0,
        updatedAt: item.updatedAt ?? 0,
        progress: seriesProgress(item, status),
        raw: item,
    };
};

export const fromMovie = (item: MovieItem): NestItem => {
    const status = normaliseStatus("movie", item.status);
    const subtitle = [item.director, item.year || undefined].filter(Boolean).join(", ");
    return {
        key: `movie:${item.id}`,
        kind: "movie",
        id: item.id ?? "",
        title: item.title,
        imgUrl: item.imgUrl ?? "",
        subtitle: subtitle || "Movie",
        statusLabel: status,
        bucket: statusToBucket(status),
        rating: item.rating ?? 0,
        updatedAt: item.updatedAt ?? 0,
        progress: movieProgress(item, status),
        raw: item,
    };
};

export const fromManga = (item: MangaItemWithCover): NestItem => {
    const status = normaliseStatus("manga", item.status);
    const cover = item.coverUrl && item.coverUrl !== "/fallback-cover.png" ? item.coverUrl : item.imgUrl;
    return {
        key: `manga:${item.id}`,
        kind: "manga",
        id: item.id ?? "",
        title: item.title,
        imgUrl: cover ?? "",
        subtitle: item.author || "Manga",
        statusLabel: status,
        bucket: statusToBucket(status),
        rating: item.rating ?? 0,
        updatedAt: item.updatedAt ?? 0,
        progress: mangaProgress(item, status),
        raw: item,
    };
};

// eyebrow above the title, e.g. "Series, releasing"
export const eyebrow = (item: NestItem): string => {
    if (item.kind === "series") {
        const s = (item.raw as SeriesItem).seriesStatus;
        return s ? `Series, ${s.toLowerCase()}` : "Series";
    }
    if (item.kind === "movie") {
        const year = (item.raw as MovieItem).year;
        return year ? `Movie, ${year}` : "Movie";
    }
    return "Manga";
};

// small line under the title
export const yearsLine = (item: NestItem): string | undefined => {
    if (item.kind === "series") return seriesYears(item.raw as SeriesItem);
    if (item.kind === "movie") {
        const m = item.raw as MovieItem;
        return [m.director, m.runtime ? `${m.runtime} min` : undefined].filter(Boolean).join(" · ") || undefined;
    }
    return (item.raw as MangaItem).author || undefined;
};

export const externalLink = (item: NestItem): { label: string; url: string } | undefined => {
    if (item.kind === "series") {
        const id = (item.raw as SeriesItem).tvMazeID;
        return id ? { label: "View on TVmaze", url: `https://www.tvmaze.com/shows/${id}` } : undefined;
    }
    if (item.kind === "movie") {
        const id = (item.raw as MovieItem).imdbID;
        return id ? { label: "View on IMDb", url: `https://www.imdb.com/title/${id}/` } : undefined;
    }
    const url = (item.raw as MangaItem).readMangaUrl;
    return url ? { label: "Continue reading", url } : undefined;
};

// step progress for any kind, returns the firestore patch or null if nothing changed
export const stepPatch = (item: NestItem, delta: number): Record<string, string> | null => {
    if (item.kind === "series") {
        const progress = stepSeries(item.raw as SeriesItem, delta);
        return progress === null ? null : { progress };
    }
    if (item.kind === "movie") {
        const watchProgressTime = stepMovie(item.raw as MovieItem, delta);
        return watchProgressTime === null ? null : { watchProgressTime };
    }
    const progress = stepManga(item.raw as MangaItem, delta);
    return progress === null ? null : { progress };
};



// === FACTS === //
const episodesFact = (item: SeriesItem): string | undefined => {
    const total = sortedEpisodes(item.seriesEpisodeDetails).length;
    const seasons = seasonCounts(item.seriesEpisodeDetails).length;
    const length = item.episodeLength;
    if (total && seasons) {
        const base = `${total} in ${seasons} season${seasons === 1 ? "" : "s"}`;
        return length ? `${base}, about ${length} min each` : base;
    }
    return length ? `About ${length} min each` : undefined;
};

export const scoreSource = (kind: NestKind): string =>
    kind === "series" ? "TVmaze" : kind === "movie" ? "IMDb" : "AniList";

// label / value rows for the detail panel ("panel") or the add page preview ("preview")
export const factRows = (item: NestItem, variant: "panel" | "preview" = "panel"): Array<{ label: string; value?: string }> => {
    let rows: Array<{ label: string; value?: string }> = [];

    if (item.kind === "series") {
        const s = item.raw as SeriesItem;
        rows = variant === "panel"
            ? [
                { label: "Next up", value: item.bucket === "completed" ? "All caught up" : seriesNextUp(s) },
                { label: "Creator", value: s.creators },
                { label: "Episodes", value: episodesFact(s) },
                { label: "Cast", value: s.cast },
            ]
            : [
                { label: "Creators", value: s.creators },
                { label: "Cast", value: s.cast },
                { label: "Episodes", value: episodesFact(s) },
            ];
    } else if (item.kind === "movie") {
        const m = item.raw as MovieItem;
        rows = [
            { label: "Director", value: m.director },
            { label: "Runtime", value: m.runtime ? `${m.runtime} min` : undefined },
            { label: "Cast", value: m.cast },
        ];
    } else {
        const m = item.raw as MangaItem;
        const { total } = parseMangaProgress(m);
        rows = [
            { label: "Author", value: m.author },
            { label: "Chapters", value: total ? `${total} chapters` : undefined },
        ];
    }

    if (variant === "preview") {
        const score = item.raw.generalScore;
        rows.push(
            { label: "General score", value: score ? `${score} on ${scoreSource(item.kind)}` : undefined },
            { label: "My rating", value: item.rating > 0 ? formatRating(item.rating) : "Unrated" },
        );
    }

    return rows;
};
