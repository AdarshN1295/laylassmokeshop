// Talks to /api/website-content — the admin "Website" tab's storage.
// Saves publish to the customer-facing section readers.

import api, { errorMessage } from "../lib/api";

export async function fetchContentSection(section) {
    try {
        const { data } = await api.get(`/website-content/${section}`);
        return typeof data.content === "string" ? JSON.parse(data.content) : data.content || {};
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't load this section."));
    }
}

export async function saveContentSection(section, content) {
    try {
        const { data } = await api.put(`/website-content/${section}`, { data: content });
        return data.content;
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't save this section."));
    }
}

export async function uploadContentImage(file) {
    try {
        const formData = new FormData();
        formData.append("file", file);
        const { data } = await api.post("/website-content/upload-image", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return data.url;
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't upload this image."));
    }
}
