const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, after } = require('node:test');

// Stubs and a temp folder: never reach the real products table or uploads.
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bulk-images-'));
process.env.UPLOAD_DIR = uploadDir;
after(() => fs.rmSync(uploadDir, { recursive: true, force: true }));

const sharp = require('sharp');
const { parseDriveLink, downloadDriveImage } = require('../src/services/driveImage');
const { readImageSheet, planImages, applyProductImages } = require('../src/services/productBulkImages');

const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz';
const LINK = `https://drive.google.com/file/d/${ID}/view?usp=sharing`;
const png = () => sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } }).png().toBuffer();

test('reads file ids from Drive links and rejects everything else', () => {
    for (const link of [LINK, `https://drive.google.com/open?id=${ID}`, `https://drive.google.com/uc?export=view&id=${ID}`]) {
        assert.equal(parseDriveLink(link).id, ID);
    }
    assert.throws(() => parseDriveLink(`https://drive.google.com/drive/folders/${ID}`), /folder/);
    for (const link of ['http://127.0.0.1/a.png', `https://drive.google.com.evil.test/file/d/${ID}`, 'photo.jpg', '']) {
        assert.throws(() => parseDriveLink(link));
    }
});

test('reads sheets with friendly headers, several images and Windows encoding', () => {
    const csv = `Product Name,Product Image Drive Link\r\nCafé Pipe,"${LINK}, https://b.test/x"\r\n,\r\n'-Dash,${LINK}\r\n`;
    for (const encoding of ['utf8', 'latin1']) {
        assert.deepEqual(readImageSheet(Buffer.from(csv, encoding)), [
            { row: 2, name: 'Café Pipe', links: [LINK, 'https://b.test/x'] },
            { row: 4, name: '-Dash', links: [LINK] },
        ]);
    }
    assert.equal(readImageSheet(Buffer.from(`product_name,image_link\n007,${LINK}`))[0].name, '007');
    assert.throws(() => readImageSheet(Buffer.from('a,b\n1,2')), /product_name and image_link/);
});

test('plans by name without guessing', () => {
    const products = [{ id: 1, title: 'Glass  Pipe' }, { id: 2, title: 'Twin' }, { id: 3, title: 'twin' }];
    const plan = planImages([
        { row: 2, name: ' glass pipe ', links: [LINK] },
        { row: 3, name: 'Glass Pipe', links: [`https://drive.google.com/open?id=${ID}2`] },
        { row: 4, name: 'Twin', links: [LINK] },
        { row: 5, name: 'Glass', links: [LINK] },
        { row: 6, name: '', links: [LINK] },
    ], products);
    assert.deepEqual(plan.map((item) => item.status), ['ready', 'duplicate', 'not_found', 'invalid']);
    assert.equal(plan[0].productId, '1');
    assert.equal(plan[0].links.length, 2);
});

test('explains private, missing and non-image files', async () => {
    const reply = (body, status, type) => async () => new Response(body, { status, headers: { 'content-type': type } });
    await assert.rejects(downloadDriveImage(LINK, reply('sign in', 200, 'text/html')), /private/);
    await assert.rejects(downloadDriveImage(LINK, reply('no', 404, 'text/html')), /not found/);
    await assert.rejects(downloadDriveImage(LINK, reply('%PDF-1.4 hello there', 200, 'application/pdf')), /not a supported image/);
    const image = await downloadDriveImage(LINK, reply(await png(), 200, 'application/octet-stream'));
    assert.equal(image.mimetype, 'image/png');
});

test('updates only images, and leaves the product alone when a download fails', async () => {
    const queries = [];
    const client = {
        query: async (sql, params) => { queries.push([sql, params]); return { rows: [{ images: '["/uploads/products/old.jpg"]' }] }; },
        release() {},
    };
    const pool = { connect: async () => client };
    const buffer = await png();
    const download = async () => ({ buffer, mimetype: 'image/png' });
    const productDir = path.join(uploadDir, 'products');

    const replaced = await applyProductImages(pool, { productId: '1', links: [LINK], mode: 'replace' }, download);
    assert.equal(replaced.length, 1);
    assert.ok(fs.existsSync(path.join(productDir, path.basename(replaced[0]))));
    const updates = queries.filter(([sql]) => /^UPDATE/.test(sql));
    assert.equal(updates.length, 1);
    assert.match(updates[0][0], /^UPDATE products SET images = \$1, updated_at = CURRENT_TIMESTAMP WHERE id = \$2$/);

    const appended = await applyProductImages(pool, { productId: '1', links: [LINK], mode: 'append' }, download);
    assert.equal(appended[0], '/uploads/products/old.jpg');
    assert.equal(appended.length, 2);

    queries.length = 0;
    let calls = 0;
    await assert.rejects(applyProductImages(pool, { productId: '1', links: [LINK, LINK], mode: 'replace' }, async () => {
        if (++calls === 2) throw new Error('Image is private');
        return download();
    }), /Image 2: Image is private/);
    assert.deepEqual(queries, []);
    assert.equal(fs.readdirSync(productDir).length, 2);
});
