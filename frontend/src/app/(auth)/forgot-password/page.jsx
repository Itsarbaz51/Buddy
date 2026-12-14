"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";
import toast from "react-hot-toast";
import apiClient from "@/lib/apiClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const sendCode = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return toast.error("Enter a valid email address.");
    setLoading(true); setMessage("");
    try {
      const { data } = await apiClient.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setCodeSent(true);
      setMessage(data?.message || "If an account exists for this email, a reset code has been sent.");
    } catch (error) { toast.error(error?.response?.data?.message || "Could not send the reset code. Please try again."); }
    finally { setLoading(false); }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) return toast.error("Enter the 6-digit code from your email.");
    if (password.length < 8) return toast.error("Password must be at least 8 characters.");
    if (password !== confirmPassword) return toast.error("Passwords do not match.");
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/reset-password", { email: email.trim().toLowerCase(), code, password });
      toast.success(data?.message || "Password updated. You can now log in.");
      window.location.assign("/login");
    } catch (error) { toast.error(error?.response?.data?.message || "Could not reset password. Check the code and try again."); }
    finally { setLoading(false); }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        <Link href="/login" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600"><ArrowLeft size={17}/> Back to login</Link>
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><KeyRound size={24}/></div>
        <h1 className="text-2xl font-extrabold text-slate-900">Forgot password?</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{codeSent ? "Enter the code we emailed you and choose a new password." : "Enter your account email and we’ll send you a reset code."}</p>
        {message && <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        <form onSubmit={codeSent ? resetPassword : sendCode} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Email address
            <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:border-indigo-500"><Mail size={17} className="text-slate-400"/><input className="w-full py-3 outline-none" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading}/></span>
          </label>
          {codeSent && <>
            <label className="block text-sm font-semibold text-slate-700">6-digit code<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}/></label>
            <label className="block text-sm font-semibold text-slate-700">New password<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={password} onChange={(e) => setPassword(e.target.value)}/></label>
            <label className="block text-sm font-semibold text-slate-700">Confirm new password<input className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-indigo-500" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/></label>
          </>}
          <button disabled={loading} className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60">{loading ? "Please wait…" : codeSent ? "Reset password" : "Send reset code"}</button>
        </form>
        {codeSent && <button onClick={sendCode} disabled={loading} className="mt-4 w-full text-sm font-semibold text-indigo-600 disabled:opacity-60">Send code again</button>}
      </section>
    </main>
  );
}
