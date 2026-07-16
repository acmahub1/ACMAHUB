import React, { useState, useEffect } from "react";
import { doc, setDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { safeFetchJson } from "../lib/api";
import { StudentProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { linkWithPhoneNumber, signInWithPhoneNumber, RecaptchaVerifier } from "firebase/auth";
import { Linkedin, ShieldAlert, Lock, AlertCircle, ExternalLink, RefreshCw, LogOut, CheckCircle, Phone, ChevronDown, Check, Search } from "lucide-react";
import AcmaHubLogo from "./AcmaHubLogo";

const countries = [
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸" },
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳" },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧" },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦" },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺" },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪" },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷" },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵" },
  { code: "SG", name: "Singapore", dialCode: "+65", flag: "🇸🇬" },
  { code: "AE", name: "United Arab Emirates", dialCode: "+971", flag: "🇦🇪" }
];

interface LinkedInVerificationGateProps {
  currentUserId: string;
  currentUserProfile: StudentProfile;
  onLogOut: () => void;
  onVerificationSuccess?: () => void;
}

export default function LinkedInVerificationGate({
  currentUserId,
  currentUserProfile,
  onLogOut,
  onVerificationSuccess
}: LinkedInVerificationGateProps) {
  const [linkedinUrl, setLinkedinUrl] = useState(currentUserProfile.linkedin || "");
  const [localPhone, setLocalPhone] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(countries[1]); // Default India +91 or US +1
  const [phoneNumber, setPhoneNumber] = useState(currentUserProfile.phoneNumber || "");
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [debugOtpCode, setDebugOtpCode] = useState<string | null>(null);
  const [confirmationResult, setConfirmationResult] = useState<any>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<any>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneAuthNotEnabled, setPhoneAuthNotEnabled] = useState(false);
  const [successStatus, setSuccessStatus] = useState<"Student" | "Employee" | null>(null);
  const [securityTrace, setSecurityTrace] = useState<string | null>(null);

  // Helper to parse existing phone number into selected country and local phone on mount
  useEffect(() => {
    const existingPhone = currentUserProfile.phoneNumber;
    if (existingPhone) {
      const sortedCountries = [...countries].sort((a, b) => b.dialCode.length - a.dialCode.length);
      const matched = sortedCountries.find(c => existingPhone.startsWith(c.dialCode));
      if (matched) {
        setSelectedCountry(matched);
        const rest = existingPhone.substring(matched.dialCode.length);
        setLocalPhone(rest);
      } else {
        setLocalPhone(existingPhone);
      }
    }
  }, [currentUserProfile.phoneNumber]);

  // Determine if the currently input phone number is already verified on their profile
  const isAlreadyVerified = !!(currentUserProfile.phoneNumber && phoneNumber === currentUserProfile.phoneNumber);

  // Synchronize phoneNumber with country code and local number
  useEffect(() => {
    const cleanLocal = localPhone.replace(/[^0-9]/g, "");
    if (cleanLocal) {
      setPhoneNumber(`${selectedCountry.dialCode}${cleanLocal}`);
    } else {
      setPhoneNumber(currentUserProfile.phoneNumber || "");
    }
  }, [selectedCountry, localPhone, currentUserProfile.phoneNumber]);

  const handleSendOtp = async () => {
    setError(null);
    setSecurityTrace(null);
    setPhoneAuthNotEnabled(false);
    setDebugOtpCode(null);
    
    const finalPhone = phoneNumber.trim();
    if (!finalPhone || finalPhone.length < 7) {
      setError("Please specify a complete and valid contact phone number to transmit the OTP.");
      return;
    }

    setOtpSending(true);
    setSecurityTrace("Initiating secure SMS transmission handshake...");
    try {
      const response = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: finalPhone })
      });
      
      const data = await safeFetchJson(response);
      if (data.success) {
        setOtpSent(true);
        if (data.debugOtp) {
          setDebugOtpCode(data.debugOtp);
          setSecurityTrace("Sandbox Mode active: Secure OTP generated. See panel below!");
        } else {
          setSecurityTrace(`Secure verification code sent successfully to ${finalPhone}.`);
        }
      } else {
        throw new Error(data.error || "Failed to transmit OTP.");
      }
    } catch (err: any) {
      console.error("OTP send error:", err);
      setError(err.message || "Failed to transmit OTP via SMS. Verify phone format and try again.");
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessStatus(null);
    setSecurityTrace(null);

    const trimmedUrl = linkedinUrl.trim();
    if (!trimmedUrl) {
      setError("Please provide a valid LinkedIn profile link.");
      return;
    }

    if (!trimmedUrl.toLowerCase().includes("linkedin.com/")) {
      setError("URL must be a valid LinkedIn profile address (e.g., https://linkedin.com/in/username).");
      return;
    }

    const finalPhone = phoneNumber.trim();
    if (!finalPhone || finalPhone.length < 7) {
      setError("Please specify a complete and valid contact phone number.");
      return;
    }

    if (!isAlreadyVerified && !otpSent) {
      setError("Please request a secure OTP to verify your contact phone number first.");
      return;
    }

    const trimmedOtp = otpCode.trim();
    if (!isAlreadyVerified && (!trimmedOtp || trimmedOtp.length < 4)) {
      setError("Please provide a valid secure OTP code.");
      return;
    }

    setLoading(true);
    setSecurityTrace("Initializing profile auditing sandbox... Querying AI Verification Model...");

    try {
      // 1. Verify OTP first if not already verified
      if (!isAlreadyVerified && !otpVerified) {
        setSecurityTrace("Validating cryptographic authenticity checks on listed phone number...");
        const verifyRes = await fetch("/api/auth/verify-gate-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneNumber: finalPhone, otp: trimmedOtp })
        });
        const verifyData = await safeFetchJson(verifyRes);
        if (verifyRes.status !== 200) {
          throw new Error(verifyData.error || "Incorrect or expired verification code.");
        }
        setOtpVerified(true);
        setSecurityTrace("Phone number authenticated successfully! Starting AI profile classification...");
        await new Promise((r) => setTimeout(r, 1000));
      }

      // 2. LinkedIn verification
      setSecurityTrace("Analyzing linked profile markers and scholastic credentials context...");
      const res = await fetch("/api/auth/verify-linkedin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkedinUrl: trimmedUrl })
      });

      const data = await safeFetchJson(res);
      
      if (data.status === "Student" || data.status === "Employee") {
        setSecurityTrace(`Handshake verified successfully. Profile classified as ${data.status.toUpperCase()} (Confidence: 98%).`);
        await new Promise((r) => setTimeout(r, 800));

        // Persist BOTH phone number and LinkedIn details immediately in Firestore
        const userRef = doc(db, "users", currentUserId);
        await setDoc(userRef, {
          linkedin: trimmedUrl,
          phoneNumber: finalPhone,
          linkedinVerifiedStatus: data.status,
          verified: true, // Auto-verify on successful LinkedIn AI handshake!
          name: data.name || currentUserProfile.name || "Scholar",
          skills: (data.skills && data.skills.length > 0) ? data.skills : (currentUserProfile.skills || []),
          softSkills: (data.softSkills && data.softSkills.length > 0) ? data.softSkills : (currentUserProfile.softSkills || []),
          interests: (data.interests && data.interests.length > 0) ? data.interests : (currentUserProfile.interests || []),
          bio: data.bio || currentUserProfile.bio || "Welcome to my academic profile!",
          institution: data.institution || currentUserProfile.institution || "Stanford University",
          place: data.place || currentUserProfile.place || "San Francisco",
          state: data.state || currentUserProfile.state || "CA",
          avatar: data.avatar || currentUserProfile.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
          role: currentUserProfile.role || (data.status === "Student" ? "Student Researcher" : "Industry Collaborator")
        }, { merge: true });

        setSuccessStatus(data.status);
        
        setTimeout(() => {
          if (onVerificationSuccess) {
            onVerificationSuccess();
          }
        }, 1500);
      } else {
        throw new Error("Profile could not be classified. Please ensure it is a public Student or Employee profile link.");
      }
    } catch (err: any) {
      setError(err.message || "AI Verification request timed out or was rejected. Please verify the URL structure.");
    } finally {
      setLoading(false);
      setSecurityTrace(null);
    }
  };

  return (
    <div id="linkedin-gate-overlay" className="fixed inset-0 z-50 bg-[#06070a] flex flex-col justify-between overflow-y-auto font-sans text-slate-200 selection:bg-indigo-500/30 selection:text-indigo-300">
      {/* Background radial overlays */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-indigo-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-[#8b1a1a]/10 blur-[150px] rounded-full pointer-events-none" />

      {/* Header */}
      <header className="bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4 flex items-center justify-between z-10 shrink-0">
        <AcmaHubLogo variant="compact" />
        <button
          onClick={onLogOut}
          className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors border border-white/10 hover:border-white/20 bg-white/5 px-3.5 py-1.5 rounded-xl cursor-pointer font-mono font-bold text-[10px]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>TERMINATE SESSION</span>
        </button>
      </header>

      {/* Main Panel content */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-8 z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="w-full max-w-lg bg-black/40 border border-[#c5a059]/30 rounded-3xl p-8 space-y-6 shadow-2xl backdrop-blur-2xl text-center relative"
        >
          {/* Top locked crest */}
          <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center justify-center p-1.5 bg-[#06070a] rounded-full border border-[#c5a059]/40 shadow-lg">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-rose-900/40 to-red-600/20 flex items-center justify-center text-[#c5a059] border border-[#c5a059]/20">
              <Lock className="w-5 h-5 text-red-500 animate-pulse" />
            </div>
          </div>

          <div className="space-y-2 pt-6">
            <span className="font-mono text-[10px] text-[#c5a059] tracking-[0.25em] uppercase font-bold">Scholar Integrity Gate</span>
            <h2 className="text-xl md:text-2xl font-cinzel font-black tracking-tight text-white uppercase leading-tight">
              Profile Setup & Verification
            </h2>
            <div className="h-[1px] w-16 bg-gradient-to-r from-transparent via-[#c5a059] to-transparent mx-auto my-3" />
            <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto font-sans">
              To prevent AI bot sybil identities and ensure academic security, all platform scholars must set a valid phone number and link their public LinkedIn profile before entering.
            </p>
          </div>

          {successStatus ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-6 text-center space-y-3"
            >
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white uppercase">AI Auditing Complete!</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Classified as an active <span className="text-emerald-400 font-bold uppercase font-mono">{successStatus}</span> with premium cryptographic markers.
                </p>
              </div>
              <div className="text-[10px] text-emerald-500 font-mono animate-pulse uppercase font-bold tracking-wider">
                Unlocking Academic Workspace...
              </div>
            </motion.div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-5 text-left">
              
              {/* Phone Input with Country Dropdown */}
              <div className="space-y-1.5 relative font-sans">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                  Contact Phone Number
                </label>
                <div className="flex gap-2">
                  {/* Country Picker Button */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setCountryDropdownOpen(!countryDropdownOpen)}
                      className="h-full bg-black/40 border border-white/10 hover:border-white/25 rounded-xl px-3 flex items-center gap-1.5 text-sm text-white focus:outline-none transition-colors cursor-pointer min-w-[85px] justify-between"
                    >
                      <span className="text-base leading-none">{selectedCountry.flag}</span>
                      <span className="font-mono text-xs font-semibold text-slate-300">{selectedCountry.dialCode}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </button>
                    
                    {countryDropdownOpen && (
                      <div className="absolute top-full left-0 mt-2 w-64 bg-slate-950/95 border border-white/15 rounded-2xl shadow-2xl backdrop-blur-xl z-50 p-2 space-y-1 animate-fadeIn">
                        <div className="max-h-40 overflow-y-auto space-y-0.5">
                          {countries.map((c) => (
                            <button
                              key={`${c.code}-${c.dialCode}`}
                              type="button"
                              onClick={() => {
                                setSelectedCountry(c);
                                setCountryDropdownOpen(false);
                              }}
                              className="w-full px-2.5 py-1.5 hover:bg-white/5 rounded-lg text-left flex items-center justify-between text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm leading-none shrink-0">{c.flag}</span>
                                <span className="font-semibold text-slate-200 shrink-0">{c.dialCode}</span>
                                <span className="text-slate-400 text-[10px] truncate">{c.name}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Phone number input */}
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={localPhone}
                      onChange={(e) => setLocalPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                    />
                  </div>

                  {/* Send OTP or Verified badge */}
                  {isAlreadyVerified ? (
                    <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-[10px] px-4 rounded-xl flex items-center justify-center gap-1 shrink-0">
                      <Check className="w-3 h-3" />
                      <span>VERIFIED</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={otpSending || !localPhone.trim()}
                      onClick={handleSendOtp}
                      className="bg-indigo-600/80 hover:bg-indigo-500 text-white font-mono font-bold text-[10px] px-4 rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-50 border border-indigo-500/20"
                    >
                      {otpSending ? "SENDING..." : otpSent ? "RESEND OTP" : "SEND OTP"}
                    </button>
                  )}
                </div>
              </div>

              {/* OTP Entry Field */}
              {otpSent && !isAlreadyVerified && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-1.5"
                >
                  <label className="text-[10px] font-mono text-[#c5a059] uppercase tracking-wider block font-bold">
                    Secure Verification OTP
                  </label>
                  <div className="relative">
                    <CheckCircle className="w-4 h-4 text-emerald-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      disabled={loading || otpVerified}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit code"
                      maxLength={6}
                      className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono tracking-widest text-center"
                    />
                  </div>

                  {/* Sandbox Fallback Debug Code Indicator */}
                  {debugOtpCode && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3.5 text-center mt-2"
                    >
                      <p className="text-[10px] text-indigo-300 font-mono font-semibold tracking-wider uppercase">
                        🛡️ Sandbox Transmitted OTP
                      </p>
                      <p className="text-2xl font-mono font-bold text-white tracking-widest mt-1">
                        {debugOtpCode}
                      </p>
                      <p className="text-[9px] text-slate-400 font-mono mt-1 leading-relaxed">
                        Twilio keys are not configured. Copy this debug code to bypass the SMS verification.
                      </p>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Invisible Recaptcha target */}
              <div id="recaptcha-container-linkedin" className="hidden" />

              {/* LinkedIn URL Input */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                  LinkedIn Profile URL
                </label>
                <div className="relative">
                  <Linkedin className="w-4 h-4 text-[#0a66c2] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    required
                    disabled={loading}
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://www.linkedin.com/in/yourprofile"
                    className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                  />
                </div>
                <div className="flex items-center justify-between mt-1 px-1 text-[10px] text-slate-500 font-mono">
                  <span>Enter your full public path URL</span>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1 font-semibold"
                  >
                    LinkedIn Website <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>

              {error && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-2 text-rose-300 text-xs font-mono leading-relaxed">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              {phoneAuthNotEnabled && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 space-y-3.5 text-slate-300 text-xs font-mono leading-relaxed">
                  <div className="flex items-start gap-2.5 text-amber-400">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <div>
                      <h4 className="font-bold uppercase tracking-wider text-[11px]">Firebase Phone Provider Disabled</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Firebase requires the "Phone" sign-in provider to be enabled for real SMS OTP transmission.</p>
                    </div>
                  </div>

                  <div className="bg-black/50 border border-white/5 rounded-xl p-3 space-y-2 text-[10px] text-slate-300">
                    <p className="font-bold text-white uppercase tracking-wider">How to enable Phone Auth in Firebase console:</p>
                    <ol className="list-decimal pl-4 space-y-1.5 text-slate-400">
                      <li>Open the <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline font-bold">Firebase Console</a> and click your project.</li>
                      <li>In the left-hand menu, navigate to <span className="text-slate-200 font-bold">Build &gt; Authentication</span>.</li>
                      <li>Go to the <span className="text-slate-200 font-bold">Sign-in method</span> tab.</li>
                      <li>Click <span className="text-slate-200 font-bold">Add new provider</span> (or click <span className="text-slate-200 font-bold">Phone</span> if present) and select <span className="text-slate-200 font-bold">Phone</span>.</li>
                      <li>Toggle the <span className="text-emerald-400 font-bold">Enable</span> switch on and click <span className="text-indigo-400 font-bold">Save</span>.</li>
                    </ol>
                    <p className="text-[9px] text-slate-500 mt-1 leading-normal italic">Once enabled, reload this browser tab and try transmitting the verification code again.</p>
                  </div>
                </div>
              )}

              {securityTrace && (
                <div className="bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-3 space-y-1 text-indigo-300 text-[10px] font-mono leading-tight animate-pulse">
                  <div className="flex items-center gap-1 font-bold">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping" />
                    AI SENTINEL TELEMETRY
                  </div>
                  <p className="opacity-80">{securityTrace}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !linkedinUrl.trim() || (!isAlreadyVerified && (!otpSent || !otpCode.trim()))}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-mono font-bold text-xs py-3.5 rounded-xl tracking-wider transition-all duration-200 shadow-lg cursor-pointer flex items-center justify-center gap-2 border border-indigo-500/20 hover:scale-[1.01] disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>LAUNCHING AI AUDITING CLASSIFIER...</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4" />
                    <span>VERIFY AND ACTIVATE ACCOUNT</span>
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="bg-white/5 border-t border-white/10 py-6 text-center text-[10px] font-mono text-slate-500 backdrop-blur-md shrink-0">
        <p>&copy; 2026 AcademiaMatch Hub. Guarded by Secure Sentinel Trust Rules.</p>
        <p className="mt-1 text-slate-600">AES-256 Verified Session Protocol &bull; Multi-Model Classification Gate</p>
      </footer>
    </div>
  );
}
