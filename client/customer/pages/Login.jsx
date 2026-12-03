import StoreHeader from "../src/components/StoreHeader.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { requestLoginOtp, verifyLoginOtp } from "../src/lib/customerAuth.js";

import { useCustomerAuth } from "../src/lib/useCustomerAuth.js";

const field = "box-border block w-full rounded-xl border border-[#30445d] bg-[#091321] px-4 py-3.5 text-base text-white outline-none placeholder:text-[#70839c] focus:border-[#00e7e8] focus:ring-2 focus:ring-[#00e7e8]/15 disabled:opacity-60";
const button = "w-full cursor-pointer rounded-xl border-0 bg-[#00e7e8] px-5 py-3.5 text-base font-semibold text-[#05232d] hover:bg-[#66f6ef] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00e7e8] disabled:cursor-not-allowed disabled:opacity-50";

export default function Login() {
  const { session, loading } = useCustomerAuth();
  const location = useLocation();
  const destination = location.state?.from;
  const next = typeof destination === "string" && destination.startsWith("/") && !destination.startsWith("//") && destination !== "/login" ? destination : "/account";
  const [expiresAt, setExpiresAt] = useState(0);
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState(["", "", "", ""]);
  const code = digits.join("");
  const [step, setStep] = useState("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const otpInputs = useRef([]);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => { if (step === "otp" && !busy && !code) otpInputs.current[0]?.focus(); }, [step, busy, code]);
  useEffect(() => {
    if (!resendAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [resendAt]);
  function updateDigit(index, value) {
    const numbers = value.replace(/\D/g, "");
    if (value && !numbers) return;
    setDigits(previous => {
      const next = [...previous];
      if (!numbers) next[index] = "";
      else numbers.slice(0, 4 - index).split("").forEach((digit, offset) => { next[index + offset] = digit; });
      return next;
    });
    if (numbers) otpInputs.current[Math.min(index + numbers.length, 3)]?.focus();
  }
  function navigateDigits(event, index) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      setDigits(previous => previous.map((digit, position) => position === index - 1 ? "" : digit));
      otpInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      otpInputs.current[Math.max(0, Math.min(3, index + (event.key === "ArrowLeft" ? -1 : 1)))]?.focus();
    }
  }
  async function sendCode(event) {
    event?.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const data = await requestLoginOtp(email.trim().toLowerCase());
      setEmail(email.trim().toLowerCase()); setDigits(["", "", "", ""]); setStep("otp");
      const sentAt = Date.now(); setNow(sentAt);
      setResendAt(sentAt + (data.resendInSeconds ?? 30) * 1000);
      setExpiresAt(sentAt + (data.expiresInSeconds ?? 600) * 1000);
      setNotice("Code sent. Check your inbox and spam folder.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function signIn(event) {
    event.preventDefault();
    if (!/^\d{4}$/.test(code)) { setError("Enter the 4-digit code from your email."); return; }
    setBusy(true); setError("");
    try { await verifyLoginOtp(email, code); setStep("success"); setResendAt(0); setNotice(""); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  if (session) return <Navigate to={next} replace />;
  if (loading) return <p role="status" className="min-h-screen bg-[#070d18] p-8 text-white">Checking your session...</p>;
  return (
    <div className="min-h-screen bg-[#070d18] font-['Barlow',Arial,sans-serif] text-[#f6f7fb] [background-image:radial-gradient(ellipse_at_10%_15%,#35203f66,transparent_45%),radial-gradient(ellipse_at_90%_20%,#07445355,transparent_50%)] [&_*]:box-border">
      <StoreHeader />
      <section className="mx-auto flex min-h-[calc(100svh-100px)] max-w-[520px] items-center px-5 pb-20 pt-8">
        <section className="w-full rounded-2xl border border-[#2a3b54] bg-[#0e192b]/90 p-7 shadow-[0_24px_90px_#0005] sm:p-10" aria-labelledby="login-title">
          <div className="mb-7">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#00e7e8]">Layla's Smoke Shop</span>
            <h1 id="login-title" className="mb-2 mt-3 font-['Barlow_Condensed',Arial,sans-serif] text-4xl font-bold uppercase tracking-wide">{step === "success" ? "You're signed in" : step === "otp" ? "Check your email" : "Welcome back"}</h1>
            <p className="m-0 text-sm leading-6 text-[#a8bad0]">{step === "success" ? `Welcome to Layla's, ${email}.` : step === "otp" ? `Enter the 4-digit code sent to ${email}.` : "Enter your email to sign in or create an account."}</p>
          </div>
          {error && <p role="alert" className="mb-5 rounded-lg border border-[#6d3446] bg-[#381d2a] px-3 py-2.5 text-sm text-[#ffb2c1]">{error}</p>}
          {step === "otp" && expiresAt > 0 && <p role="status" className="text-sm text-[#a8bad0]">{now >= expiresAt ? "Your code has expired. Request a new code." : `Code expires in ${Math.ceil((expiresAt - now) / 60000)} minute(s).`}</p>}
          {notice && <p role="status" className="mb-5 text-sm text-[#9fece8]">{notice}</p>}
          {step === "success" ? <Link to="/collections" className={`${button} block text-center no-underline`}>Continue shopping</Link> : (
            <form aria-busy={busy} onSubmit={step === "email" ? sendCode : signIn}>
              <label htmlFor={step === "email" ? "login-email" : "login-otp"} className="mb-2 block text-sm font-medium text-[#d5dfed]">{step === "email" ? "Email address" : "4-digit OTP"}</label>
              {step === "email" ? <input id="login-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={event => setEmail(event.target.value)} required disabled={busy} className={field} /> : <div role="group" aria-label="4-digit email verification code" className="grid grid-cols-4 gap-3">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={element => { otpInputs.current[index] = element; }}
                    id={index === 0 ? "login-otp" : `login-otp-${index + 1}`}
                    name={`code-${index + 1}`}
                    aria-label={`Digit ${index + 1} of 4`}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    pattern="[0-9]"
                    maxLength={4}
                    placeholder="0"
                    value={digit}
                    onFocus={event => event.target.select()}
                    onChange={event => updateDigit(index, event.target.value)}
                    onKeyDown={event => navigateDigits(event, index)}
                    onPaste={event => {
                      event.preventDefault();
                      const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
                      if (pasted) updateDigit(pasted.length >= 4 ? 0 : index, pasted.slice(0, 4));
                    }}
                    required
                    disabled={busy}
                    className={`${field} min-w-0 px-0 py-4 text-center text-2xl font-semibold sm:text-3xl`}
                  />
                ))}
              </div>}
              <button type="submit" disabled={busy || (step === "otp" && (code.length !== 4 || now >= expiresAt))} className={`${button} mt-5`}>{busy ? (step === "email" ? "Sending code..." : "Verifying...") : step === "email" ? "Send OTP" : "Sign in"}</button>
              {step === "otp" && <div className="mt-5 flex items-center justify-between gap-4 text-sm">
                <button type="button" disabled={busy} onClick={() => { setStep("email"); setDigits(["", "", "", ""]); setError(""); setNotice(""); setResendAt(0); }} className="cursor-pointer border-0 bg-transparent p-0 text-[#b5c7dc] hover:text-white disabled:opacity-50">Change email</button>
                <button type="button" disabled={busy || seconds > 0} onClick={sendCode} className="cursor-pointer border-0 bg-transparent p-0 text-[#00e7e8] disabled:cursor-not-allowed disabled:text-[#8296ad]">{seconds > 0 ? `Resend in ${seconds}s` : "Resend OTP"}</button>
              </div>}
            </form>
          )}
        </section>
      </section>
    </div>
  );
}
