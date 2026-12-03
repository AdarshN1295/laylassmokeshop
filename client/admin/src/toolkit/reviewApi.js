// Testimonial moderation — talks to /api/reviews/*, backed by the `reviews`
// table (server/migrations/20260902000000_reviews.js).

import api, { errorMessage } from "../lib/api";

export async function listReviews() {
    try {
        const { data } = await api.get("/reviews");
        return data.reviews || [];
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't load reviews."));
    }
}

export async function updateReviewStatus(id, status) {
    try {
        const { data } = await api.patch(`/reviews/${id}/status`, { status });
        return data.review;
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't update this review."));
    }
}

export async function deleteReview(id) {
    try {
        await api.delete(`/reviews/${id}`);
    } catch (error) {
        throw new Error(errorMessage(error, "Couldn't delete this review."));
    }
}
