// Downloads publicly shared Google Drive images.
//
// Only a Drive file id is ever taken from the link, and the request URL is
// rebuilt from it, so a CSV cannot make this server fetch arbitrary addresses.

const sharp = require("sharp");

const MAX_BYTES = 25 * 1024 * 1024;
const TIMEOUT_MS = 30000;
const DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com", "drive.usercontent.google.com"]);
const FILE_ID = /^[\w-]{10,200}$/;

const MIME_BY_FORMAT = {
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
};

/** Returns { id, resourceKey } or throws an error explaining what is wrong. */
function parseDriveLink(link) {
    let url;
    try {
        url = new URL(String(link).trim());
    } catch {
        throw new Error("Not a valid link");
    }
    if (!/^https?:$/.test(url.protocol) || !DRIVE_HOSTS.has(url.hostname.toLowerCase())) {
        throw new Error("Not a Google Drive link");
    }
    if (/\/folders\//.test(url.pathname)) {
        throw new Error("This is a Drive folder link. Use the link of the image itself");
    }
    const id = url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([^/]+)/)?.[1] || url.searchParams.get("id");
    if (!id || !FILE_ID.test(id)) throw new Error("No Drive file found in this link");

    const resourceKey = url.searchParams.get("resourcekey");
    return { id, resourceKey: resourceKey && /^[\w-]+$/.test(resourceKey) ? resourceKey : null };
}

async function readLimited(response) {
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
        size += chunk.length;
        if (size > MAX_BYTES) throw new Error("Image is larger than 25 MB");
        chunks.push(chunk);
    }
    return Buffer.concat(chunks);
}

/** The image's mime type from its actual bytes, or null if it isn't one. */
async function imageMime(buffer) {
    try {
        const { format } = await sharp(buffer).metadata();
        if (MIME_BY_FORMAT[format]) return MIME_BY_FORMAT[format];
        // Other photo formats are re-encoded as JPEG by processProductImage.
        return format === "tiff" ? "image/jpeg" : null;
    } catch {
        return null;
    }
}

async function tryDownload(url, fetchImpl) {
    const response = await fetchImpl(url, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS) });
    const html = /text\/html/i.test(response.headers.get("content-type") || "");
    if (!response.ok || html) {
        await response.body?.cancel();
        return { status: response.status, html };
    }
    const buffer = await readLimited(response);
    const mimetype = await imageMime(buffer);
    return mimetype ? { status: 200, image: { buffer, mimetype } } : {
        status: 200,
        notImage: true,
        // iPhone photos: sharp's prebuilt binaries can't decode HEIC.
        heic: /^ftyp(hei|hev|mif1|msf1)/.test(buffer.toString("latin1", 4, 12)),
    };
}

async function downloadDriveImage(link, fetchImpl = fetch) {
    const { id, resourceKey } = parseDriveLink(link);
    const key = resourceKey ? `&resourcekey=${resourceKey}` : "";

    let result;
    try {
        result = await tryDownload(
            `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t${key}`, fetchImpl
        );
        if (result.image) return result.image;

        // Drive's own rendering of an iPhone HEIC photo. Only used for HEIC:
        // PDFs and videos have previews too, and those aren't product photos.
        if (result.heic) {
            const preview = await tryDownload(
                `https://drive.google.com/thumbnail?id=${id}&sz=w1600${key}`, fetchImpl
            );
            if (preview.image) return preview.image;
        }
    } catch (error) {
        if (/larger than/.test(error.message)) throw error;
        throw new Error("Could not reach Google Drive. Try this one again");
    }

    if (result.notImage) throw new Error("The linked file is not a supported image");
    if (result.status === 404) throw new Error("Image not found in Drive. Check the link");
    if (result.status === 429 || result.status >= 500) throw new Error("Google Drive is busy. Try this one again later");
    throw new Error('Image is private. Share it as "Anyone with the link"');
}

module.exports = { parseDriveLink, downloadDriveImage };
