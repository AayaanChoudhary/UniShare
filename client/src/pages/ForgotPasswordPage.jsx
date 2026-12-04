import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";

const CAMPUS_IMAGE = "/saculties.webp";

const fieldBase =
  "w-full pl-12 pr-4 py-3.5 bg-white border border-[#dfe6f1] rounded-xl text-[14px] text-[#1e293b] placeholder-[#64748b] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#0a4da2] focus:ring-1 focus:ring-[#0a4da2] transition-colors";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    setError("");
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address first.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setOtpSent(true);
      setResendTimer(data.resendAfterSeconds || 30);
    } catch (err) {
      setError(err.response?.data?.message || "Could not issue password reset OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!otpSent) {
      await handleSendOtp();
      return;
    }

    if (!/^\d{6}$/.test(otpInput.trim())) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }
    if (newPassword.trim().length < 6 || newPassword.trim().length > 64) {
      setError("New password must be between 6 and 64 characters.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        otp: otpInput.trim(),
        newPassword,
      });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Password reset failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex min-h-[100dvh] lg:h-[100dvh] w-full items-center justify-center overflow-x-hidden lg:overflow-hidden bg-[#eef3fc] p-0 md:p-4 lg:p-6"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div className="flex h-full w-full max-w-[1100px] overflow-hidden border border-[#e6ecf6] bg-white shadow-2xl md:max-h-[640px] md:rounded-3xl">
        <div className="relative hidden w-[45%] flex-col justify-between overflow-hidden text-white md:flex">
          <img src={CAMPUS_IMAGE} alt="University Campus" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(15,23,42,.20) 0%, rgba(15,23,42,.15) 50%, rgba(15,23,42,.60) 100%)" }} />
          <div className="relative z-10 flex flex-col items-center px-6 pt-[18%] text-center">
            <span className="text-3xl font-bold tracking-tight drop-shadow lg:text-[34px]">UniShare</span>
            <p className="mt-2 text-lg font-medium tracking-wide drop-shadow">Access more. Own less.</p>
          </div>
          <div className="relative z-10 px-8 pb-10">
            <p className="text-sm font-medium text-white/90 drop-shadow">
              Secure OTP-verified password recovery for SGT University students.
            </p>
          </div>
        </div>

        <div className="relative flex w-full flex-col justify-center overflow-y-auto bg-white px-6 py-6 sm:px-12 md:w-[55%] lg:px-14">
          <div className="relative z-10 mx-auto w-full max-w-[420px]">
            <h1 className="text-2xl font-bold tracking-tight text-[#0b1530] lg:text-[26px]">
              Reset Password
            </h1>
            <p className="mt-1 text-[13.5px] text-[#475569]">
              Enter your email address to receive a 6-digit verification OTP.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-600">
                {error}
              </div>
            )}

            {otpSent && !success && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-[#1148a8]">
                <p className="font-semibold">✓ OTP issued for {email}</p>
                <p className="mt-0.5 text-[11px] text-blue-700">
                  Check the backend server console for your 6-digit verification code.
                </p>
              </div>
            )}

            {success ? (
              <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                <p className="text-sm font-bold text-emerald-800">✓ Password reset successful!</p>
                <p className="mt-1 text-xs text-emerald-700">Redirecting you back to login...</p>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="mt-5 space-y-3.5">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#1e293b]">
                      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="20" height="16" x="2" y="4" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      maxLength={80}
                      placeholder="Email Address"
                      autoComplete="email"
                      className={fieldBase}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={resendTimer > 0 || loading}
                    className="shrink-0 rounded-xl border border-[#1148a8] bg-white px-4 text-xs font-semibold text-[#1148a8] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resendTimer > 0 ? `Resend (${resendTimer}s)` : otpSent ? "Resend OTP" : "Send OTP"}
                  </button>
                </div>

                {otpSent && (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      required
                      placeholder="Enter 6-digit OTP"
                      className="w-full rounded-xl border border-[#dfe6f1] bg-white px-4 py-3.5 text-center font-mono text-lg font-bold tracking-[0.35em]"
                    />

                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
                        maxLength={64}
                        placeholder="New Password (6–64 chars)"
                        autoComplete="new-password"
                        className="w-full rounded-xl border border-[#dfe6f1] bg-white px-4 py-3.5 pr-12 text-sm text-[#1e293b]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-semibold text-[#1e293b]"
                      >
                        {showPassword ? "Hide" : "Show"}
                      </button>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full cursor-pointer rounded-xl bg-[#1148a8] py-3.5 text-[15px] font-semibold text-white shadow-sm transition-all hover:bg-[#0d3c8f] disabled:opacity-70"
                >
                  {loading ? "Please wait..." : otpSent ? "Verify OTP & Reset Password" : "Send OTP"}
                </button>
              </form>
            )}

            <p className="mt-5 text-center text-[13px] text-[#1f2937]">
              Remember your password?{" "}
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="cursor-pointer font-semibold text-[#1d4ed8] hover:underline"
              >
                Back to Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
