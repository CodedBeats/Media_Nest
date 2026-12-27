// utility
import type { SeriesAiringStatus } from "../../utility/interfaces";

interface TvMazeShowData {
    tvMazeID: number;
    imgUrl: string;
    showName: string;
    description?: string;
    genres?: string[];
    firstAired?: number;
    lastAired?: number;
    episodeLength?: number;
    generalScore?: number;
    seriesStatus?: SeriesAiringStatus;
    cast?: string;
    creators?: string;
}

// tvmaze status -> nest series status
const mapTvMazeStatus = (status?: string): SeriesAiringStatus | undefined => {
    switch (status) {
        case "Running": return "Releasing";
        case "Ended": return "Finished";
        case "To Be Determined": return "On a break";
        case "In Development": return "Upcoming";
        default: return undefined;
    }
}

// "2011-04-17" -> 2011
const yearFromDate = (date?: string | null): number | undefined => {
    if (!date) return undefined;
    const year = parseInt(date.slice(0, 4));
    return isNaN(year) ? undefined : year;
}

// tvmaze summaries come as html
const stripHtml = (html?: string | null): string | undefined => {
    if (!html) return undefined;
    return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export const getTvMazeShowData = async (showName: string): Promise<TvMazeShowData> => {
    try {
        const encodedShowName = encodeURIComponent(showName);
        const url = `https://api.tvmaze.com/singlesearch/shows?q=${encodedShowName}&embed[]=cast&embed[]=crew`

        const response = await fetch(url)

        if (!response.ok) {
            throw new Error(`HTTP error, status: ${response.status}`)
        }

        const data = await response.json()
        // console.log("show data", data)

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const castList: any[] = data._embedded?.cast ?? []
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const crewList: any[] = data._embedded?.crew ?? []
        const cast = castList.slice(0, 3).map((c) => c.person?.name).filter(Boolean).join(", ")
        const creators = crewList.filter((c) => c.type === "Creator").map((c) => c.person?.name).filter(Boolean).join(", ")
        const status = mapTvMazeStatus(data.status)

        return {
            tvMazeID: data.id,
            imgUrl: data.image?.original ?? "",
            showName: data.name,
            description: stripHtml(data.summary),
            genres: data.genres ?? [],
            firstAired: yearFromDate(data.premiered),
            lastAired: yearFromDate(data.ended),
            episodeLength: data.averageRuntime ?? data.runtime ?? undefined,
            generalScore: data.rating?.average ?? undefined,
            seriesStatus: status,
            cast: cast || undefined,
            creators: creators || undefined,
        }

    } catch (err) {
        console.log("error fetching data", err)
        throw err
    }
}


interface EpisodeData {
    seasonNum: number;
    episodeNum: number;
    episodeName: string;
}

export const getTvMazeShowEpisodes = async (showID: number): Promise<Array<EpisodeData>> => {
    try {
        const url = `https://api.tvmaze.com/shows/${showID}/episodes`

        const response = await fetch(url)

        if (!response.ok) {
            throw new Error(`HTTP error, status: ${response.status}`)
        }

        const data = await response.json()
        // console.log("show seasons and episodes", data)

        // create arr of season, episode and episdoe name
        const episodeList = []
        for (let i = 0; i < data.length; i++) {
            const episodeData = {
                seasonNum: data[i].season,
                episodeNum: data[i].number,
                episodeName: data[i].name
            }

            episodeList.push(episodeData)
        }


        return episodeList

    } catch (err) {
        console.log("error fetching data", err)
        throw err
    }
}
