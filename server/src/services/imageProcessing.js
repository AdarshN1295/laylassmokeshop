// Product photos were arriving as raw camera/screenshot exports — averaging
// ~2MB each with no resizing anywhere in the pipeline, which is what was
// making the shop page slow to load and causing images to fail outright on
// weaker mobile connections. This resizes to a sane display size and
// re-compresses before anything touches disk.

const sharp = require("sharp");

// Product cards never render wider than a few hundred px, and the biggest
// use (the product detail hero) tops out well under this — 1600px covers
// even a 2x-retina full-bleed image with room to spare.
const MAX_DIMENSION = 1600;

const EXTENSION_BY_MIME = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
};

/**
 * Resizes and re-compresses an uploaded image buffer. GIFs pass through
 * untouched — re-encoding risks flattening an animation, and product photos
 * are never GIFs in practice.
 *
 * A PNG with no actual transparency gets converted to JPEG — PNGs of
 * ordinary product photography (which is what these all turned out to be)
 * are the single biggest reason the originals ran to ~2MB each: PNG is
 * lossless, so it barely compresses photographic detail at all. A PNG that
 * genuinely uses alpha keeps its format so transparency isn't lost.
 *
 * Returns { buffer, extension } — extension always matches the actual bytes
 * returned, which may differ from the input format (png -> jpg).
 */
async function processProductImage(buffer, mimetype) {
    if (mimetype === "image/gif") {
        return { buffer, extension: EXTENSION_BY_MIME[mimetype] };
    }

    // .rotate() with no args reads the EXIF orientation tag and bakes it in,
    // then strips the tag — without this, photos taken on a phone can come
    // out sideways once EXIF is dropped downstream.
    const oriented = sharp(buffer, { failOn: "none" }).rotate();
    const metadata = await oriented.metadata();

    let pipeline = oriented.resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true,
    });

    if (mimetype === "image/png" && !metadata.hasAlpha) {
        const processed = await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
        return { buffer: processed, extension: "jpg" };
    }

    if (mimetype === "image/png") {
        pipeline = pipeline.png({ compressionLevel: 9, palette: true, quality: 85 });
    } else if (mimetype === "image/webp") {
        pipeline = pipeline.webp({ quality: 82 });
    } else {
        pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
    }

    const processed = await pipeline.toBuffer();
    return { buffer: processed, extension: EXTENSION_BY_MIME[mimetype] };
}

module.exports = { processProductImage, MAX_DIMENSION };
