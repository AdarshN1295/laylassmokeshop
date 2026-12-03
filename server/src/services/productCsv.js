function cell(value) {
    let text = value == null ? '' : value instanceof Date ? value.toISOString() : typeof value === 'object' ? JSON.stringify(value) : String(value);
    // Prevent spreadsheet formula execution, including after leading whitespace.
    if (/^[\s\uFEFF]*[=+@-]/.test(text) && typeof value !== 'number') text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
}
function productCsv(products, variants, columns = []) {
    const fields = [...new Set(['id', ...columns, ...products.flatMap(Object.keys)])].filter(key => key !== 'variants_json');
    const grouped = new Map();
    for (const variant of variants) {
        if (!grouped.has(variant.product_id)) grouped.set(variant.product_id, []);
        grouped.get(variant.product_id).push(variant);
    }
    return '\uFEFF' + [fields.concat('variants_json').map(cell).join(','), ...products.map(product =>
        fields.map(key => cell(product[key])).concat(cell(grouped.get(product.id) || [])).join(','))].join('\r\n') + '\r\n';
}
module.exports = { productCsv };
