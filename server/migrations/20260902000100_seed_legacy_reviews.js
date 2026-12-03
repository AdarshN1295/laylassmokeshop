// One-time seed: the 12 reviews that used to be hardcoded in
// ReviewCards.jsx, inserted as pre-approved so the Testimonials page looks
// identical the moment that component switches to reading from the
// database. `title` didn't exist on the old hardcoded data (it was just
// name/rating/quote) — each one below is a short title distilled from that
// review's own quote, not new content.
//
// Guarded by a row-count check rather than relying solely on knex_migrations
// bookkeeping, so a manual re-run of this file is still a no-op.

exports.config = { transaction: false };

const { randomUUID } = require("crypto");

const LEGACY_REVIEWS = [
    {
        reviewer_name: "Dr. Neha Sharma (Gynaecologist)",
        title: "The most complete Ayurvedic kit I've seen",
        rating: 3,
        message:
            "As a gynaecologist, I have never seen a ready-to-use Ayurvedic kit this complete. It makes nutrition simple and worry-free for new moms. I recommend it to all my patients.",
    },
    {
        reviewer_name: "Aarushi Mehta",
        title: "Like a guiding grandmother in a box",
        rating: 5,
        message:
            "Layla’s was like a guiding grandmother in a box. Every product was thoughtfully made, and the calendar made it so easy to follow. It brought me back to strength naturally. I didn't feel alone in my postpartum.",
    },
    {
        reviewer_name: "Vandana Mittal",
        title: "A thoughtful gift for my daughter-in-law",
        rating: 4,
        message:
            "Hi Jyoti\nSo touched to receive the most thoughtful Layla’s kit from Jyoti Garg for my daughter-in-law, Ishita.\n\nEach element was filled with care, tradition, and wellness, just what a new mom needs. From the comforting touches to the nourishing goodness, everything felt like it was chosen straight from the heart.\n\nThank you for making this journey feel so loved and supported.",
    },
    {
        reviewer_name: "Rags",
        title: "Care in its purest form",
        rating: 5,
        message:
            "Hi Jyoti\nI just wanted to take a moment to truly appreciate the incredible care and thought you've poured into the Japa Hamper that you made for my daughter Garima. Every meal felt like it was made with so much love and intention.\n\nTaste-wise, it was not just delicious, was also deeply comforting. The warmth and nourishment in each dish supported not just physical recovery, but also emotional well-being. I could genuinely feel the difference in her energy levels and overall strength.\n\nAs a mother-in-law, I found it so reassuring to know that this kind of traditional, healing food was being made available with such authenticity and heart. It brought immense peace of mind to see how well it supported recovery.\n\nThank you for doing what you do. It's more than just food, it's care in its purest form.",
    },
    {
        reviewer_name: "Kopal",
        title: "A quiet comfort in the postpartum chaos",
        rating: 5,
        message:
            "Postpartum was overwhelming - healing, nursing, sleepless nights. But Layla’s became my quiet comfort in the chaos. Their products, rooted in age-old dadi-nani ke nuskhe and made with the best quality ingredients, felt like they were made just for me.\n\nTheir products helped me regain strength, supported my lactation naturally, and made me feel nourished from the inside out.\n\nAt a time when I needed care the most, they showed up like a warm hug. So grateful I found them. Truly a postpartum essential!",
    },
    {
        reviewer_name: "Namita Somani",
        title: "Wholesome, traditional, and easy to consume",
        rating: 5,
        message:
            "A big thank you for curating such a thoughtful and wholesome Layla’s food range. Each item was rooted in traditional postpartum wisdom, yet felt light, tasty, and easy to consume.\n\nThe Vidaang Ukala, Lakadong Turmeric Latte, Dashmool Laddoo, and Kamarkas Ajwain mix were especially comforting and nourishing - something I genuinely looked forward to each day. They supported recovery beautifully without feeling heavy or overwhelming.\n\nThe Millet Chilla/Dosa Mix was a lovely addition - nutritious, filling, and so easy to prepare. It added healthy variety to my mornings without any fuss.\n\nYour ready-to-use format was also a huge help to my mother-in-law, who would have otherwise had to source and prepare all of this at home. It made the Layla’s journey smoother for both of us and brought peace of mind.\n\nThank you for reviving and simplifying this beautiful tradition. I will wholeheartedly recommend your offerings to every new mom I know!",
    },
    {
        reviewer_name: "Swati Acharya",
        title: "Superb packaging, delicious taste",
        rating: 5,
        message:
            "We ordered the panjiri, the taste was really nice, packaging is superb, clear information and instructions on the label, the condition was all good. Very tasty, my mother in law also loved it.",
    },
    {
        reviewer_name: "Ruchi Gupta",
        title: "Tasted just like naani's cooking",
        rating: 4,
        message:
            "The panjeeri taste was out of this world . So delicious and made with such love and care that I remembered my naani ke haath ka taste after eating it . Will definitely try more products from Layla’s . 😋👌🏻",
    },
    {
        reviewer_name: "Alka",
        title: "Excellent quality, one-stop for laylas food",
        rating: 3,
        message: "All the things are very nice in taste.. easy one stop for all the laylas food. Excellent quality!",
    },
    {
        reviewer_name: "Priya",
        title: "Perfect for gifting to loved ones",
        rating: 5,
        message:
            "My experience with laylas products was extremely good,the packaging,the taste was just perfect!! Must use these products n gift also to our lovables .",
    },
    {
        reviewer_name: "Nikita Manglani",
        title: "Made my mother's postpartum easy",
        rating: 4,
        message:
            "Thank you LAYLA’S for the well researched and thoughtful food products. Each and everything is so delicious, nutritious, and so rich in quality. You made my mother's life easy. And the detailed write up that comes with each box truly helped us. My lactation has increased thanks to your herbed powders and flours. A special mention goes to the mukhwas which really helped after meals to freshen up my taste buds. I am waiting to try the dosa mix next.",
    },
    {
        reviewer_name: "Ishitas Mother-in-Law (NRI)",
        title: "A blessing for us living abroad",
        rating: 5,
        message:
            "We live abroad and had no idea how to manage postpartum rituals. This box was a blessing. I felt peace knowing my daughter-in-law was getting traditional healing",
    },
];

exports.up = async function up(knex) {
    const [{ count }] = await knex("reviews").count({ count: "*" });
    if (Number(count) > 0) return;

    const rows = LEGACY_REVIEWS.map((review) => ({
        id: randomUUID(),
        ...review,
        status: "approved",
    }));

    await knex("reviews").insert(rows);
};

exports.down = async function down(knex) {
    await knex("reviews")
        .whereIn("reviewer_name", LEGACY_REVIEWS.map((review) => review.reviewer_name))
        .del();
};
