// dependencies
import { Link, Navigate, useSearchParams } from "react-router-dom";

// components
import NestHero from "../components/common/NestHero";
import { AddMangaForm, AddMovieForm, AddSeriesForm } from "../components/media/forms/AddMediaForms";
import { PillGroup } from "../components/ui/Pills";
import { buttonClasses } from "../components/ui/styles";

// hooks
import { useAuth } from "../hooks/useFirebaseAuth";
import { useFecthAllMangaItems, useFetchAllMovieItems, useFetchAllSeriesItems } from "../hooks/useFirestore";

// utility
import type { MangaItem } from "../utility/interfaces";
import type { NestKind } from "../utility/nest";


const TYPE_OPTIONS: Array<{ value: NestKind; label: string }> = [
    { value: "series", label: "Series" },
    { value: "movie", label: "Movie" },
    { value: "manga", label: "Manga" },
];

const parseKind = (value: string | null): NestKind =>
    value === "movie" || value === "movies" ? "movie" : value === "manga" ? "manga" : "series";


const AddToNest = () => {
    // context
    const { user, loading } = useAuth();

    // url state
    const [params, setParams] = useSearchParams();
    const kind = parseKind(params.get("type"));
    const editID = params.get("edit");

    // cached lists (used to prefill edit mode)
    const seriesQuery = useFetchAllSeriesItems();
    const movieQuery = useFetchAllMovieItems();
    const mangaQuery = useFecthAllMangaItems();

    if (!loading && !user) return <Navigate to="/login" replace />;

    const typeSwitcher = !editID ? (
        <PillGroup
            options={TYPE_OPTIONS}
            value={kind}
            onChange={(value) => setParams({ type: value }, { replace: true })}
            ariaLabel="What are we adding?"
        />
    ) : undefined;

    // find the item being edited
    let editContent = null;
    if (editID) {
        const query = kind === "series" ? seriesQuery : kind === "movie" ? movieQuery : mangaQuery;
        const found = (query.data as Array<{ id?: string }> | undefined)?.find((item) => item.id === editID);

        if (query.isLoading || loading) {
            editContent = <p className="text-nest-muted">Finding it in the nest…</p>;
        } else if (!found) {
            editContent = (
                <div className="flex flex-col items-start gap-4 rounded-3xl bg-nest-panel p-8">
                    <p className="font-display text-2xl font-bold">Couldn't find that one</p>
                    <p className="text-nest-muted">It might have been deleted, or the link is old.</p>
                    <Link to="/" className={buttonClasses("amber", "md")}>Back to the nest</Link>
                </div>
            );
        } else if (kind === "manga") {
            // drop the derived coverUrl so it doesn't get saved
            const manga = Object.fromEntries(Object.entries(found).filter(([key]) => key !== "coverUrl")) as unknown as MangaItem;
            editContent = <AddMangaForm key={editID} editItem={manga} />;
        } else if (kind === "movie") {
            editContent = <AddMovieForm key={editID} editItem={found as never} />;
        } else {
            editContent = <AddSeriesForm key={editID} editItem={found as never} />;
        }
    }

    return (
        <div className="min-h-svh bg-nest-bg pb-24">
            <NestHero title={editID ? "Edit in the nest" : "Add to the nest"} size="sm" />

            <main className="mx-auto max-w-[90rem] px-5 pt-10 sm:px-10 lg:px-14">
                {editID ? (
                    editContent
                ) : kind === "series" ? (
                    <AddSeriesForm key="series" header={typeSwitcher} />
                ) : kind === "movie" ? (
                    <AddMovieForm key="movie" header={typeSwitcher} />
                ) : (
                    <AddMangaForm key="manga" header={typeSwitcher} />
                )}
            </main>
        </div>
    );
};

export default AddToNest;
