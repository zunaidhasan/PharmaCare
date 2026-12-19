import React, { useState, useEffect } from "react";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { AuthUser, Role } from "../types";

import loginClinicalLabImg from "../assets/images/login_clinical_lab_1797659962335.jpg";

interface LoginConsoleProps {
  preferredRole?: Role;
  onBackToLanding: () => void;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

const LOGIN_IMG = loginClinicalLabImg;

type AuthMode = "signin" | "register" | "setup";

export default function LoginConsole({
  preferredRole,
  onBackToLanding,
  onAuthenticated,
}: LoginConsoleProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [requiresBootstrapCode, setRequiresBootstrapCode] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapCode, setBootstrapCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/status")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const isInit = Boolean(data.initialized);
        setInitialized(isInit);
        setRequiresBootstrapCode(Boolean(data.requiresBootstrapCode));
        if (!isInit && preferredRole !== Role.Customer) {
          setMode("setup");
        } else if (preferredRole === Role.Customer && isInit) {
          setMode("signin");
        }
      })
      .catch(() => {
        if (!active) return;
        setInitialized(true);
      });
    return () => {
      active = false;
    };
  }, [preferredRole]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      let endpoint = "/api/auth/login";
      let payload: Record<string, string> = { email, password };

      if (mode === "register") {
        endpoint = "/api/auth/register";
        payload = { name, email, phone, password };
      } else if (mode === "setup") {
        endpoint = "/api/auth/bootstrap";
        payload = { name, email, password, ...(requiresBootstrapCode ? { bootstrapCode } : {}) };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Authentication failed. Please check your details.");
        return;
      }

      onAuthenticated(data.token, data.user);
    } catch {
      setError("Unable to reach the authentication server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setError("");
    setMode(nextMode);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FA] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand / Atmosphere Panel */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0D1B1E] text-white overflow-hidden flex-col justify-between p-12">
        {!imgError && (
          <img
            src={LOGIN_IMG}
            alt="Serene clinical apothecary shelving in soft natural morning light"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#091315]/92 via-[#0D1B1E]/65 to-[#0D1B1E]/75" />

        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-lg font-bold tracking-tight text-white font-[var(--font-display)] cursor-pointer hover:opacity-85 transition-opacity"
          >
            PharmaCare
          </button>
          <span className="text-xs text-[#C4D3D6]">ZH Labs</span>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#7AD2C6]">
              Authorized Console Access
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-[-0.02em] text-white text-balance">
              Secure sign-in for pharmacy teams and patients.
            </h1>
            <p className="text-sm text-[#D5E1E3] leading-relaxed">
              Every inventory adjustment, prescription approval, and point-of-sale voucher is gated behind role-verified credentials.
            </p>
          </div>

          <div className="border-t border-white/15 pt-5 space-y-2 text-xs text-[#C4D3D6]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#7AD2C6] shrink-0" />
              <span>Admin, Pharmacist Staff, and Patient role isolation</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#7AD2C6] shrink-0" />
              <span>Server-side scrypt credential verification and in-memory sessions</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#B5C7CA]">
          Pharmacy Management System · A product of ZH Labs
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#33474E] hover:text-[#0D6E64] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to home</span>
          </button>
          <span className="text-xs font-medium text-[#5C7077] lg:hidden">
            PharmaCare · ZH Labs
          </span>
        </div>

        <div className="w-full max-w-md mx-auto py-10">
          <div className="space-y-2 mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0F1F24]">
              {mode === "setup"
                ? "Initialize Administrator"
                : mode === "register"
                ? "Create Patient Account"
                : "Sign in to PharmaCare"}
            </h2>
            <p className="text-sm text-[#5C7077]">
              {mode === "setup"
                ? "No administrator account exists yet. Create the primary Admin credentials to unlock the management console."
                : mode === "register"
                ? "Register to browse the medication catalog, upload prescriptions, and track orders."
                : preferredRole
                ? `Enter your credentials to open the ${preferredRole} workspace.`
                : "Enter your account email and password to access your assigned workspace."}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#EBF0F2] rounded-lg border border-[#DCE4E8] mb-6">
            {initialized === false && (
              <button
                type="button"
                onClick={() => switchMode("setup")}
                className={`flex-1 py-2 px-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  mode === "setup"
                    ? "bg-white text-[#0F1F24] shadow-xs"
                    : "text-[#5C7077] hover:text-[#0F1F24]"
                }`}
              >
                Admin Setup
              </button>
            )}
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`flex-1 py-2 px-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === "signin"
                  ? "bg-white text-[#0F1F24] shadow-xs"
                  : "text-[#5C7077] hover:text-[#0F1F24]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`flex-1 py-2 px-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === "register"
                  ? "bg-white text-[#0F1F24] shadow-xs"
                  : "text-[#5C7077] hover:text-[#0F1F24]"
              }`}
            >
              Patient Signup
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === "setup" || mode === "register") && (
              <div className="space-y-1.5">
                <label htmlFor="auth-name" className="block text-xs font-semibold text-[#33474E]">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={mode === "setup" ? "Dr. Hannah Patel" : "Alice Jenkins"}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] placeholder-[#8A9AA3] focus:outline-none focus:border-[#0D6E64] focus:ring-2 focus:ring-[#0D6E64]/15 transition-all"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#33474E]">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@pharmacy.org"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] placeholder-[#8A9AA3] focus:outline-none focus:border-[#0D6E64] focus:ring-2 focus:ring-[#0D6E64]/15 transition-all"
              />
            </div>

            {mode === "register" && (
              <div className="space-y-1.5">
                <label htmlFor="auth-phone" className="block text-xs font-semibold text-[#33474E]">
                  Phone number (optional)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] placeholder-[#8A9AA3] focus:outline-none focus:border-[#0D6E64] focus:ring-2 focus:ring-[#0D6E64]/15 transition-all"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#33474E]">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "signin" ? 1 : 8}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signin" ? "Enter your password" : "Minimum 8 characters"}
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] placeholder-[#8A9AA3] focus:outline-none focus:border-[#0D6E64] focus:ring-2 focus:ring-[#0D6E64]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5C7077] hover:text-[#0F1F24] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === "setup" && requiresBootstrapCode && (
              <div className="space-y-1.5">
                <label htmlFor="auth-bootstrap" className="block text-xs font-semibold text-[#33474E]">
                  Administrator setup passcode
                </label>
                <input
                  id="auth-bootstrap"
                  type="password"
                  required
                  value={bootstrapCode}
                  onChange={(e) => setBootstrapCode(e.target.value)}
                  placeholder="Enter configured setup passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4E8] rounded-lg text-[#0F1F24] placeholder-[#8A9AA3] focus:outline-none focus:border-[#0D6E64] focus:ring-2 focus:ring-[#0D6E64]/15 transition-all"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#0D6E64] hover:bg-[#09564E] rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {mode === "setup"
                  ? "Create Admin & Enter Console"
                  : mode === "register"
                  ? "Create Patient Account"
                  : "Sign In"}
              </span>
            </button>
          </form>

          <p className="mt-6 text-xs text-[#5C7077] leading-relaxed">
            {mode === "signin"
              ? "Pharmacist staff accounts are provisioned by your pharmacy administrator inside the Team Accounts section."
              : mode === "setup"
              ? "This one-time setup locks automatically once the first administrator account is created."
              : "Patient accounts only have access to the medication catalog, personal prescriptions, and order history."}
          </p>
        </div>

        <div className="text-xs text-[#5C7077] flex items-center justify-between border-t border-[#DCE4E8] pt-4">
          <span>PharmaCare Pharmacy Management System</span>
          <span>A product of ZH Labs</span>
        </div>
      </div>
    </div>
  );
}
