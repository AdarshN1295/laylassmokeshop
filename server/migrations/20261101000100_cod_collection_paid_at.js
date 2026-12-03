// Repair only known COD collection timestamps; do not invent dates for older data.
exports.up = async function (knex) {
    const rows = await knex("orders")
        .where({ payment_method: "cod", payment_status: "paid" })
        .whereNull("paid_at")
        .select("id", "payment_details");
    for (const row of rows) {
        let details = row.payment_details;
        if (typeof details === "string") {
            try { details = JSON.parse(details); } catch { continue; }
        }
        if (typeof details?.collectedAt !== "string") continue;
        const collectedAt = new Date(details.collectedAt);
        if (!Number.isFinite(collectedAt.getTime())) continue;
        await knex("orders").where({ id: row.id }).whereNull("paid_at").update({ paid_at: collectedAt });
    }
};

// Data correction is intentionally retained on rollback.
exports.down = async function () {};
