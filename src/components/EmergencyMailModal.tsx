import React, { useState } from "react";
import { Mail, Send, ShieldAlert, AlertTriangle, CheckCircle, X, User, Phone, Clock, ExternalLink, ArrowLeft } from "lucide-react";
import { motion } from "motion/react";

interface EmergencyMailModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserProfile?: any;
}

export default function EmergencyMailModal({ isOpen, onClose, currentUserProfile }: EmergencyMailModalProps) {
  const [senderName, setSenderName] = useState(currentUserProfile?.name || "");
  const [senderEmail, setSenderEmail] = useState(currentUserProfile?.email || "");
  const [senderPhone, setSenderPhone] = useState(currentUserProfile?.phoneNumber || "");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "emergency">("high");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSendMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!senderName.trim() || !senderEmail.trim() || !subject.trim() || !message.trim()) {
      setError("Please complete all required fields (*).");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/emergency/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          senderName: senderName.trim(),
          senderEmail: senderEmail.trim(),
          senderPhone: senderPhone.trim(),
          priority,
          subject: subject.trim(),
          message: message.trim()
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Server returned an error status");
      }

      const result = await response.json();
      if (result.success) {
        setSuccess(true);
      } else {
        throw new Error("Transmitting emergency alert failed.");
      }
    } catch (err: any) {
      console.error("Emergency dispatch error:", err);
      setError(err.message || "Failed to transmit emergency communication. Please use the direct mailto link below.");
    } finally {
      setLoading(false);
    }
  };

  const generateMailtoUrl = () => {
    const recipient = "dhananjaid230@gmail.com";
    const mailSubject = encodeURIComponent(`[ACMA-HUB EMERGENCY - ${priority.toUpperCase()}] ${subject}`);
    const mailBody = encodeURIComponent(
      `Sender Name: ${senderName}\n` +
      `Sender Email: ${senderEmail}\n` +
      `Sender Phone: ${senderPhone || "N/A"}\n` +
      `Priority LEVEL: ${priority.toUpperCase()}\n\n` +
      `Message:\n${message}\n\n` +
      `-- Sent securely from AcademiaMatch Hub Emergency Portal`
    );
    return `mailto:${recipient}?subject=${mailSubject}&body=${mailBody}`;
  };

  return (
    <div id="emergency-mail-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-xl bg-slate-950 border border-red-500/30 rounded-3xl p-6 md:p-8 shadow-2xl shadow-red-950/20 relative overflow-hidden"
      >
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-3xl rounded-full" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-red-650/5 blur-3xl rounded-full" />

        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-xl border border-white/5 transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider"
        >
          <ArrowLeft className="w-3 h-3" />
          Back to Home
        </button>

        <div className="flex items-center gap-3 border-b border-red-500/20 pb-4 mb-6 mt-4 sm:mt-0">
          <div className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-2xl">
            <ShieldAlert className="w-6 h-6 text-red-500 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-mono tracking-wider text-white uppercase">EMERGENCY FOUNDER TRANSMISSION</h2>
            <p className="text-[10px] text-red-400 font-mono tracking-widest uppercase">DIRECT CONTACT HANDSHAKE PROTOCOL</p>
          </div>
        </div>

        {success ? (
          <div className="space-y-6 py-4 text-center">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-md font-bold font-mono text-white uppercase">COMMUNICATION DISPATCHED</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Your high-priority emergency communication has been logged in the system database. The founder admin has been notified.
              </p>
            </div>

            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 space-y-3 max-w-md mx-auto">
              <p className="text-[10px] font-mono text-slate-400">
                To guarantee immediate delivery regardless of local database synchronization, we recommend dispatching a direct email from your device:
              </p>
              <a
                href={generateMailtoUrl()}
                className="w-full bg-red-600 hover:bg-red-500 text-white font-mono font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer border border-red-500/20 shadow-lg"
              >
                <ExternalLink className="w-4 h-4" />
                LAUCH CLIENT MAIL HANDSHAKE
              </a>
            </div>

            <button
              onClick={() => {
                setSuccess(false);
                setSubject("");
                setMessage("");
                onClose();
              }}
              className="px-6 py-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-xl border border-white/10 text-xs font-mono transition-all cursor-pointer"
            >
              Close Portal
            </button>
          </div>
        ) : (
          <form onSubmit={handleSendMail} className="space-y-4">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-mono p-3 rounded-xl flex items-center gap-2 animate-shake">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Sender Name *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Sender Email *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Contact Phone (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    placeholder="+919999999999"
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Priority Level *</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors cursor-pointer"
                >
                  <option value="low">LOW (General Enquiry)</option>
                  <option value="medium">MEDIUM (Standard Support)</option>
                  <option value="high">HIGH (Urgent Assistance)</option>
                  <option value="emergency">EMERGENCY (Critical Intervention)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Urgent Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Inappropriate user report / System auth error"
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Detailed Emergency Message *</label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Provide a detailed, professional explanation of the emergency or support needed..."
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-500 font-mono transition-colors resize-none"
              />
            </div>

            <div className="bg-red-500/5 border border-red-500/10 p-3 rounded-2xl flex items-start gap-2 text-[9px] font-mono text-red-400 leading-normal">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold uppercase">Recipient Seal:</span> dhananjaid230@gmail.com.
                <p>All emergency communications are logged, IP audited, and dispatched natively with highest delivery priority.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 border border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                BACK TO HOME
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 bg-red-650 hover:bg-red-600 border border-red-500/20 text-white rounded-xl text-xs font-mono font-bold transition-all shadow-lg shadow-red-950/40 cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                {loading ? "TRANSMITTING..." : "DISPATCH URGENT"}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
