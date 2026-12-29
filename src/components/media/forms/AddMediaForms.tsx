// dependencies
import { useEffect, useState, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"

// components
import { AddFormLayout, AddPreviewPanel, FormSection, SeriesPicker, TitleLookup, type GrabState } from "./AddFormParts"
import { ChipInput, Field, RatingInput, Select, TextArea, TextInput } from "../../ui/Form"
import { PillGroup } from "../../ui/Pills"

// api
import {
    createMangaItem,
    createMovieItem,
    createSeriesItem,
    updateMangaItemByID,
    updateMovieItemByID,
    updateSeriesItemByID,
} from "../../../apis/firebase/firestore"

// utility
import { type MangaItem, type MovieItem, type SeriesAiringStatus, type SeriesItem, type TvMazeRawShow } from "../../../utility/interfaces"
import { checkEmptyInput } from "../../../utility/manipulateStr"
import { fetchMovieDataAPI, fetchMultipleSeries, fetchSeriesDataByID } from "../../../utility/fetchHelpers"
import {
    STATUS_OPTIONS,
    buildMangaProgress,
    cleanForSave,
    formatWatchTime,
    fromManga,
    fromMovie,
    fromSeries,
    normaliseStatus,
    parseMangaProgress,
    parseSeriesProgress,
    parseWatchMinutes,
} from "../../../utility/nest"


interface AddFormProps<T> {
    editItem?: T;
    header?: ReactNode;
}

// "" -> undefined, "8.5" -> 8.5
const toNum = (value: string): number | undefined => {
    const n = parseFloat(value);
    return isNaN(n) ? undefined : n;
};

const SAVE_ERROR = "Couldn't save that. Try again in a moment.";

const statusPills = (kind: "series" | "movie" | "manga") =>
    STATUS_OPTIONS[kind].map((s) => ({ value: s, label: s }));



// add / edit manga form
const EMPTY_MANGA: MangaItem = {
    mangadexID: "",
    title: "",
    author: "",
    status: "Plan to Read",
    rating: 0,
    progress: "/",
    imgUrl: "",
    readMangaUrl: "",
};

export const AddMangaForm = ({ editItem, header }: AddFormProps<MangaItem>) => {
    // react query
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const isEdit = !!editItem?.id;

    // state
    const [formData, setFormData] = useState<MangaItem>(editItem ?? EMPTY_MANGA);
    const [statusLabelState, setStatusLabelState] = useState<string>(normaliseStatus("manga", editItem?.status));
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const { current: chaptersRead, total: totalChapters } = parseMangaProgress(formData);

    // handle set status
    const handleSetStatus = (status: string) => {
        setStatusLabelState(status);
        setFormData({ ...formData, status: status });
    };

    const handleClear = () => {
        setFormData({ ...EMPTY_MANGA, id: formData.id, title: formData.title, status: statusLabelState, rating: formData.rating, notes: formData.notes });
    };

    // handle create / update manga item
    const handleSaveMangaItem = async () => {
        // validate form data
        if (
            !checkEmptyInput(formData.title) ||
            !checkEmptyInput(formData.author)
        ) {
            setError("Manga needs a title and an author.");
            return;
        }

        const { id, ...rest } = formData;
        const payload = cleanForSave({ ...rest, status: statusLabelState, updatedAt: Date.now() });

        setSubmitting(true);
        setError(null);
        try {
            if (isEdit && id) await updateMangaItemByID(id, payload);
            else await createMangaItem(payload);

            // background refetch
            queryClient.invalidateQueries({ queryKey: ["mangaItems"] });
            navigate(isEdit ? `/?type=manga&item=manga:${id}` : "/?type=manga");
        } catch (error) {
            console.error("Failed to save manga:", error);
            setError(SAVE_ERROR);
            setSubmitting(false);
        }
    };

    const previewItem = fromManga({
        ...formData,
        id: formData.id ?? "preview",
        status: statusLabelState,
        coverUrl: formData.imgUrl ?? "",
    });

    return (
        <AddFormLayout
            header={header}
            preview={
                <AddPreviewPanel
                    item={previewItem}
                    submitLabel={isEdit ? "Save changes" : "Add to nest"}
                    onSubmit={handleSaveMangaItem}
                    submitting={submitting}
                    error={error}
                />
            }
        >
            <TitleLookup
                value={formData.title}
                onChange={(title) => setFormData({ ...formData, title })}
                grabState="idle"
                source="AniList"
                onClear={handleClear}
                disabledHint="AniList lookup is coming soon. Fill in the details yourself for now."
            />

            <FormSection title="Where I'm up to">
                <Field label="My status">
                    <PillGroup options={statusPills("manga")} value={statusLabelState} onChange={handleSetStatus} ariaLabel="My status" />
                </Field>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <Field label="Chapters read">
                        <TextInput
                            type="number"
                            min={0}
                            value={chaptersRead || ""}
                            placeholder="0"
                            onChange={(e) => setFormData({ ...formData, progress: buildMangaProgress(toNum(e.target.value) ?? 0, totalChapters) })}
                        />
                    </Field>
                    <Field label="Total chapters" hint="if known">
                        <TextInput
                            type="number"
                            min={0}
                            value={totalChapters ?? ""}
                            placeholder="?"
                            onChange={(e) => {
                                const total = toNum(e.target.value);
                                setFormData({ ...formData, totalChapters: total, progress: buildMangaProgress(chaptersRead, total) });
                            }}
                        />
                    </Field>
                </div>

                <RatingInput value={formData.rating} onChange={(rating) => setFormData({ ...formData, rating })} />

                <Field label="Notes" hint="optional">
                    <TextArea value={formData.notes ?? ""} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </Field>
            </FormSection>

            <FormSection title="The details" subtitle="Fill in what you know. The rest can come later.">
                <Field label="Description">
                    <TextArea rows={4} value={formData.description ?? ""} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                </Field>

                <Field label="Genres">
                    <ChipInput values={formData.genres ?? []} onChange={(genres) => setFormData({ ...formData, genres })} />
                </Field>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <Field label="Author">
                        <TextInput value={formData.author} placeholder="Who wrote it?" onChange={(e) => setFormData({ ...formData, author: e.target.value })} />
                    </Field>
                    <Field label="General score" hint="out of 10">
                        <TextInput type="number" step={0.1} value={formData.generalScore ?? ""} onChange={(e) => setFormData({ ...formData, generalScore: toNum(e.target.value) })} />
                    </Field>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <Field label="Cover image">
                        <TextInput value={formData.imgUrl ?? ""} placeholder="Image URL" onChange={(e) => setFormData({ ...formData, imgUrl: e.target.value })} />
                    </Field>
                    <Field label="Read online" hint="link">
                        <TextInput value={formData.readMangaUrl ?? ""} placeholder="https://" onChange={(e) => setFormData({ ...formData, readMangaUrl: e.target.value })} />
                    </Field>
                </div>
            </FormSection>
        </AddFormLayout>
    );
};



// add / edit tv series form
const EMPTY_SERIES: SeriesItem = {
    tvMazeID: 0,
    title: "",
    status: "Plan to Watch",
    rating: 0,
    progress: "",
    imgUrl: "",
    seriesEpisodeDetails: [],
};

const SERIES_STATUS_OPTIONS: Array<{ value: SeriesAiringStatus; label: string }> = [
    { value: "Releasing", label: "Releasing" },
    { value: "Finished", label: "Finished" },
    { value: "On a break", label: "On a break" },
    { value: "Upcoming", label: "Upcoming" },
];

export const AddSeriesForm = ({ editItem, header }: AddFormProps<SeriesItem>) => {
    // react query
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const isEdit = !!editItem?.id;
    const initialProgress = parseSeriesProgress(editItem?.progress);

    // state
    const [formData, setFormData] = useState<SeriesItem>(editItem ?? EMPTY_SERIES);
    const [statusLabelState, setStatusLabelState] = useState<string>(normaliseStatus("series", editItem?.status));
    const [seasonProgress, setSeasonProgress] = useState<string>(`S${initialProgress.season}`)
    const [episodeProgress, setEpisodeProgress] = useState<string>(`EP${initialProgress.episode}`)
    const [episodeTitle, setEpisodeTitle] = useState<string>(initialProgress.name)
    const [grabState, setGrabState] = useState<GrabState>("idle");
    const [grabbedSeriesList, setGrabbedSeriesList] = useState<Array<TvMazeRawShow>>([]);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);


    // get all seasons
    const seasonOptions = Array.from(
        new Set(formData.seriesEpisodeDetails.map(ep => ep.seasonNum))
    ).map(num => `S${num}`);
    // get episode options based on season
    const filteredEpisodes = formData.seriesEpisodeDetails.filter(
        ep => ep.seasonNum === Number(seasonProgress.replace("S", ""))
    );
    const episodeOptions = filteredEpisodes.map(ep => `EP${ep.episodeNum}`);

    // find and set episode title on episode selection
    useEffect(() => {
        if (!seasonProgress || !episodeProgress) return;

        const selectedSeason = Number(seasonProgress.replace("S", ""));
        const selectedEpisode = Number(episodeProgress.replace("EP", ""));

        const match = formData.seriesEpisodeDetails.find(
            ep => ep.seasonNum === selectedSeason && ep.episodeNum === selectedEpisode
        );

        if (match) setEpisodeTitle(match.episodeName)
    }, [seasonProgress, episodeProgress, formData.seriesEpisodeDetails]);



    // handle set status
    const handleSetStatus = (status: string) => {
        setStatusLabelState(status);
        setFormData({ ...formData, status: status });
    };

    // pick a season, start at its first episode
    const handleSetSeason = (season: string) => {
        setSeasonProgress(season);
        const firstEpisode = formData.seriesEpisodeDetails.find(ep => `S${ep.seasonNum}` === season);
        setEpisodeProgress(firstEpisode ? `EP${firstEpisode.episodeNum}` : "");
        setEpisodeTitle(firstEpisode?.episodeName ?? "");
    };

    // search tv maze, then let the user pick which show they meant
    const grabSeries = async () => {
        setGrabState("loading");
        setGrabbedSeriesList([]);
        const series = await fetchMultipleSeries(formData.title);

        // up to 5 results from search
        if (series && series.length > 0) {
            setGrabbedSeriesList(series);
            setGrabState("choosing");
        } else {
            setGrabState("notFound");
        }
    }

    // fetch full data for the picked show
    const pickSeries = async (picked: TvMazeRawShow) => {
        setError(null);
        setGrabState("loading");
        const series = await fetchSeriesDataByID(picked.id);

        if (series) {
            setFormData((prev) => ({ ...series, id: prev.id, status: statusLabelState, rating: prev.rating, notes: prev.notes }));
            setGrabbedSeriesList([]);
            setGrabState("found");
        } else {
            // keep the list so they you try another
            setGrabState("choosing");
            setError("Couldn't load that show. Try another or try again.");
        }
    }

    const handleClear = () => {
        setFormData({ ...EMPTY_SERIES, id: formData.id, title: formData.title, status: statusLabelState, rating: formData.rating, notes: formData.notes });
        setSeasonProgress("S0");
        setEpisodeProgress("EP0");
        setEpisodeTitle("");
        setGrabbedSeriesList([]);
        setGrabState("idle");
    };

    // concat season, episode and title together
    const concatProgress = `${seasonProgress} ${episodeProgress} ${episodeTitle}`

    // handle create / update series item
    const handleSaveSeriesItem = async () => {
        // validate form data
        if (!checkEmptyInput(formData.title)) {
            setError("Give it a title first.");
            return;
        }

        const { id, ...rest } = formData;
        const payload = cleanForSave({
            ...rest,
            status: statusLabelState,
            progress: concatProgress,
            updatedAt: Date.now(),
        });

        setSubmitting(true);
        setError(null);
        try {
            if (isEdit && id) await updateSeriesItemByID(id, payload)
            else await createSeriesItem(payload)

            // background refetch
            queryClient.invalidateQueries({ queryKey: ["seriesItems"] })
            navigate(isEdit ? `/?type=series&item=series:${id}` : "/?type=series");
        } catch (error) {
            console.error("Failed to save Series:", error)
            setError(SAVE_ERROR);
            setSubmitting(false);
        }
    }

    const previewItem = fromSeries({
        ...formData,
        id: formData.id ?? "preview",
        status: statusLabelState,
        progress: concatProgress,
    });
    const previewProgressLabel = episodeTitle && previewItem.progress.label.startsWith("Season")
        ? `${previewItem.progress.label}: ${episodeTitle}`
        : undefined;

    return (
        <AddFormLayout
            header={header}
            preview={
                <AddPreviewPanel
                    item={previewItem}
                    progressLabel={previewProgressLabel}
                    submitLabel={isEdit ? "Save changes" : "Add to nest"}
                    onSubmit={handleSaveSeriesItem}
                    submitting={submitting}
                    error={error}
                />
            }
        >
            <TitleLookup
                value={formData.title}
                onChange={(title) => setFormData({ ...formData, title })}
                onGrab={grabSeries}
                grabState={grabState}
                source="TVmaze"
                onClear={handleClear}
            />

            {grabState === "choosing" && (
                <SeriesPicker shows={grabbedSeriesList} onPick={pickSeries} />
            )}

            <FormSection title="Where I'm up to">
                <Field label="My status">
                    <PillGroup options={statusPills("series")} value={statusLabelState} onChange={handleSetStatus} ariaLabel="My status" />
                </Field>

                <Field label="Season">
                    {seasonOptions.length > 0 ? (
                        <PillGroup
                            shape="circle"
                            options={seasonOptions.map((s) => ({ value: s, label: s.replace("S", "") }))}
                            value={seasonProgress}
                            onChange={handleSetSeason}
                            ariaLabel="Season"
                        />
                    ) : (
                        <p className="text-[15px] text-nest-muted">Grabbit a show to pick a season and episode.</p>
                    )}
                </Field>

                <Field label="Last episode watched">
                    <Select
                        value={episodeOptions.includes(episodeProgress) ? episodeProgress : ""}
                        disabled={filteredEpisodes.length === 0}
                        onChange={(e) => setEpisodeProgress(e.target.value)}
                    >
                        <option value="" disabled>
                            {filteredEpisodes.length === 0 ? "Pick a season first" : "Pick an episode"}
                        </option>
                        {filteredEpisodes.map((ep) => (
                            <option key={`${ep.seasonNum}-${ep.episodeNum}`} value={`EP${ep.episodeNum}`}>
                                {ep.episodeNum}. {ep.episodeName}
                            </option>
                        ))}
                    </Select>
                </Field>

                <RatingInput value={formData.rating} onChange={(rating) => setFormData({ ...formData, rating })} />

                <Field label="Notes" hint="optional">
                    <TextArea value={formData.notes ?? ""} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </Field>
            </FormSection>

            <FormSection
                title="The details"
                subtitle={grabState === "found"
                    ? "Filled in from TVmaze. Change anything that looks off."
                    : "Fill in what you know. The rest can come later."}
            >
                <Field label="Description">
                    <TextArea rows={4} value={formData.description ?? ""} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                </Field>

                <Field label="Genres">
                    <ChipInput values={formData.genres ?? []} onChange={(genres) => setFormData({ ...formData, genres })} />
                </Field>

                <Field label="Series status">
                    <PillGroup
                        options={SERIES_STATUS_OPTIONS}
                        value={formData.seriesStatus ?? null}
                        onChange={(seriesStatus) => setFormData({ ...formData, seriesStatus })}
                        ariaLabel="Series status"
                    />
                </Field>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <Field label="General score" hint="TVmaze, out of 10">
                        <TextInput type="number" step={0.1} value={formData.generalScore ?? ""} onChange={(e) => setFormData({ ...formData, generalScore: toNum(e.target.value) })} />
                    </Field>
                    <Field label="Creator">
                        <TextInput value={formData.creators ?? ""} onChange={(e) => setFormData({ ...formData, creators: e.target.value })} />
                    </Field>
                    <Field label="First aired">
                        <TextInput type="number" value={formData.firstAired ?? ""} placeholder="Year" onChange={(e) => setFormData({ ...formData, firstAired: toNum(e.target.value) })} />
                    </Field>
                    <Field label="Last year" hint="if finished">
                        <TextInput type="number" value={formData.lastAired ?? ""} placeholder="Year" onChange={(e) => setFormData({ ...formData, lastAired: toNum(e.target.value) })} />
                    </Field>
                    <Field label="Episode length" hint="minutes">
                        <TextInput type="number" value={formData.episodeLength ?? ""} onChange={(e) => setFormData({ ...formData, episodeLength: toNum(e.target.value) })} />
                    </Field>
                </div>

                <Field label="Cast">
                    <TextInput value={formData.cast ?? ""} placeholder="Names, separated by commas" onChange={(e) => setFormData({ ...formData, cast: e.target.value })} />
                </Field>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <Field label="Cover image">
                        <TextInput value={formData.imgUrl ?? ""} placeholder="Image URL" onChange={(e) => setFormData({ ...formData, imgUrl: e.target.value })} />
                    </Field>
                    <Field label="TVmaze ID">
                        <TextInput type="number" value={formData.tvMazeID || ""} onChange={(e) => setFormData({ ...formData, tvMazeID: toNum(e.target.value) ?? 0 })} />
                    </Field>
                </div>
            </FormSection>
        </AddFormLayout>
    );
};



