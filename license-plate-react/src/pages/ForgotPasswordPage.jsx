import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowLeft, ArrowRight, Check, AlertCircle } from "lucide-react";

function loadAccounts() {
  try {
    const raw = localStorage.getItem("lp_accounts");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAccounts(list) {
  localStorage.setItem("lp_accounts", JSON.stringify(list));
}

function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState(null);
  const [newPass, setNewPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = (e) => {
    e.preventDefault();
    setError("");

    const accounts = loadAccounts();
    const found = accounts.find((acc) => acc.email.toLowerCase() === email.toLowerCase());

    if (!found) {
      setError("No account found with this email.");
      return;
    }

    setAccount(found);
    setStep(2);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!newPass || !confirm) {
      setError("Please fill all fields.");
      return;
    }
    if (newPass !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (newPass.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }

    const accounts = loadAccounts();
    const updated = accounts.map((acc) =>
      acc.email === account.email ? { ...acc, password: newPass } : acc
    );

    saveAccounts(updated);
    setSuccess(true);

    setTimeout(() => {
      navigate("/login");
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-surface-base flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-darker)] flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4 shadow-lg shadow-[var(--accent)]/20">
            PW
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">
            {step === 1 ? "Reset Password" : success ? "Success!" : "Create New Password"}
          </h1>
          <p className="text-zinc-500 mt-1">
            {step === 1
              ? "Enter your email to continue"
              : success
              ? "Your password has been reset"
              : `Resetting password for ${account?.email}`}
          </p>
        </div>

        {/* Card */}
        <div className="card">
          {success ? (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center mb-4">
                <Check size={32} className="text-green-400" />
              </div>
              <p className="text-zinc-300 mb-2">Password reset successful!</p>
              <p className="text-sm text-zinc-500">Redirecting to login...</p>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="email"
                    className="input pl-10"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
                Continue
                <ArrowRight size={18} />
              </button>
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="label">New Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    className="input pl-10"
                    placeholder="Enter new password"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label">Confirm Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    className="input pl-10"
                    placeholder="Confirm new password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 text-red-400 text-sm">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  className="btn-secondary flex items-center gap-2"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                >
                  <ArrowLeft size={16} />
                  Back
                </button>
                <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
                  <Check size={18} />
                  Reset Password
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Back to login */}
        <p className="text-center mt-6 text-sm text-zinc-500">
          Remember your password?{" "}
          <Link to="/login" className="text-[var(--accent)] hover:underline font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
