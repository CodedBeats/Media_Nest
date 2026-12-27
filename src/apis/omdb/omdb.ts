interface OMDBMovieData {
    title: string;
    year: number;
    director: string;
    imgUrl: string;
    description?: string;
    genres?: string[];
    runtime?: number;
    cast?: string;
    generalScore?: number;
    imdbID?: string;
}

// omdb uses "N/A" for missing values
const valueOrUndefined = (value?: string): string | undefined => {
    if (!value || value === "N/A") return undefined;
    return value;
}

export const getOMDBMovieData = async (movieName: string): Promise<OMDBMovieData> => {
    try {
        const OMDB_KEY = import.meta.env.VITE_OMDB_API_KEY

        const encodedMovieName = encodeURIComponent(movieName);
        const url = `https://www.omdbapi.com/?apikey=${OMDB_KEY}&t=${encodedMovieName}`

        const response = await fetch(url)

        if (!response.ok) {
            throw new Error(`HTTP error, status: ${response.status}`)
        }

        const data = await response.json()
        console.log("movie data", data)

        if (data.Response === "False") {
            throw new Error(data.Error ?? "Movie not found")
        }

        const runtime = parseInt(valueOrUndefined(data.Runtime) ?? "")
        const score = parseFloat(valueOrUndefined(data.imdbRating) ?? "")

        return {
            title: data.Title,
            year: parseInt(data.Year) || 0,
            director: valueOrUndefined(data.Director) ?? "",
            imgUrl: valueOrUndefined(data.Poster) ?? "",
            description: valueOrUndefined(data.Plot),
            genres: valueOrUndefined(data.Genre)?.split(",").map((g: string) => g.trim()).filter(Boolean),
            runtime: isNaN(runtime) ? undefined : runtime,
            cast: valueOrUndefined(data.Actors),
            generalScore: isNaN(score) ? undefined : score,
            imdbID: valueOrUndefined(data.imdbID),
        }

    } catch (err) {
        console.log("error fetching data", err)
        throw err
    }
}
