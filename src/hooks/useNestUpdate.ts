// dependencies
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

// api
import { deleteMediaItemByID, updateMangaItemByID, updateMovieItemByID, updateSeriesItemByID } from "../apis/firebase/firestore";

// utility
import { cleanForSave, type NestItem, type NestKind } from "../utility/nest";


export type SaveState = "idle" | "saving" | "saved" | "error";

export const QUERY_KEYS: Record<NestKind, string> = {
    series: "seriesItems",
    movie: "movieItems",
    manga: "mangaItems",
};

export const COLLECTIONS: Record<NestKind, string> = {
    series: "series",
    movie: "movies",
    manga: "manga",
};

const updateFns: Record<NestKind, (id: string, data: object) => Promise<void>> = {
    series: updateSeriesItemByID,
    movie: updateMovieItemByID,
    manga: updateMangaItemByID,
};


// autosave helper for the nest UI: patches the cache instantly, then writes to firestore
export const useNestUpdate = () => {
    const queryClient = useQueryClient();
    const [saveState, setSaveState] = useState<SaveState>("idle");
    const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
    const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // clear pending timers on unmount
    useEffect(() => {
        const pending = timers.current;
        return () => {
            Object.values(pending).forEach(clearTimeout);
            if (savedTimer.current) clearTimeout(savedTimer.current);
        };
    }, []);

    const patchCache = useCallback((item: NestItem, patch: object) => {
        queryClient.setQueryData<Array<{ id?: string }>>([QUERY_KEYS[item.kind]], (old) =>
            old?.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry))
        );
    }, [queryClient]);

    const write = useCallback(async (item: NestItem, patch: object) => {
        if (!item.id) return;
        setSaveState("saving");
        try {
            await updateFns[item.kind](item.id, cleanForSave(patch));
            setSaveState("saved");
            if (savedTimer.current) clearTimeout(savedTimer.current);
            savedTimer.current = setTimeout(() => setSaveState("idle"), 1800);
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS[item.kind]] });
        } catch (error) {
            console.error("Error saving nest item: ", error);
            setSaveState("error");
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS[item.kind]] });
        }
    }, [queryClient]);

    // save straight away (status changes, +/- steps)
    const save = useCallback((item: NestItem, patch: object) => {
        const fullPatch = { ...patch, updatedAt: Date.now() };
        patchCache(item, fullPatch);
        return write(item, fullPatch);
    }, [patchCache, write]);

    // save after a pause (rating slider, notes)
    const saveDebounced = useCallback((item: NestItem, patch: object, field: string, delay = 600) => {
        const fullPatch = { ...patch, updatedAt: Date.now() };
        patchCache(item, fullPatch);
        const timerKey = `${item.key}:${field}`;
        if (timers.current[timerKey]) clearTimeout(timers.current[timerKey]);
        timers.current[timerKey] = setTimeout(() => {
            delete timers.current[timerKey];
            write(item, fullPatch);
        }, delay);
    }, [patchCache, write]);

    const remove = useCallback(async (item: NestItem) => {
        if (!item.id) return;
        try {
            await deleteMediaItemByID(item.id, COLLECTIONS[item.kind]);
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS[item.kind]] });
        } catch (error) {
            console.error("Error deleting nest item: ", error);
        }
    }, [queryClient]);

    return { save, saveDebounced, remove, saveState };
};
