exports.config = { transaction: false };

function isPostgresql(knex) {
    return ["pg", "postgres", "postgresql"].includes(knex.client.config.client);
}

exports.up = async function up(knex) {
    if (isPostgresql(knex)) {
        await knex.raw(`
            CREATE TABLE IF NOT EXISTS blog_posts (
                id VARCHAR(64) PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(255) NOT NULL UNIQUE,
                excerpt TEXT,
                content TEXT,
                cover_image TEXT,
                cover_alt VARCHAR(255),
                author VARCHAR(120),
                category VARCHAR(120),
                tags JSONB,
                status VARCHAR(24) NOT NULL DEFAULT 'draft',
                published_at DATE,
                featured BOOLEAN NOT NULL DEFAULT FALSE,
                reading_minutes INTEGER,
                meta_title VARCHAR(255),
                meta_description VARCHAR(500),
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);
        // The storefront only ever asks for published posts sorted by date —
        // this keeps that the cheap path as the table grows.
        await knex.raw(`
            CREATE INDEX IF NOT EXISTS blog_posts_status_published_idx
                ON blog_posts (status, published_at DESC)
        `);
        return;
    }

    const exists = await knex.schema.hasTable("blog_posts");
    if (!exists) {
        await knex.schema.createTable("blog_posts", (table) => {
            table.charset("utf8mb4");
            table.collate("utf8mb4_unicode_ci");
            table.string("id", 64).primary();
            table.string("title", 255).notNullable();
            table.string("slug", 255).notNullable().unique();
            table.text("excerpt");
            table.text("content", "longtext");
            table.text("cover_image");
            table.string("cover_alt", 255);
            table.string("author", 120);
            table.string("category", 120);
            table.json("tags");
            table.string("status", 24).notNullable().defaultTo("draft");
            table.date("published_at");
            table.boolean("featured").notNullable().defaultTo(false);
            table.integer("reading_minutes");
            table.string("meta_title", 255);
            table.string("meta_description", 500);
            table.timestamp("created_at").notNullable().defaultTo(knex.fn.now());
            table.timestamp("updated_at").notNullable().defaultTo(knex.fn.now());
            table.index(["status", "published_at"], "blog_posts_status_published_idx");
        });
    }
};

exports.down = async function down(knex) {
    await knex.schema.dropTableIfExists("blog_posts");
};
