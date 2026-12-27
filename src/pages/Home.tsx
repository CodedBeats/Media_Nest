// dependencies
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

// components
import NestHero from "../components/common/NestHero";
import NestCard, { NestCardSkeleton } from "../components/nest/NestCard";
import PickUpCard from "../components/nest/PickUpCard";
import NestDetailPanel from "../components/nest/NestDetailPanel";
import { PillGroup, UnderlineTabs } from "../components/ui/Pills";
import { buttonClasses, inputClasses } from "../components/ui/styles";

// hooks
import { useAuth } from "../hooks/useFirebaseAuth";
import { useFecthAllMangaItems, useFetchAllMovieItems, useFetchAllSeriesItems } from "../hooks/useFirestore";
import { useNestUpdate } from "../hooks/useNestUpdate";

// utility
import { BUCKET_TABS, fromManga, fromMovie, fromSeries, stepPatch, type NestBucket, type NestItem, type NestKind } from "../utility/nest";


type TypeFilter = NestKind | "all";
type BucketFilter = NestBucket | "all";

const LOAD_STEP = 12;

const parseType = (value: string | null): TypeFilter => {
    if (value === "series") return "series";
    if (value === "movie" || value === "movies") return "movie";
    if (value === "manga") return "manga";
    return "all";
};


