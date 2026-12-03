import { useRef, useState } from "react";
import { subscribeNewsletter } from "../lib/newsletter.js";
export default function NewsletterForm({ placeholder = "Your email address", buttonText = "Subscribe", buttonClassName = "", formClassName = "", inputClassName = "", statusClassName = "" }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true; setBusy(true); setMessage(""); setFailed(false);
    try { const result = await subscribeNewsletter(email); setMessage(result.message); setEmail(""); }
    catch (error) { setMessage(error.message); setFailed(true); }
    finally { sending.current = false; setBusy(false); }
  }
  return <><form onSubmit={submit} aria-label="Newsletter signup" aria-busy={busy} className={formClassName}>
    <input type="email" name="email" autoComplete="email" maxLength={255} required aria-label="Email address" placeholder={placeholder} value={email} onChange={event => setEmail(event.target.value)} disabled={busy} className={inputClassName} />
    <button type="submit" disabled={busy} className={buttonClassName}>{busy ? "Subscribing..." : buttonText}</button>
  </form>{message && <small role={failed ? "alert" : "status"} className={statusClassName}>{message}</small>}</>;
}