// add / edit movie form
const EMPTY_MOVIE: MovieItem = {
    title: "",
    imgUrl: "",
    year: 0,
    director: "",
    status: "Plan to Watch",
    rating: 0,
};

export const AddMovieForm = ({ editItem, header }: AddFormProps<MovieItem>) => {
    // react query
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const isEdit = !!editItem?.id;

    // state
    const [formData, setFormData] = useState<MovieItem>(editItem ?? EMPTY_MOVIE);
    const [statusLabelState, setStatusLabelState] = useState<string>(normaliseStatus("movie", editItem?.status));
    const [grabState, setGrabState] = useState<GrabState>("idle");
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);



    // handle set status
    const handleSetStatus = (status: string) => {
        setStatusLabelState(status);
        setFormData({ ...formData, status: status });
    };

    // use OMDB api to get data on show (keeps what I've already set for my own tracking)
    const grabMovie = async () => {
        setGrabState("loading");
        const show = await fetchMovieDataAPI(formData.title);
        if (show) {
            setFormData((prev) => ({
                ...show,
                id: prev.id,
                status: statusLabelState,
                rating: prev.rating,
                notes: prev.notes,
                watchProgressTime: prev.watchProgressTime ?? show.watchProgressTime,
            }));
            setGrabState("found");
        } else {
            setGrabState("notFound");
        }
    }

    const handleClear = () => {
        setFormData({ ...EMPTY_MOVIE, id: formData.id, title: formData.title, status: statusLabelState, rating: formData.rating, notes: formData.notes, watchProgressTime: formData.watchProgressTime });
        setGrabState("idle");
    };

    // handle create / update movie item
    const handleSaveMovieItem = async () => {
        // validate form data
        if (!checkEmptyInput(formData.title)) {
            setError("Give it a title first.");
            return;
        }

        const { id, ...rest } = formData;
        const payload = cleanForSave({ ...rest, status: statusLabelState, updatedAt: Date.now() });

        setSubmitting(true);
        setError(null);
        try {
            if (isEdit && id) await updateMovieItemByID(id, payload)
            else await createMovieItem(payload)

            // background refetch
            queryClient.invalidateQueries({ queryKey: ["movieItems"] });
            navigate(isEdit ? `/?type=movie&item=movie:${id}` : "/?type=movie");
        } catch (error) {
            console.error("Failed to save movie:", error)
            setError(SAVE_ERROR);
            setSubmitting(false);
        }
    }

    const previewItem = fromMovie({ ...formData, id: formData.id ?? "preview", status: statusLabelState });

    return (
        <AddFormLayout
            header={header}
            preview={
                <AddPreviewPanel
                    item={previewItem}
                    submitLabel={isEdit ? "Save changes" : "Add to nest"}
                    onSubmit={handleSaveMovieItem}
                    submitting={submitting}
                    error={error}
                />
            }
        >
            <TitleLookup
                value={formData.title}
                onChange={(title) => setFormData({ ...formData, title })}
                onGrab={grabMovie}
                grabState={grabState}
                source="OMDb"
                onClear={handleClear}
            />

            <FormSection title="Where I'm up to">
                <Field label="My status">
                    <PillGroup options={statusPills("movie")} value={statusLabelState} onChange={handleSetStatus} ariaLabel="My status" />
                </Field>

                <Field label="Minutes watched" hint={formData.runtime ? `of ${formData.runtime}` : undefined}>
                    <TextInput
                        type="number"
                        min={0}
                        value={parseWatchMinutes(formData.watchProgressTime) || ""}
                        placeholder="0"
                        onChange={(e) => setFormData({ ...formData, watchProgressTime: formatWatchTime(toNum(e.target.value) ?? 0) })}
                    />
                </Field>

                <RatingInput value={formData.rating} onChange={(rating) => setFormData({ ...formData, rating })} />

                <Field label="Notes" hint="optional">
                    <TextArea value={formData.notes ?? ""} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </Field>
            </FormSection>

            <FormSection
                title="The details"
                subtitle={grabState === "found"
                    ? "Filled in from OMDb. Change anything that looks off."
                    : "Fill in what you know. The rest can come later."}
            >
                <Field label="Description">
                    <TextArea rows={4} value={formData.description ?? ""} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                </Field>

                <Field label="Genres">
                    <ChipInput values={formData.genres ?? []} onChange={(genres) => setFormData({ ...formData, genres })} />
                </Field>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <Field label="General score" hint="IMDb, out of 10">
                        <TextInput type="number" step={0.1} value={formData.generalScore ?? ""} onChange={(e) => setFormData({ ...formData, generalScore: toNum(e.target.value) })} />
                    </Field>
                    <Field label="Director">
                        <TextInput value={formData.director ?? ""} onChange={(e) => setFormData({ ...formData, director: e.target.value })} />
                    </Field>
                    <Field label="Year">
                        <TextInput type="number" value={formData.year || ""} onChange={(e) => setFormData({ ...formData, year: toNum(e.target.value) ?? 0 })} />
                    </Field>
                    <Field label="Runtime" hint="minutes">
                        <TextInput type="number" value={formData.runtime ?? ""} onChange={(e) => setFormData({ ...formData, runtime: toNum(e.target.value) })} />
                    </Field>
                    <Field label="IMDb ID">
                        <TextInput value={formData.imdbID ?? ""} placeholder="tt0000000" onChange={(e) => setFormData({ ...formData, imdbID: e.target.value })} />
                    </Field>
                </div>

                <Field label="Cast">
                    <TextInput value={formData.cast ?? ""} placeholder="Names, separated by commas" onChange={(e) => setFormData({ ...formData, cast: e.target.value })} />
                </Field>

                <Field label="Cover image">
                    <TextInput value={formData.imgUrl ?? ""} placeholder="Image URL" onChange={(e) => setFormData({ ...formData, imgUrl: e.target.value })} />
                </Field>
            </FormSection>
        </AddFormLayout>
    );
};