const Home = () => {
    // context
    const { user } = useAuth();
    const canEdit = !!user;

    // data
    const seriesQuery = useFetchAllSeriesItems();
    const movieQuery = useFetchAllMovieItems();
    const mangaQuery = useFecthAllMangaItems();
    const updater = useNestUpdate();

    const isLoading = seriesQuery.isLoading || movieQuery.isLoading || mangaQuery.isLoading;
    const errors = [seriesQuery.error, movieQuery.error, mangaQuery.error].filter(Boolean) as Error[];

    // url state
    const [params, setParams] = useSearchParams();
    const typeFilter = parseType(params.get("type"));
    const selectedKey = params.get("item");

    // local state
    const [bucketFilter, setBucketFilter] = useState<BucketFilter>("all");
    const [searchQuery, setSearchQuery] = useState<string>("");
    const [ratingSort, setRatingSort] = useState<"Asc" | "Dsc">("Dsc");
    const [visibleCount, setVisibleCount] = useState<number>(LOAD_STEP);
    const [sheetOpen, setSheetOpen] = useState<boolean>(false);


    // all items in one list
    const allItems = useMemo<NestItem[]>(() => [
        ...(movieQuery.data ?? []).map(fromMovie),
        ...(seriesQuery.data ?? []).map(fromSeries),
        ...(mangaQuery.data ?? []).map(fromManga),
    ], [movieQuery.data, seriesQuery.data, mangaQuery.data]);

    const counts = useMemo(() => ({
        all: allItems.length,
        movie: allItems.filter((i) => i.kind === "movie").length,
        series: allItems.filter((i) => i.kind === "series").length,
        manga: allItems.filter((i) => i.kind === "manga").length,
    }), [allItems]);

    // derived filtered list
    const filteredItems = useMemo(() => {
        let items = [...allItems];

        if (typeFilter !== "all") items = items.filter((i) => i.kind === typeFilter);
        if (bucketFilter !== "all") items = items.filter((i) => i.bucket === bucketFilter);

        const q = searchQuery.trim().toLowerCase();
        if (q) items = items.filter((i) => i.title.toLowerCase().includes(q));

        items.sort((a, b) =>
            (ratingSort === "Asc" ? a.rating - b.rating : b.rating - a.rating) || a.title.localeCompare(b.title)
        );
        return items;
    }, [allItems, typeFilter, bucketFilter, searchQuery, ratingSort]);

    const visibleItems = filteredItems.slice(0, visibleCount);

    const pickUpItems = useMemo(() =>
        allItems
            .filter((i) => i.bucket === "inProgress")
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 4),
    [allItems]);

    const selectedItem =
        filteredItems.find((i) => i.key === selectedKey) ??
        allItems.find((i) => i.key === selectedKey) ??
        filteredItems[0];


    // handlers
    const updateParams = (changes: Record<string, string | null>) => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
        setParams(next, { replace: true });
    };

    const handleTypeFilter = (value: TypeFilter) => {
        updateParams({ type: value === "all" ? null : value });
        setVisibleCount(LOAD_STEP);
    };

    const handleBucketFilter = (value: BucketFilter) => {
        setBucketFilter(value);
        setVisibleCount(LOAD_STEP);
    };

    const handleSearch = (value: string) => {
        setSearchQuery(value);
        setVisibleCount(LOAD_STEP);
    };

    const handleSelect = (item: NestItem) => {
        updateParams({ item: item.key });
        setSheetOpen(true);
    };

    // pick up cards live above the grid, so bring the panel into view on desktop
    const handlePickUpSelect = (item: NestItem) => {
        handleSelect(item);
        if (window.matchMedia("(min-width: 1024px)").matches) {
            document.getElementById("whole-nest")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleStep = (item: NestItem) => {
        const patch = stepPatch(item, 1);
        if (patch) updater.save(item, patch);
    };

    const addLink = `/add?type=${typeFilter === "all" ? "series" : typeFilter}`;

    const typeOptions = [
        { value: "all" as TypeFilter, label: `All ${counts.all}` },
        { value: "movie" as TypeFilter, label: `Movies ${counts.movie}` },
        { value: "series" as TypeFilter, label: `Series ${counts.series}` },
        { value: "manga" as TypeFilter, label: `Manga ${counts.manga}` },
    ];


    return (
        <div className="min-h-svh bg-nest-bg pb-24">
            <NestHero
                title={<>Everything I watch,<br className="hidden sm:block" /> read, and love.</>}
                subtitle="All in one cozy nest."
            />

            <main className="mx-auto flex max-w-[90rem] flex-col gap-16 px-5 pt-10 sm:px-10 lg:px-14">
                {errors.length > 0 && (
                    <div className="rounded-2xl border border-nest-danger/40 bg-nest-danger/10 px-5 py-4 text-[15px]">
                        Some of the nest couldn't load: {errors.map((e) => e.message).join(", ")}
                    </div>
                )}

                {/* pick up where I left off */}
                {pickUpItems.length > 0 && (
                    <section className="flex flex-col gap-6">
                        <h2 className="font-display text-3xl font-bold">Pick up where I left off</h2>
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                            {pickUpItems.map((item) => (
                                <PickUpCard
                                    key={item.key}
                                    item={item}
                                    canEdit={canEdit}
                                    onSelect={handlePickUpSelect}
                                    onStep={handleStep}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* the whole nest */}
                <section id="whole-nest" className="flex flex-col gap-8 scroll-mt-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                        <h2 className="font-display text-3xl font-bold">The whole nest</h2>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <input
                                type="search"
                                value={searchQuery}
                                placeholder="Search by name"
                                onChange={(e) => handleSearch(e.target.value)}
                                className={`${inputClasses} rounded-full py-2.5 sm:w-72`}
                            />
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setRatingSort((prev) => (prev === "Dsc" ? "Asc" : "Dsc"))}
                                    className={buttonClasses("outline", "md", "flex-1 sm:flex-none")}
                                >
                                    {ratingSort === "Dsc" ? "Highest rated" : "Lowest rated"}
                                </button>
                                {canEdit && (
                                    <Link to={addLink} className={buttonClasses("amber", "md", "flex-1 sm:flex-none")}>
                                        Add to nest
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                        <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                            <PillGroup options={typeOptions} value={typeFilter} onChange={handleTypeFilter} ariaLabel="Media type" className="flex-nowrap" />
                            <Link
                                to="/coming-soon"
                                className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-nest-chip px-5 py-3 text-[15px] font-medium text-nest-text/80 hover:bg-nest-chip-hover"
                            >
                                Books soon
                            </Link>
                        </div>
                        <UnderlineTabs options={BUCKET_TABS} value={bucketFilter} onChange={handleBucketFilter} />
                    </div>

                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
                        {/* grid */}
                        <div className="flex flex-col gap-10">
                            {isLoading ? (
                                <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
                                    {Array.from({ length: 8 }).map((_, i) => <NestCardSkeleton key={i} />)}
                                </div>
                            ) : filteredItems.length === 0 ? (
                                <div className="flex flex-col items-start gap-4 rounded-3xl bg-nest-panel p-8">
                                    <p className="font-display text-2xl font-bold">
                                        {allItems.length === 0 ? "The nest is empty, for now" : "Nothing here yet"}
                                    </p>
                                    <p className="text-nest-muted">
                                        {allItems.length === 0
                                            ? "Everything you add will settle in here."
                                            : "Try another tab or search for something else."}
                                    </p>
                                    {canEdit && (
                                        <Link to={addLink} className={buttonClasses("amber", "md")}>Add to nest</Link>
                                    )}
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 xl:grid-cols-4">
                                    {visibleItems.map((item) => (
                                        <NestCard
                                            key={item.key}
                                            item={item}
                                            selected={item.key === selectedItem?.key}
                                            onSelect={handleSelect}
                                        />
                                    ))}
                                </div>
                            )}

                            {visibleCount < filteredItems.length && (
                                <button
                                    type="button"
                                    onClick={() => setVisibleCount((prev) => prev + LOAD_STEP)}
                                    className={buttonClasses("chip", "lg", "self-center")}
                                >
                                    Load more
                                </button>
                            )}
                        </div>

                        {/* detail panel (desktop) */}
                        <aside className="hidden lg:block">
                            {selectedItem && (
                                <div className="sticky top-6">
                                    <NestDetailPanel
                                        key={selectedItem.key}
                                        item={selectedItem}
                                        canEdit={canEdit}
                                        updater={updater}
                                        onDeleted={() => updateParams({ item: null })}
                                    />
                                </div>
                            )}
                        </aside>
                    </div>
                </section>
            </main>

            {/* detail sheet (mobile) */}
            {sheetOpen && selectedItem && (
                <div
                    className="fixed inset-0 z-50 flex items-end bg-black/70 lg:hidden"
                    onClick={() => setSheetOpen(false)}
                >
                    <div
                        className="max-h-[92svh] w-full overflow-y-auto rounded-t-3xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <NestDetailPanel
                            key={selectedItem.key}
                            item={selectedItem}
                            canEdit={canEdit}
                            updater={updater}
                            onClose={() => setSheetOpen(false)}
                            onDeleted={() => {
                                setSheetOpen(false);
                                updateParams({ item: null });
                            }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default Home;
