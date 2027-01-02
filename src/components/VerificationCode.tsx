import { useEffect, useState } from "react";
import { getAuthErrorMessage, requestVerificationCode, confirmVerificationCode } from "@/lib/auth";

export default function VerificationCode({email,onVerified}: {email: string;onVerified?:()=>void}) {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(false);
  async function confirm() {
    if (busy || !otp.trim()) return;
    setBusy(true);
    setError("");
    try {
      await confirmVerificationCode(email, otp);
      setOtp("");
      setVerified(true);
      onVerified?.();
    } catch (e) {
      setError(getAuthErrorMessage(e, "Could not verify this code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function send() {
    if (busy || wait) return;
    setBusy(true);
    setError("");
    setSent(false);
    try {
      await requestVerificationCode(email);
      setOtp("");
      setSent(true);
      setWait(60);
    } catch (e) {
      setError(getAuthErrorMessage(e, "Unable to request a verification code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (verified) return <div className="ev-success" role="status">Email verified. Sign in again to refresh your account.</div>;
  return <div className="ev-stack">
    <p>Verification address <strong style={{overflowWrap:"anywhere"}}>{email}</strong></p>
    <button type="button" className="ev-btn outline" disabled={busy || wait > 0} onClick={send}>
      {busy ? "Please wait…" : wait ? `Resend in ${wait}s` : sent ? "Resend verification code" : "Send verification code"}
    </button>
    {sent && <div className="ev-success" role="status">Code requested. Check your inbox and spam folder.</div>}
    <form className="ev-fields" onSubmit={event => {event.preventDefault(); void confirm();}}>
      <label>Verification code
        <input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]+" placeholder="Code from your email" required value={otp}
          onChange={event => setOtp(event.target.value.replace(/\s/g,""))} />
      </label>
      <button className="ev-btn primary" disabled={busy || !otp.trim()} type="submit">Verify email</button>
    </form>
    {error && <div className="ev-error" role="alert">{error}</div>}

  </div>;
}
