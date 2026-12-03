const pool = require("../config/db");
const mailer = require("./mailer");
const { EMAIL_RE } = require("./validation");

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function validateQuery(input) {
    const data = {};
    for (const [field, max] of [["name", 120], ["email", 254], ["subject", 160], ["message", 5000]]) {
        if (typeof input[field] !== "string") throw new Error(`Enter your ${field}`);
        data[field] = input[field].trim();
        if (!data[field] || data[field].length > max) throw new Error(`${field} must be between 1 and ${max} characters`);
        if (field !== "message" && /[\u0000-\u001f\u007f]/.test(data[field])) throw new Error(`Enter a valid ${field}`);
    }
    data.email = data.email.toLowerCase();
    if (!EMAIL_RE.test(data.email)) throw new Error("Enter a valid email address");
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(data.message)) throw new Error("Enter a valid message");
    if (data.message.length < 10) throw new Error("Your message must contain at least 10 characters");
    if (input.consent !== true) throw new Error("Please agree to be contacted about your message");
    return data;
}
async function notifyContactQuery(id, retry = false) {
    // Claim one delivery attempt. Stale attempts can be retried after a restart.
    const claimed = await pool.query(`UPDATE contact_queries SET email_status = 'sending', email_attempted_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND (email_status = 'pending'${retry ? " OR email_status = 'failed' OR (email_status = 'sending' AND email_attempted_at < $2)" : ""})`,
        retry ? [id, new Date(Date.now() - 60000)] : [id]);
    const result = await pool.query("SELECT * FROM contact_queries WHERE id = $1", [id]);
    const query = result.rows[0];
    if (!query || claimed.rowCount === 0) return query;
    let sent = false;
    try {
        const to = String(process.env.CONTACT_QUERY_EMAIL || process.env.ADMIN_ORDER_EMAIL || process.env.EMAIL_USER || "").trim();
        if (EMAIL_RE.test(to)) {
            sent = await mailer.sendMail({
                to, replyTo: { name: query.name, address: query.email },
                subject: `Contact query: ${query.subject}`,
                text: `New contact query\n\nName: ${query.name}\nEmail: ${query.email}\nSubject: ${query.subject}\n\n${query.message}\n\nReference: ${query.id}`,
                html: `<h2>New contact query</h2><p><strong>Name:</strong> ${escapeHtml(query.name)}<br><strong>Email:</strong> ${escapeHtml(query.email)}<br><strong>Subject:</strong> ${escapeHtml(query.subject)}</p><p style="white-space:pre-wrap">${escapeHtml(query.message)}</p><p>Reference: ${escapeHtml(query.id)}</p><p>View and manage this message in Admin &gt; Queries.</p>`,
            });
        }
    } catch (error) { console.error("Contact notification failed:", error.message); }
    await pool.query(`UPDATE contact_queries SET email_status = $2, notified_at = ${sent ? "CURRENT_TIMESTAMP" : "NULL"} WHERE id = $1`, [id, sent ? "sent" : "failed"]);
    return (await pool.query("SELECT * FROM contact_queries WHERE id = $1", [id])).rows[0];
}
module.exports = { validateQuery, notifyContactQuery };
