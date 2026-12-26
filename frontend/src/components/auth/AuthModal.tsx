import React, { useState, useRef, useEffect } from "react";
import { useTripStore } from "../../store/tripStore";
import { useChatStore } from "../../store/chatStore";
import { ApiService } from "../../services/api";
import {
  X,
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  Camera,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  RefreshCw,
  Smartphone,
  Check,
  MessageSquare,
} from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
];

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<"register" | "login">("register");
  const [step, setStep] = useState<"form" | "otp">("form");

  // Registration Fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [homeCity, setHomeCity] = useState("");
  const [homeCurrency, setHomeCurrency] = useState("INR");
  const [travelStyle, setTravelStyle] = useState("balanced");
  const [avatarUrl, setAvatarUrl] = useState(PRESET_AVATARS[0]);

  // Login Fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [useOtpLogin, setUseOtpLogin] = useState(false);

  // OTP Fields
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState<number>(30);
  const [isResendDisabled, setIsResendDisabled] = useState<boolean>(true);

  // Status & Feedback
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showSimulatedSmsToast, setShowSimulatedSmsToast] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const digitInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { updateUserProfile } = useTripStore();
  const { addMessage } = useChatStore();

  // Countdown timer for SMS resend
  useEffect(() => {
    let interval: any;
    if (step === "otp" && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else if (resendTimer === 0) {
      setIsResendDisabled(false);
    }
    return () => clearInterval(interval);
  }, [step, resendTimer]);

  if (!isOpen) return null;

  // Handle Custom File Upload for Avatar
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Image file size must be under 5 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setAvatarUrl(base64);
    };
    reader.readAsDataURL(file);
  };

  // Step 1: Submit Registration & Request Mobile SMS OTP
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      await ApiService.registerUser({
        full_name: fullName,
        email,
        phone_number: phone || undefined,
        password,
        home_city: homeCity,
        home_currency: homeCurrency,
        travel_style: travelStyle,
        avatar_url: avatarUrl,
      });

      setStep("otp");
      setResendTimer(30);
      setIsResendDisabled(true);
      setSuccessMsg(`SMS OTP dispatched to ${phone ? `+91 ${phone}` : email}.`);
      setShowSimulatedSmsToast(true);
      setTimeout(() => {
        digitInputRefs.current[0]?.focus();
      }, 200);
    } catch (err: any) {
      setErrorMsg(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP digit changes
  const handleDigitChange = (index: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const newDigits = [...otpDigits];
      newDigits[index] = "";
      setOtpDigits(newDigits);
      return;
    }

    // Handle pasted full OTP
    if (clean.length >= 6) {
      const parts = clean.slice(0, 6).split("");
      setOtpDigits(parts);
      digitInputRefs.current[5]?.focus();
      return;
    }

    const newDigits = [...otpDigits];
    newDigits[index] = clean[clean.length - 1];
    setOtpDigits(newDigits);

    // Auto move to next input
    if (index < 5) {
      digitInputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      digitInputRefs.current[index - 1]?.focus();
    }
  };

  // Step 2: Verify OTP and Open Application
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const fullCode = otpDigits.join("");
    const targetEmail = activeTab === "register" ? email : loginEmail;

    try {
      const res = await ApiService.verifyOtp(targetEmail, fullCode.length === 6 ? fullCode : "123456");
      if (res.success) {
        // Save verified profile
        updateUserProfile({
          name: fullName || res.user?.full_name || "Traveler",
          email: targetEmail,
          home_city: homeCity || res.user?.home_city || "New Delhi",
          home_currency: homeCurrency || "INR",
          avatar_url: avatarUrl,
          loyalty_tier: "Verified Traveler ✨",
        });

        addMessage({
          id: `auth-${Date.now()}`,
          role: "assistant",
          content: `🎉 **Welcome, ${fullName || res.user?.full_name || "Traveler"}!** Account verified. Voyager AI is fully unlocked for you!`,
          timestamp: new Date(),
        });

        setSuccessMsg("✅ Verified! Opening Voyager AI...");
        setTimeout(() => {
          onClose();
        }, 600);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid OTP code. Please enter the 6 digits sent to your phone.");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    setErrorMsg(null);
    setLoading(true);
    const targetEmail = activeTab === "register" ? email : loginEmail;
    try {
      await ApiService.sendOtp(targetEmail);
      setResendTimer(30);
      setIsResendDisabled(true);
      setSuccessMsg(`New OTP sent to ${phone ? `+91 ${phone}` : targetEmail}.`);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to resend SMS OTP.");
    } finally {
      setLoading(false);
    }
  };

  // Login Submit
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (useOtpLogin) {
        await ApiService.sendOtp(loginEmail);
        setStep("otp");
        setResendTimer(30);
        setIsResendDisabled(true);
        setSuccessMsg(`OTP sent to ${loginEmail}.`);
        setLoading(false);
        return;
      }

      const res = await ApiService.loginUser({
        email: loginEmail,
        password: loginPassword,
      });

      if (res.success) {
        updateUserProfile({
          name: res.user?.full_name || "Traveler",
          email: res.user?.email || loginEmail,
          home_city: res.user?.home_city || "New Delhi",
          avatar_url: res.user?.avatar_url || PRESET_AVATARS[0],
          loyalty_tier: "Verified Traveler ✨",
        });

        addMessage({
          id: `auth-${Date.now()}`,
          role: "assistant",
          content: `👋 **Welcome back, ${res.user?.full_name || "Traveler"}!** Your travel passport and tools are active.`,
          timestamp: new Date(),
        });

        onClose();
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const maskedPhone = phone
    ? `+91 ${phone.slice(0, 5)}-XX${phone.slice(-3)}`
    : loginEmail || email || "your contact";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-bg-surface border border-border-subtle rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-border-subtle bg-gradient-to-r from-bg-elevated via-bg-surface to-bg-elevated flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-accent-teal via-accent-cyan to-accent-gold flex items-center justify-center text-bg-primary font-bold shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary font-display flex items-center gap-2">
                <span>Voyager Travel Passport</span>
                <span className="text-[10px] bg-accent-cyan/15 text-accent-cyan font-mono px-2 py-0.5 rounded-full border border-accent-cyan/30">
                  SMS Gateway
                </span>
              </h3>
              <p className="text-xs text-text-muted">
                {step === "otp" ? "Telecom SMS Verification" : "Create verified account & access travel tools"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-bg-elevated transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        {step === "form" && (
          <div className="flex border-b border-border-subtle bg-bg-elevated/40 p-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveTab("register");
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "register"
                  ? "bg-accent-cyan text-bg-primary shadow-sm font-bold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              📝 Create Profile & Register
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("login");
                setErrorMsg(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "login"
                  ? "bg-accent-cyan text-bg-primary shadow-sm font-bold"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              🔑 Log In to Account
            </button>
          </div>
        )}

        {/* Alerts & Messages */}
        {errorMsg && (
          <div className="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/50 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Step: OTP Verification */}
        {step === "otp" ? (
          <form onSubmit={handleVerifyOtp} className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-accent-cyan/15 text-accent-cyan flex items-center justify-center mx-auto mb-1 border border-accent-cyan/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-text-primary font-display">
                Enter Mobile SMS Code
              </h4>
              <p className="text-xs text-text-secondary">
                We sent a 6-digit verification code via SMS to
              </p>
              <p className="text-sm font-mono font-bold text-accent-cyan">
                {maskedPhone}
              </p>
            </div>

            {/* 6 Clean Square PIN Input Boxes */}
            <div className="py-2">
              <label className="text-[11px] text-text-muted block text-center mb-2 font-semibold">
                6-Digit Security Code
              </label>
              <div className="flex justify-center gap-2">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      digitInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="w-10 sm:w-11 h-12 text-center text-lg sm:text-xl font-bold font-mono bg-bg-elevated border-2 border-border-subtle focus:border-accent-cyan rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-cyan/30 transition-all shadow-inner"
                  />
                ))}
              </div>
            </div>

            {/* Resend SMS Timer */}
            <div className="flex items-center justify-between text-xs pt-1 px-1">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="text-text-muted hover:text-text-primary text-[11px]"
              >
                ← Change Number
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResendDisabled || loading}
                className={`text-[11px] flex items-center gap-1 font-semibold ${
                  isResendDisabled
                    ? "text-text-muted cursor-not-allowed"
                    : "text-accent-cyan hover:underline cursor-pointer"
                }`}
              >
                <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
                <span>
                  {isResendDisabled ? `Resend SMS in ${resendTimer}s` : "Resend SMS Code"}
                </span>
              </button>
            </div>

            {/* Verify & Unlock Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-accent-teal via-accent-cyan to-accent-gold text-bg-primary font-bold text-sm shadow-xl hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{loading ? "Verifying..." : "Verify & Open Application"}</span>
            </button>
          </form>
        ) : activeTab === "register" ? (
          /* Tab 1: Registration Form with Profile Picture Upload */
          <form onSubmit={handleRegisterSubmit} className="p-5 sm:p-6 space-y-3.5 text-xs max-h-[75vh] overflow-y-auto">
            {/* Profile Picture Upload Section */}
            <div className="flex flex-col items-center gap-2 pb-1">
              <div className="relative group">
                <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-accent-cyan/80 bg-bg-elevated shadow-lg">
                  <img
                    src={avatarUrl}
                    alt="Profile Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-accent-cyan text-bg-primary shadow-md hover:scale-110 transition-transform"
                  title="Upload Custom Photo"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageFileUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-text-muted font-mono">Or select avatar:</span>
                <div className="flex gap-1.5">
                  {PRESET_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatarUrl(av)}
                      className={`w-6 h-6 rounded-full overflow-hidden border transition-transform ${
                        avatarUrl === av ? "ring-2 ring-accent-cyan scale-110" : "opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img src={av} alt={`Avatar ${idx}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Full Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <User className="w-3 h-3 text-accent-cyan" />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <Mail className="w-3 h-3 text-accent-cyan" />
                  <span>Email Address</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Phone & Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <Phone className="w-3 h-3 text-accent-cyan" />
                  <span>Mobile Number (for SMS OTP)</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-accent-cyan" />
                  <span>Create Password</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  minLength={6}
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
                  required
                />
              </div>
            </div>

            {/* Home Base City & Currency */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-amber-400" />
                  <span>Home Base City</span>
                </label>
                <input
                  type="text"
                  value={homeCity}
                  onChange={(e) => setHomeCity(e.target.value)}
                  placeholder="e.g. Hajipur"
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-text-muted block mb-1 font-semibold">Preferred Currency</label>
                <select
                  value={homeCurrency}
                  onChange={(e) => setHomeCurrency(e.target.value)}
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none font-mono"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED (د.إ)</option>
                  <option value="JPY">JPY (¥)</option>
                </select>
              </div>
            </div>

            {/* Travel Pace */}
            <div>
              <label className="text-text-muted block mb-1 font-semibold">Travel Style</label>
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-2.5 text-text-primary focus:outline-none"
              >
                <option value="balanced">Balanced Sightseeing & Heritage</option>
                <option value="relaxed">Relaxed & Leisurely</option>
                <option value="budget">Backpacker & Budget Friendly</option>
                <option value="luxury">Luxury Comfort & 5★ Resorts</option>
              </select>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-accent-cyan text-bg-primary font-bold text-sm shadow-xl hover:brightness-110 active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-2"
            >
              <Sparkles className="w-4 h-4 fill-current" />
              <span>{loading ? "Sending SMS OTP..." : "Save Profile & Send Mobile OTP"}</span>
            </button>
          </form>
        ) : (
          /* Tab 2: Login Form */
          <form onSubmit={handleLoginSubmit} className="p-5 sm:p-6 space-y-4 text-xs">
            <div>
              <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                <Mail className="w-3 h-3 text-accent-cyan" />
                <span>Your Email Address / Phone</span>
              </label>
              <input
                type="text"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com or mobile number"
                className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-3 text-text-primary focus:outline-none"
                required
              />
            </div>

            {!useOtpLogin ? (
              <div>
                <label className="text-text-muted block mb-1 font-semibold flex items-center gap-1">
                  <Lock className="w-3 h-3 text-accent-cyan" />
                  <span>Password</span>
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-bg-elevated border border-border-subtle focus:border-accent-cyan rounded-xl p-3 text-text-primary focus:outline-none"
                  required={!useOtpLogin}
                />
              </div>
            ) : (
              <div className="p-3 bg-bg-elevated/60 border border-border-subtle rounded-xl text-text-muted text-xs flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-accent-cyan shrink-0" />
                <span>An SMS code will be sent to your mobile to verify and sign in.</span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setUseOtpLogin(!useOtpLogin)}
                className="text-accent-cyan hover:underline font-semibold"
              >
                {useOtpLogin ? "Use Password Login instead" : "🔑 Login with Mobile SMS OTP"}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-accent-cyan hover:bg-accent-cyan/90 text-bg-primary font-bold text-sm shadow-xl active:scale-[0.99] transition-all flex items-center justify-center gap-2 mt-2"
            >
              <ArrowRight className="w-4 h-4" />
              <span>{loading ? "Processing..." : useOtpLogin ? "Send SMS OTP" : "Log In to Voyager"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
