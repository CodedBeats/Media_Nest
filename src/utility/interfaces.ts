// dependencies
import { type User } from "firebase/auth";


// shared optional fields every media item can carry (filled in over time)
export interface MediaExtras {
    description?: string;
    genres?: string[];
    cast?: string;
    generalScore?: number;
    notes?: string;
    updatedAt?: number;
}


// MANGA
export interface MangaItem extends MediaExtras {
    id?: string;
    mangadexID?: string;
    imgUrl?: string; // firebase optional
    title: string;
    author: string;
    progress: string;
    rating: number;
    status: string;
    readMangaUrl?: string;
    totalChapters?: number;
}
// Manga item with guaranteed coverUrl
export type MangaItemWithCover = MangaItem & {
    coverUrl: string
};


// SERIES
export type SeriesAiringStatus = "Releasing" | "Finished" | "On a break" | "Upcoming";

// one hit from the tvmaze title search
export interface TvMazeRawShow {
    id: number;
    name: string;
    imgUrl: string;
}

export interface SeriesItem extends MediaExtras {
    id?: string;
    tvMazeID: number;
    title: string;
    imgUrl: string;
    seriesEpisodeDetails: Array<{
        seasonNum: number;
        episodeNum: number;
        episodeName: string;
    }>;
    status: string;
    progress: string;
    rating: number;
    creators?: string;
    firstAired?: number;
    lastAired?: number;
    episodeLength?: number;
    seriesStatus?: SeriesAiringStatus;
}



// MOVIES
export interface MovieItem extends MediaExtras {
    id?: string;
    title: string;
    imgUrl: string;
    year: number;
    director: string;
    status: string;
    rating: number;
    watchProgressTime?: string;
    runtime?: number;
    imdbID?: string;
}



// firebase auth context
export interface AuthContextType {
    user: User | null;
    loading: boolean;
    signup: (email: string, password: string) => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}
