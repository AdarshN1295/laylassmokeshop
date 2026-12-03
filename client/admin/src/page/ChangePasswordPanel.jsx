import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, X } from "lucide-react";

import { changePasswordRequest, errorMessage, requestPasswordChangeOtp } from "../lib/api";

const EMPTY_FORM = {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    otpCode: "",
};

function formatSeconds(seconds) {
    if (seconds <= 0) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export default function ChangePasswordPanel({ email, onClose }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [visible, setVisible] = useState({ current: false, next: false });
    const [sendingCode, setSendingCode] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [resendAt, setResendAt] = useState(0);
    const [expiresAt, setExpiresAt] = useState(0);
    const [now, setNow] = useState(Date.now());
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        function onKeyDown(event) {
            if (event.key === "Escape") onClose();
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    useEffect(() => {
        if (!otpSent && !resendAt && !expiresAt) return undefined;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [otpSent, resendAt, expiresAt]);

    const resendSeconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
    const expirySeconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));

    const canSubmit = useMemo(
        () =>
            form.currentPassword
            && form.newPassword
            && form.confirmPassword
            && form.otpCode.length === 4
            && !sendingCode
            && !submitting,
        [form, sendingCode, submitting]
    );

    function updateField(name, value) {
        setError("");
        setNotice("");
        setForm((current) => ({
            ...current,
            [name]: name === "otpCode" ? value.replace(/\D/g, "").slice(0, 4) : value,
        }));
    }

    async function sendCode() {
        if (sendingCode || resendSeconds > 0) return;

        setError("");
        setNotice("");
        setSendingCode(true);

        try {
            const data = await requestPasswordChangeOtp();
            const sentAt = Date.now();
            setOtpSent(true);
            setResendAt(sentAt + Number(data.resendInSeconds || 30) * 1000);
            setExpiresAt(sentAt + Number(data.expiresInSeconds || 600) * 1000);
            setNotice(data.message || "Verification code sent.");
        } catch (requestError) {
            setError(errorMessage(requestError, "Unable to send a verification code right now."));
        } finally {
            setSendingCode(false);
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (submitting) return;

        setError("");
        setNotice("");

        if (form.newPassword !== form.confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        if (!/^\d{4}$/.test(form.otpCode)) {
            setError("Enter the 4-digit verification code.");
            return;
        }

        setSubmitting(true);
        try {
            const data = await changePasswordRequest(form.currentPassword, form.newPassword, form.otpCode);
            setForm(EMPTY_FORM);
            setOtpSent(false);
            setResendAt(0);
            setExpiresAt(0);
            setNotice(data.message || "Password updated.");
        } catch (requestError) {
            setError(errorMessage(requestError, "Unable to change your password."));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4"
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Change password"
                className="w-full max-w-md overflow-hidden rounded-2xl bg-admin-panel shadow-xl"
            >
                <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
                    <div>
                        <p className="text-sm font-semibold text-gray-900">Change password</p>
                        <p className="mt-0.5 text-xs text-gray-400">{email || "Admin email"}</p>
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
                    {error && (
                        <div role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                            <span>{error}</span>
                        </div>
                    )}

                    {notice && (
                        <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.9} />
                            <span>{notice}</span>
                        </div>
                    )}

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-gray-700">Current password</span>
                        <span className="relative block">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type={visible.current ? "text" : "password"}
                                value={form.currentPassword}
                                onChange={(event) => updateField("currentPassword", event.target.value)}
                                autoComplete="current-password"
                                className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-10 text-sm text-gray-800 focus:border-emerald-300 focus:bg-admin-panel focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                            <button
                                type="button"
                                onClick={() => setVisible((state) => ({ ...state, current: !state.current }))}
                                aria-label={visible.current ? "Hide current password" : "Show current password"}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            >
                                {visible.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </span>
                    </label>

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-gray-700">New password</span>
                        <span className="relative block">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type={visible.next ? "text" : "password"}
                                value={form.newPassword}
                                onChange={(event) => updateField("newPassword", event.target.value)}
                                autoComplete="new-password"
                                className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-10 text-sm text-gray-800 focus:border-emerald-300 focus:bg-admin-panel focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                            <button
                                type="button"
                                onClick={() => setVisible((state) => ({ ...state, next: !state.next }))}
                                aria-label={visible.next ? "Hide new password" : "Show new password"}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                            >
                                {visible.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </span>
                    </label>

                    <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-gray-700">Confirm new password</span>
                        <input
                            type={visible.next ? "text" : "password"}
                            value={form.confirmPassword}
                            onChange={(event) => updateField("confirmPassword", event.target.value)}
                            autoComplete="new-password"
                            className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 focus:border-emerald-300 focus:bg-admin-panel focus:outline-none focus:ring-2 focus:ring-emerald-100"
                        />
                    </label>

                    <div>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                            <label htmlFor="admin-password-otp" className="text-sm font-medium text-gray-700">
                                Email code
                            </label>
                            {otpSent && expirySeconds > 0 && (
                                <span className="text-xs text-gray-400">Expires in {formatSeconds(expirySeconds)}</span>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <input
                                id="admin-password-otp"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={4}
                                value={form.otpCode}
                                onChange={(event) => updateField("otpCode", event.target.value)}
                                className="h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 text-center text-base font-semibold tracking-[0.25em] text-gray-800 focus:border-emerald-300 focus:bg-admin-panel focus:outline-none focus:ring-2 focus:ring-emerald-100"
                            />
                            <button
                                type="button"
                                onClick={sendCode}
                                disabled={sendingCode || resendSeconds > 0}
                                className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {sendingCode ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                                {resendSeconds > 0 ? `${resendSeconds}s` : "Send"}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-admin-accent text-sm font-medium text-white transition hover:bg-admin-accent-hover focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? (
                            <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Updating…
                            </>
                        ) : (
                            "Update password"
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
