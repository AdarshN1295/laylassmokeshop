// Outgoing email via nodemailer over SMTP.

//

// help@laylas.info is a Google Workspace mailbox (MX and SPF both point at

// Google) — outbound mail goes straight through Gmail's own SMTP,

// smtp.gmail.com. EMAIL_PASSWORD is a Google App Password for this mailbox

// (myaccount.google.com/apppasswords, requires 2-Step Verification to be

// on), NOT its regular sign-in password — Gmail's SMTP rejects that outright.

//

// Setup: put the sending mailbox address in EMAIL_USER and its App Password

// in EMAIL_PASSWORD in server/.env. Override SMTP_HOST/SMTP_PORT/SMTP_SECURE

// only if the mailbox ever moves to a different provider.

//

// Same pattern as shiprocket.js: isConfigured() is false until EMAIL_USER

// and EMAIL_PASSWORD are set, and every send is best-effort — a missing/wrong

// credential disables email, it never breaks checkout. An order is real the

// moment it's in the database; the email is a courtesy on top of that.



const nodemailer = require("nodemailer");



function isConfigured() {

    return Boolean(process.env.EMAIL_USER && (process.env.EMAIL_APP_PASSWORD || process.env.EMAIL_PASSWORD));

}



/**

 * A rough plain-text rendering of an HTML email, used as the multipart

 * fallback below. HTML-only mail (no text/plain part at all) is itself a

 * spam signal to providers like Gmail — this doesn't need to be pretty,

 * just present.

 */

function htmlToText(html) {

    return String(html || "")

        .replace(/<style[\s\S]*?<\/style>/gi, " ")

        .replace(/<script[\s\S]*?<\/script>/gi, " ")

        .replace(/<br\s*\/?>/gi, "\n")

        .replace(/<\/(p|div|tr|h[1-6]|table)>/gi, "\n")

        .replace(/<[^>]+>/g, " ")

        .replace(/&nbsp;/gi, " ")

        .replace(/&amp;/gi, "&")

        .replace(/&lt;/gi, "<")

        .replace(/&gt;/gi, ">")

        .replace(/&quot;/gi, '"')

        .replace(/&#39;/gi, "'")

        .replace(/[ \t]+/g, " ")

        .replace(/[ \t]*\n[ \t]*/g, "\n")

        .replace(/\n{3,}/g, "\n\n")

        .trim();

}



let cachedTransporter = null;



function getTransporter() {

    if (!isConfigured()) return null;

    if (!cachedTransporter) {

        const port = Number(process.env.SMTP_PORT || 465);

        cachedTransporter = nodemailer.createTransport({

            host: process.env.SMTP_HOST || "smtp.gmail.com",
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 20000,

            port,

            // Port 465 is implicit TLS; 587 is STARTTLS. Default follows the

            // port unless SMTP_SECURE explicitly overrides it.

            secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,

            auth: {

                user: process.env.EMAIL_USER,

                pass: process.env.EMAIL_APP_PASSWORD || process.env.EMAIL_PASSWORD,

            },

        });

    }

    return cachedTransporter;

}



/**

 * Fire-and-forget from the caller's point of view: resolves to true/false

 * rather than throwing, so a mail failure (bad credentials, Gmail hiccup)

 * never becomes a 500 on an order that already succeeded. Every caller still

 * gets a console line either way, so a silently-broken mail setup doesn't

 * stay silent in the server log.

 */

async function sendMail({ to, subject, html, text, replyTo }) {

    const transporter = getTransporter();

    if (!transporter) {

        console.warn(`[mailer] EMAIL_USER/EMAIL_PASSWORD not set — skipped "${subject}" to ${to}`);

        return false;

    }

    if (!to) {

        console.warn(`[mailer] No recipient address — skipped "${subject}"`);

        return false;

    }



    try {

        await transporter.sendMail({

            from: `"${process.env.EMAIL_FROM_NAME || "LAYLA’S"}" <${process.env.EMAIL_USER}>`,

            to,
            ...(replyTo ? { replyTo } : {}),

            subject,

            html,

            // Sent as a multipart/alternative text part — every caller gets

            // this for free unless it passes its own.

            text: text || htmlToText(html),

        });

        console.log(`[mailer] Sent "${subject}" to ${to}`);

        return true;

    } catch (error) {

        console.error(`[mailer] Failed to send "${subject}" to ${to}:`, error.message);

        return false;

    }

}



async function verifyConfiguration() {
    const transporter = getTransporter();
    if (!transporter) throw new Error('Set EMAIL_USER and EMAIL_APP_PASSWORD in server/.env first.');
    return transporter.verify();
}
module.exports = { isConfigured, sendMail, verifyConfiguration };

