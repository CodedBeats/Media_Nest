// apis
import { getTVMazeSeriesList, getTvMazeShowDataByID, getTvMazeShowEpisodes } from "../apis/tvmaze/tvmaze";
import { getOMDBMovieData } from "../apis/omdb/omdb";
import { fetchAllMangaItems } from "../apis/firebase/firestore";

// interface
import type { SeriesItem, MovieItem, TvMazeRawShow } from "./interfaces";

export const fetchMultipleSeries = async (query: string): Promise<Array<TvMazeRawShow> | null> => {
    try {
        const fetchedSeriesListData = await getTVMazeSeriesList(query);
        return fetchedSeriesListData;
    } catch (err) {
        console.error("Error fetching series list:", err);
        return null;
    }
}

// tvmaze show data + episodes -> blank series item
const buildSeriesItem = async (fetchedSeriesData: Awaited<ReturnType<typeof getTvMazeShowDataByID>>): Promise<SeriesItem> => {
    const fetchedSeriesEpisodes = await getTvMazeShowEpisodes(fetchedSeriesData.tvMazeID || 0);

    return {
        tvMazeID: fetchedSeriesData.tvMazeID,
        title: fetchedSeriesData.showName,
        imgUrl: fetchedSeriesData.imgUrl,
        seriesEpisodeDetails: fetchedSeriesEpisodes ?? [],
        status: "none",
        progress: "S0 EP0 episodeTitle",
        rating: 0,
        description: fetchedSeriesData.description,
        genres: fetchedSeriesData.genres,
        cast: fetchedSeriesData.cast,
        creators: fetchedSeriesData.creators,
        firstAired: fetchedSeriesData.firstAired,
        lastAired: fetchedSeriesData.lastAired,
        episodeLength: fetchedSeriesData.episodeLength,
        generalScore: fetchedSeriesData.generalScore,
        seriesStatus: fetchedSeriesData.seriesStatus,
    };
};

// fetch tv series data for an exact tvmaze id (the one picked from the list)
export const fetchSeriesDataByID = async (tvMazeID: number): Promise<SeriesItem | null> => {
    try {
        return await buildSeriesItem(await getTvMazeShowDataByID(tvMazeID));
    } catch (err) {
        console.error("Error fetching series:", err);
        return null;
    }
};


// fetch movie data
export const fetchMovieDataAPI = async (movieName: string): Promise<MovieItem | null> => {
    try {
        if (!movieName.trim()) throw new Error("Empty movie name");

        const fetchedMovieData = await getOMDBMovieData(movieName)

        const movieDataFoundation = {
            title: fetchedMovieData.title,
            imgUrl: fetchedMovieData.imgUrl,
            year: fetchedMovieData.year,
            director: fetchedMovieData.director,
            status: "Status: None",
            rating: 0,
            watchProgressTime: "00:00:00",
            description: fetchedMovieData.description,
            genres: fetchedMovieData.genres,
            runtime: fetchedMovieData.runtime,
            cast: fetchedMovieData.cast,
            generalScore: fetchedMovieData.generalScore,
            imdbID: fetchedMovieData.imdbID,
        }

        console.log(movieDataFoundation)

        return movieDataFoundation

    } catch (err) {
        console.error("Error fetching movie:", err);
        return null;
    }
}


// fetch manga data //! fix
export const fetchAllMangaItemsEnriched = async () => {
    const data = await fetchAllMangaItems()

    return Promise.all(
        data.map(async (manga) => {
            // priority 1 - existing preset URL
            if (manga.imgUrl) {
                return { ...manga, coverUrl: manga.imgUrl }
            }

            // priority 2 - url from anilist
            if (manga.mangadexID) {
                try {
                    console.log("mangadexID:", manga.mangadexID)
                    return { ...manga, coverUrl: manga.imgUrl || "/fallback-cover.png" }
                } catch (err) {
                    console.error(`Failed to fetch cover:`, err)
                    return { ...manga, coverUrl: "/fallback-cover.png" }
                }
            }

            // fallback
            return { ...manga, coverUrl: "/fallback-cover.png" }
        })
    )
}
