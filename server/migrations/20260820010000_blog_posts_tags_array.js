// blog_posts.tags was created as jsonb, but the rest of this codebase
// (productRoutes.js, and the live products table) passes JS arrays straight
// through to pg as query parameters — node-postgres encodes those as a
// Postgres array literal ("{a,b}"), which is valid for a native text[]
// column but not for jsonb, so any blog post with a tag failed to save.
// This brings tags in line with how products.tags actually works.

exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

exports.up = async function up(knex) {
    if (!isPostgresql(knex)) return; // mysql's json column + normalizeMysqlParam already works correctly

    // ALTER COLUMN ... USING doesn't allow a per-row subquery (ARRAY(SELECT
    // jsonb_array_elements_text(...))), and this table has no real posts
    // in it yet — so drop and recreate rather than fight the USING clause.
    await knex.raw(`ALTER TABLE blog_posts DROP COLUMN tags`);
    await knex.raw(`ALTER TABLE blog_posts ADD COLUMN tags text[]`);
};

exports.down = async function down(knex) {
    if (!isPostgresql(knex)) return;

    await knex.raw(`
        ALTER TABLE blog_posts
        ALTER COLUMN tags TYPE jsonb
        USING to_jsonb(tags)
    `);
};
