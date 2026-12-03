// Shared load/save/dirty-tracking for one Website-tab content section.
// Every *ContentForm.jsx uses this instead of a bare useState, so they all
// get the same load → edit → Save/Discard behavior (via FormControls'
// SettingsPanel) for free.

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchContentSection, saveContentSection, uploadContentImage } from "./websiteContentApi";

/** True for an ImageField value that's a freshly-picked, not-yet-uploaded file. */
function isPendingUpload(value) {
    return Boolean(value) && typeof value === "object" && value.file instanceof File;
}

/**
 * Walks any JSON-shaped value (objects, arrays, ImageField values) and
 * applies `visit` to every ImageField-shaped node it finds — an object with
 * a `file` and/or `url`/`previewUrl` key. Used both to upload pending files
 * before save and to sweep up blob URLs afterwards.
 */
async function walkImages(value, visit) {
    if (Array.isArray(value)) {
        const next = [];
        for (const item of value) next.push(await walkImages(item, visit));
        return next;
    }
    if (value && typeof value === "object") {
        if ("file" in value || "previewUrl" in value || "url" in value) {
            return visit(value);
        }
        const next = {};
        for (const [key, val] of Object.entries(value)) {
            next[key] = await walkImages(val, visit);
        }
        return next;
    }
    return value;
}

/** Uploads every pending file in `data`, replacing it with a saved `{ url }`. */
async function resolveImagesForSave(data) {
    return walkImages(data, async (imageValue) => {
        if (!isPendingUpload(imageValue)) return imageValue;
        const url = await uploadContentImage(imageValue.file);
        if (imageValue.previewUrl) URL.revokeObjectURL(imageValue.previewUrl);
        return { url };
    });
}

/** Revokes every blob preview URL still sitting in `data` — used on discard/unmount. */
function revokeBlobUrls(data) {
    walkImages(data, (imageValue) => {
        if (imageValue?.previewUrl) URL.revokeObjectURL(imageValue.previewUrl);
        return imageValue;
    }).catch(() => {});
}

/** Deep-merges saved data over the form's own defaults, so a field added to
 * the form after some data was already saved still gets its default instead
 * of being undefined. Arrays and ImageField-shaped objects are taken from
 * `saved` whole, never merged key-by-key. */
function mergeWithDefaults(defaults, saved) {
    if (Array.isArray(defaults) || Array.isArray(saved)) {
        return saved !== undefined ? saved : defaults;
    }
    if (defaults && typeof defaults === "object" && saved && typeof saved === "object") {
        if ("file" in defaults || "previewUrl" in defaults || "url" in defaults || "file" in saved || "url" in saved) {
            return saved;
        }
        const merged = { ...saved, ...defaults };
        for (const key of Object.keys(defaults)) {
            merged[key] = mergeWithDefaults(defaults[key], saved[key]);
        }
        return merged;
    }
    return saved !== undefined ? saved : defaults;
}

export default function useContentSection(section, makeInitialData) {
    const [data, setData] = useState(makeInitialData);
    const [loading, setLoading] = useState(true);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [loadError, setLoadError] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState(null);
    const [justSaved, setJustSaved] = useState(false);
    const snapshotRef = useRef(JSON.stringify(makeInitialData()));

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setLoadError(null);

        fetchContentSection(section)
            .then((saved) => {
                if (cancelled) return;
                const merged =
                    saved && Object.keys(saved).length > 0 ? mergeWithDefaults(makeInitialData(), saved) : makeInitialData();
                setData(merged);
                snapshotRef.current = JSON.stringify(merged);
            })
            .catch((error) => {
                if (!cancelled) setLoadError(error.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [section, loadAttempt]);

    // Best-effort: sweep up any not-yet-uploaded preview blobs left over when
    // the whole panel is closed mid-edit, so they don't leak for the tab's
    // lifetime. Tracked via a ref (not `data` as a dependency) so this only
    // runs once, on true unmount — revoking on every keystroke would kill
    // preview blobs that are still on screen.
    const dataRef = useRef(data);
    useEffect(() => {
        dataRef.current = data;
    }, [data]);
    useEffect(() => {
        return () => revokeBlobUrls(dataRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const dirty = !loading && JSON.stringify(data) !== snapshotRef.current;

    const save = useCallback(async () => {
        setSaving(true);
        setSaveError(null);
        setJustSaved(false);
        try {
            const resolved = await resolveImagesForSave(data);
            const persisted = await saveContentSection(section, resolved);
            setData(persisted);
            snapshotRef.current = JSON.stringify(persisted);
            setJustSaved(true);
        } catch (error) {
            setSaveError(error.message);
        } finally {
            setSaving(false);
        }
    }, [data, section]);

    const discard = useCallback(() => {
        revokeBlobUrls(data);
        const restored = JSON.parse(snapshotRef.current);
        setData(restored);
        setSaveError(null);
    }, [data]);

    return {
        data,
        setData,
        state: { loading, loadError, saving, saveError, justSaved, dirty, save, discard, reload: () => setLoadAttempt(value => value + 1) },
    };
}
