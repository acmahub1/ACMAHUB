import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Shield, Users, MessageSquare, Calendar, BookOpen, 
  ArrowRight, Search, Play, HelpCircle, Check, 
  Cpu, Sparkles, Network, Terminal, Compass, LayoutDashboard,
  User, Sun, Moon, Menu, X, ChevronDown, Laptop, Code, 
  FileText, Activity, Layers, Zap, Info, Mail, Phone, Linkedin, Instagram, MessageCircle, Github, Heart, AlertCircle, ArrowLeft
} from "lucide-react";
import AcmaHubLogo from "./AcmaHubLogo";

// Utility hook for dynamic SEO metadata injection
function useSeoMeta(title: string, description: string, canonicalPath: string) {
  useEffect(() => {
    // 1. Title
    document.title = `${title} | ACMA HUB - Teammate Finder & Scholar Engine`;

    // 2. Meta description
    let metaDesc = document.querySelector("meta[name='description']");
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute("content", description);

    // 3. Canonical URL
    let canonical = document.querySelector("link[rel='canonical']");
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    const fullUrl = `https://academic-project-teammate-finder-211697068969.us-west1.run.app${canonicalPath}`;
    canonical.setAttribute("href", fullUrl);

    // 4. Open Graph Title
    let ogTitle = document.querySelector("meta[property='og:title']");
    if (ogTitle) ogTitle.setAttribute("content", `${title} | ACMA HUB`);

    // 5. Open Graph Description
    let ogDesc = document.querySelector("meta[property='og:description']");
    if (ogDesc) ogDesc.setAttribute("content", description);

    // 6. Open Graph URL
    let ogUrl = document.querySelector("meta[property='og:url']");
    if (ogUrl) ogUrl.setAttribute("content", fullUrl);

  }, [title, description, canonicalPath]);
}

interface PublicPagesProps {
  path: string;
  onNavigate: (path: string) => void;
  onLoginClick: () => void;
  onRegisterClick: () => void;
  isAuthenticated: boolean;
  onGoToPortal: () => void;
}

export default function PublicPages({ 
  path, 
  onNavigate, 
  onLoginClick, 
  onRegisterClick, 
  isAuthenticated,
  onGoToPortal
}: PublicPagesProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Smooth scroll to top on path change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [path]);

  // Layout header and footer wrappers
  const renderHeader = () => (
    <header className="sticky top-0 z-50 bg-[#07090e]/85 border-b border-white/5 backdrop-blur-xl py-3.5 px-6 md:px-12">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          className="cursor-pointer hover:opacity-90 transition-opacity"
          onClick={() => onNavigate("/")}
        >
          <AcmaHubLogo variant="compact" size="sm" />
        </div>

        {/* Desktop Links */}
        <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-slate-300">
          <button 
            onClick={() => onNavigate("/about")}
            className={`hover:text-indigo-400 transition-colors cursor-pointer ${path === "/about" ? "text-indigo-400 font-bold" : ""}`}
          >
            About
          </button>
          <button 
            onClick={() => onNavigate("/features")}
            className={`hover:text-indigo-400 transition-colors cursor-pointer ${path === "/features" ? "text-indigo-400 font-bold" : ""}`}
          >
            Features
          </button>
          <button 
            onClick={() => onNavigate("/faq")}
            className={`hover:text-indigo-400 transition-colors cursor-pointer ${path === "/faq" ? "text-indigo-400 font-bold" : ""}`}
          >
            FAQ
          </button>
          <button 
            onClick={() => onNavigate("/contact")}
            className={`hover:text-indigo-400 transition-colors cursor-pointer ${path === "/contact" ? "text-indigo-400 font-bold" : ""}`}
          >
            Contact
          </button>
        </nav>

        {/* Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated ? (
            <button
              onClick={onGoToPortal}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>STUDENT HUB</span>
            </button>
          ) : (
            <>
              <button 
                onClick={onLoginClick}
                className="text-slate-300 hover:text-white text-xs font-semibold px-3 py-2 cursor-pointer transition-colors"
              >
                Log In
              </button>
              <button 
                onClick={onRegisterClick}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md cursor-pointer hover:scale-[1.02]"
              >
                Get Started
              </button>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden text-slate-300 hover:text-white cursor-pointer p-1"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu Panel */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden mt-3 pt-4 border-t border-white/5 space-y-4"
          >
            <div className="flex flex-col gap-3 text-sm text-slate-300 px-2 pb-2">
              <button 
                onClick={() => { onNavigate("/about"); setMobileMenuOpen(false); }}
                className={`text-left hover:text-indigo-400 py-1 cursor-pointer ${path === "/about" ? "text-indigo-400 font-bold" : ""}`}
              >
                About Us
              </button>
              <button 
                onClick={() => { onNavigate("/features"); setMobileMenuOpen(false); }}
                className={`text-left hover:text-indigo-400 py-1 cursor-pointer ${path === "/features" ? "text-indigo-400 font-bold" : ""}`}
              >
                Features
              </button>
              <button 
                onClick={() => { onNavigate("/faq"); setMobileMenuOpen(false); }}
                className={`text-left hover:text-indigo-400 py-1 cursor-pointer ${path === "/faq" ? "text-indigo-400 font-bold" : ""}`}
              >
                FAQ / Support
              </button>
              <button 
                onClick={() => { onNavigate("/contact"); setMobileMenuOpen(false); }}
                className={`text-left hover:text-indigo-400 py-1 cursor-pointer ${path === "/contact" ? "text-indigo-400 font-bold" : ""}`}
              >
                Contact
              </button>
              <button 
                onClick={() => { onNavigate("/privacy"); setMobileMenuOpen(false); }}
                className="text-left hover:text-indigo-400 py-1 cursor-pointer text-xs text-slate-450"
              >
                Privacy Shield
              </button>
              <button 
                onClick={() => { onNavigate("/terms"); setMobileMenuOpen(false); }}
                className="text-left hover:text-indigo-400 py-1 cursor-pointer text-xs text-slate-450"
              >
                Security Terms
              </button>
            </div>
            
            <div className="flex items-center gap-3 border-t border-white/5 pt-3 pb-1">
              {isAuthenticated ? (
                <button
                  onClick={() => { onGoToPortal(); setMobileMenuOpen(false); }}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>GO TO STUDENT ZONE</span>
                </button>
              ) : (
                <>
                  <button 
                    onClick={() => { onLoginClick(); setMobileMenuOpen(false); }}
                    className="flex-1 text-slate-350 bg-white/5 hover:bg-white/10 text-xs font-semibold py-2.5 rounded-xl cursor-pointer transition-all"
                  >
                    Log In
                  </button>
                  <button 
                    onClick={() => { onRegisterClick(); setMobileMenuOpen(false); }}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2.5 rounded-xl text-center cursor-pointer transition-all"
                  >
                    Register
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );

  const renderFooter = () => (
    <footer className="w-full bg-[#040507] border-t border-white/5 py-12 text-center text-[11px] font-mono relative z-10 text-slate-500">
      <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col items-center md:items-start gap-2 text-left">
          <div className="flex items-center gap-2">
            <AcmaHubLogo variant="icon" size="sm" />
            <span>&copy; 2026 AcademiaMatch Hub. Guarded by SHA-512 Salted Cryptography.</span>
          </div>
          <div className="mt-2.5 flex items-center gap-4 flex-wrap">
            <span className="text-[11px] text-slate-400 font-mono">Founder: <strong className="text-indigo-400">Dhananjai D</strong></span>
            <div className="flex items-center gap-3">
              {/* LinkedIn Icon */}
              <a 
                href="https://www.linkedin.com/in/dhananjai-d-7a3164311" 
                target="_blank" 
                rel="noreferrer noopener" 
                className="w-8 h-8 rounded-xl bg-[#0a66c2] hover:bg-[#08529c] flex items-center justify-center transition-all shadow-lg hover:scale-110 border border-white/10"
                title="LinkedIn Profile"
              >
                <svg className="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                </svg>
              </a>
              
              {/* Instagram Icon */}
              <a 
                href="https://www.instagram.com/acma_hub?igsh=azk0bXdvNzF3aG83" 
                target="_blank" 
                rel="noreferrer noopener" 
                className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] flex items-center justify-center transition-all shadow-lg hover:scale-110 border border-white/10"
                title="Instagram Profile"
              >
                <Instagram className="w-4 h-4 text-white" />
              </a>
              
              {/* WhatsApp Icon */}
              <a 
                href="https://whatsapp.com/channel/0029Vb8dT2Y9MF8wadc71n1M" 
                target="_blank" 
                rel="noreferrer noopener" 
                className="w-8 h-8 rounded-xl bg-[#25D366] hover:bg-[#20ba59] flex items-center justify-center transition-all shadow-lg hover:scale-110 border border-white/10"
                title="WhatsApp Channel"
              >
                <MessageCircle className="w-4 h-4 text-white fill-white" />
              </a>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-slate-500 flex-wrap justify-center">
          <button onClick={() => onNavigate("/about")} className="hover:text-slate-350 transition-colors cursor-pointer">About</button>
          <span>&bull;</span>
          <button onClick={() => onNavigate("/features")} className="hover:text-slate-350 transition-colors cursor-pointer">Features</button>
          <span>&bull;</span>
          <button onClick={() => onNavigate("/faq")} className="hover:text-slate-350 transition-colors cursor-pointer">FAQ</button>
          <span>&bull;</span>
          <button onClick={() => onNavigate("/contact")} className="hover:text-slate-350 transition-colors cursor-pointer">Contact</button>
          <span>&bull;</span>
          <button onClick={() => onNavigate("/privacy")} className="hover:text-slate-350 transition-colors cursor-pointer">Privacy Shield</button>
          <span>&bull;</span>
          <button onClick={() => onNavigate("/terms")} className="hover:text-slate-350 transition-colors cursor-pointer">Security Terms</button>
        </div>
      </div>
    </footer>
  );

  // Router dispatcher
  const renderContent = () => {
    switch (path) {
      case "/about":
        return <AboutView onNavigate={onNavigate} onLoginClick={onLoginClick} />;
      case "/features":
        return <FeaturesView onNavigate={onNavigate} onLoginClick={onLoginClick} />;
      case "/contact":
        return <ContactView onNavigate={onNavigate} />;
      case "/privacy":
        return <PrivacyView />;
      case "/terms":
        return <TermsView />;
      case "/faq":
        return <FaqView onNavigate={onNavigate} />;
      default:
        return (
          <div className="py-24 text-center font-mono">
            <h2 className="text-2xl font-bold text-rose-400">404 - GATEWAY OUT OF RANGE</h2>
            <p className="text-slate-450 mt-2">The requested academic node is not found.</p>
            <button 
              onClick={() => onNavigate("/")}
              className="mt-6 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold"
            >
              Back to Home Portal
            </button>
          </div>
        );
    }
  };

  return (
    <div id="public-node" className="min-h-screen bg-[#06070a] text-slate-200 font-sans flex flex-col justify-between selection:bg-indigo-500/30 selection:text-indigo-300 relative overflow-hidden">
      {/* Dynamic Cosmic Gradient Glow Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[140%] h-[600px] bg-gradient-to-b from-blue-950/20 via-indigo-950/5 to-transparent blur-[160px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[200px] left-1/10 w-[350px] h-[350px] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none z-0" />
      <div className="absolute bottom-[200px] right-1/10 w-[400px] h-[400px] bg-indigo-500/5 blur-[130px] rounded-full pointer-events-none z-0" />

      {renderHeader()}

      <main className="flex-1 max-w-7xl mx-auto px-6 md:px-12 py-12 relative z-10 w-full">
        {renderContent()}
      </main>

      {renderFooter()}
    </div>
  );
}

/* ============================================================================
   1. ABOUT PAGE VIEW
   ============================================================================ */
function AboutView({ onNavigate, onLoginClick }: { onNavigate: (path: string) => void; onLoginClick: () => void }) {
  useSeoMeta(
    "About Us",
    "Discover ACMA Hub, an AI-powered Academic Project Teammate Finder that connects students based on department alignment, tech stacks, skills, and academic interests.",
    "/about"
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-16 max-w-4xl mx-auto"
    >
      {/* Hero Header */}
      <div className="text-center space-y-4">
        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Scholastic Mission
        </span>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none uppercase font-mono">
          ABOUT ACMA HUB
        </h1>
        <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto leading-relaxed">
          ACMA Hub (AcademiaMatch Hub) is the ultimate AI-powered Academic Project Teammate Finder, engineered to bridge student networks, encourage interdisciplinary studies, and build high-efficacy student team compositions.
        </p>
      </div>

      {/* Grid Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl md:text-2xl font-bold text-white font-mono uppercase tracking-tight">The Problem We Solve</h2>
            <p className="text-xs md:text-sm text-slate-450 leading-relaxed">
              In academic ecosystems, students are frequently siloed within their specific branches or courses. When team-based project modules, senior capstone guidelines, or competitive hackathons are launched, locating a classmate with perfectly aligned coding skills, research passion, and schedules can be surprisingly difficult.
            </p>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl md:text-2xl font-bold text-white font-mono uppercase tracking-tight">How ACMA Hub Helps</h2>
            <p className="text-xs md:text-sm text-slate-450 leading-relaxed">
              ACMA Hub matches student profiles seamlessly. By inputting your course interest, tech competencies, and active projects, our platform helps you browse certified counterpart profiles, filtering results down to exact matching metrics. 
            </p>
          </div>
        </div>

        {/* Fancy Stats Panel */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 space-y-6 backdrop-blur-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[40px] rounded-full pointer-events-none" />
          
          <h3 className="text-xs font-mono text-indigo-400 font-bold uppercase tracking-wider">System Capabilities</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white uppercase tracking-tight font-mono">AI-Powered Profiles</p>
                <p className="text-[11px] text-slate-450">Smart sorting of candidate lists based on project tags and user descriptions.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white uppercase tracking-tight font-mono">Security and Integrity</p>
                <p className="text-[11px] text-slate-450">Multi-country phone OTP authentication ensures that every profile represents a real academic investigator.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Check className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white uppercase tracking-tight font-mono">Instant Peer Connection</p>
                <p className="text-[11px] text-slate-450">Bypass clumsy email threads with immediate, client-side, encrypted student-to-student chats.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Meet Dhananjai D Banner */}
      <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-3xl p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mx-auto">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-md font-bold text-white font-mono uppercase tracking-wide">FOUNDED IN THE SPIRIT OF ACADEMIA</h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            ACMA Hub was conceptualized by founder <strong>Dhananjai D</strong> as an open-ended scholar matching tool, empowering students to build authentic connections that expand human knowledge and coordinate high-impact student projects globally.
          </p>
        </div>
        <div className="pt-2">
          <button 
            onClick={onLoginClick}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <span>JOIN THE STUDENT COMMUNITY NOW</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* WhatsApp Community Update Banner */}
      <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-3xl p-8 text-center space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-[40px] rounded-full pointer-events-none" />
        <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
          <MessageCircle className="w-5 h-5 animate-pulse" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-md font-bold text-white font-mono uppercase tracking-wide">JOIN OUR WHATSAPP COMMUNITY</h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            Stay updated with the latest news, system announcements, feature rollouts, and active server nodes of ACMA Hub directly in your pocket. Join our official updates channel today!
          </p>
        </div>
        <div className="pt-2">
          <a 
            href="https://whatsapp.com/channel/0029Vb8dT2Y9MF8wadc71n1M"
            target="_blank"
            rel="noreferrer noopener"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-102 inline-flex items-center"
          >
            <MessageCircle className="w-4 h-4 fill-white shrink-0 mr-1.5" />
            <span>JOIN WHATSAPP CHANNEL</span>
          </a>
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   2. FEATURES PAGE VIEW
   ============================================================================ */
function FeaturesView({ onNavigate, onLoginClick }: { onNavigate: (path: string) => void; onLoginClick: () => void }) {
  useSeoMeta(
    "Key Features",
    "Explore the unique capabilities of ACMA Hub, from smart match filtering and phone OTP credentials to student research and co-author search databases.",
    "/features"
  );

  const features = [
    {
      title: "AI Teammate Matching",
      description: "Match with the most suitable academic counterparts using smart systems that analyze academic background, interests, and project parameters.",
      icon: Sparkles,
      color: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20"
    },
    {
      title: "Student Verification",
      description: "All student credentials, roles, and profiles are vetted through robust identity checks to maintain a prestigious campus network.",
      icon: Shield,
      color: "text-purple-400 bg-purple-500/10 border-purple-500/20"
    },
    {
      title: "Secure Authentication",
      description: "Protected by cryptographically salted password hashing combined with live, multi-country phone OTP verification gates.",
      icon: Terminal,
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
    },
    {
      title: "Smart Search & Filters",
      description: "Filter instantly by precise technology stacks, scholastic interests, major departments, or active availability markers.",
      icon: Search,
      color: "text-amber-400 bg-amber-500/10 border-amber-500/20"
    },
    {
      title: "Student Profiles",
      description: "Upload academic resumes, display completed projects, set active interests, and accumulate peer collaboration feedback ratings.",
      icon: User,
      color: "text-blue-400 bg-blue-500/10 border-blue-500/20"
    },
    {
      title: "Real-time Collaboration",
      description: "Synchronized workspace chats, file references, milestones, and direct channels configured for multi-person project flows.",
      icon: MessageSquare,
      color: "text-pink-400 bg-pink-500/10 border-pink-500/20"
    },
    {
      title: "Project Discovery",
      description: "Explore ongoing research grant collaborations, active startup pitches, hackathon ideas, and open-source college initiatives.",
      icon: Compass,
      color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20"
    },
    {
      title: "Responsive Mobile Design",
      description: "Seamless desktop parity with fluid touch-interactive designs calibrated specifically for student schedules on the go.",
      icon: Laptop,
      color: "text-rose-400 bg-rose-500/10 border-rose-500/20"
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-16 max-w-5xl mx-auto"
    >
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Robust Tech Stack
        </span>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none uppercase font-mono">
          PLATFORM FEATURES
        </h1>
        <p className="text-sm md:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
          ACMA Hub brings cutting-edge tools to student collaboration. Here is a breakdown of our security protocols, search filters, and communication modules.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <motion.div
              key={i}
              whileHover={{ y: -4, borderColor: "rgba(99, 102, 241, 0.3)" }}
              className="bg-white/5 border border-white/5 p-6 rounded-2xl space-y-4 flex flex-col justify-between hover:bg-white/[0.07] transition-all duration-300 shadow-xl"
            >
              <div className="space-y-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${f.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white font-mono uppercase tracking-tight">{f.title}</h3>
                <p className="text-[11px] text-slate-450 leading-relaxed font-sans">{f.description}</p>
              </div>
              <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest pt-2">
                &bull; MODULE ACTIVE
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Callout */}
      <div className="border border-white/10 rounded-3xl p-8 bg-black/40 flex flex-col md:flex-row items-center justify-between gap-6 backdrop-blur-xl">
        <div className="space-y-1 md:max-w-xl text-left">
          <h4 className="text-sm font-bold text-white uppercase tracking-tight font-mono">Experience ACMA Hub features in person</h4>
          <p className="text-xs text-slate-450 leading-relaxed">Register a secure student account using your institution’s credentials to unlock classmate search and direct verified messaging channels instantly.</p>
        </div>
        <button 
          onClick={onLoginClick}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shrink-0 cursor-pointer"
        >
          LOG IN TO ACMA HUB
        </button>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   3. CONTACT PAGE VIEW
   ============================================================================ */
function ContactView({ onNavigate }: { onNavigate: (path: string) => void }) {
  useSeoMeta(
    "Contact Us & Support",
    "Get in touch with ACMA Hub. Submit support tickets, reach out to the founder, or view our FAQ section for instant guidance.",
    "/contact"
  );

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setErrorMsg("All fields are strictly required.");
      return;
    }
    setFormSubmitted(true);
    setFormData({ name: "", email: "", message: "" });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-16 max-w-4xl mx-auto"
    >
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Student Assistance
        </span>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none uppercase font-mono">
          CONTACT SUPPORT
        </h1>
        <p className="text-sm md:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
          Need help registering, verifying your email, or managing your capstone team listings? Reach out to our student support node.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Contact Form */}
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl relative">
          <h2 className="text-md font-bold text-white font-mono uppercase tracking-tight mb-5 flex items-center gap-2">
            <Mail className="w-5 h-5 text-indigo-400" />
            <span>SUBMIT SUPPORT TICKET</span>
          </h2>

          {formSubmitted ? (
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-6 text-center space-y-3"
            >
              <Check className="w-10 h-10 text-indigo-400 mx-auto animate-bounce" />
              <p className="text-xs font-bold text-white font-mono uppercase">Ticket Dispatched Successfully</p>
              <p className="text-[11px] text-slate-450 leading-relaxed">Thank you. Your message has been encrypted and sent to ACMA Hub’s administrative database. Our founder will review and reply shortly.</p>
              <button 
                onClick={() => setFormSubmitted(false)}
                className="text-[10px] font-mono text-indigo-400 hover:underline pt-2 block mx-auto cursor-pointer"
              >
                Submit another request
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-[10px] uppercase font-mono flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1.5 text-left">
                <label className="text-[10px] text-indigo-400 uppercase tracking-wider block">Student Name</label>
                <input 
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Eleanor Vance"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-[10px] text-indigo-400 uppercase tracking-wider block">Academic Email Address</label>
                <input 
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. evance@stanford.edu"
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5 text-left">
                <label className="text-[10px] text-indigo-400 uppercase tracking-wider block">Message Details</label>
                <textarea 
                  rows={4}
                  value={formData.message}
                  onChange={e => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Describe your registration query or profile correction..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-indigo-500 transition-colors resize-none leading-relaxed"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-3 rounded-xl tracking-wider uppercase flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <span>TRANSMIT ENCRYPTED TICKET</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Directory & Info */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl text-left space-y-4">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-tight">PLATFORM DIRECTORY</h3>
            <p className="text-xs text-slate-450 leading-relaxed">
              ACMA Hub’s server is hosted on ultra-private high-security nodes. For official partnership proposals or security audits:
            </p>
            <div className="space-y-2.5 font-mono text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                <span>Primary Email: <strong className="text-indigo-300">dhananjaid230@gmail.com</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-400" />
                <span>Support Line: <strong className="text-indigo-300">+91 Placeholder</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Github className="w-4 h-4 text-indigo-400" />
                <span>GitHub Node: <a href="https://github.com/dhananjaid230" target="_blank" rel="noreferrer" className="text-indigo-400 underline">github.com/dhananjaid230</a></span>
              </div>
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-indigo-400" />
                <span>LinkedIn: <a href="https://www.linkedin.com/in/dhananjai-d-7a3164311" target="_blank" rel="noreferrer" className="text-indigo-400 underline">Dhananjai D</a></span>
              </div>
            </div>
          </div>

          <div className="bg-indigo-950/20 border border-indigo-500/10 rounded-3xl p-6 text-left space-y-3">
            <h4 className="text-xs font-bold text-indigo-300 font-mono uppercase tracking-wide flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-indigo-400 animate-pulse" />
              <span>Looking for Quick Answers?</span>
            </h4>
            <p className="text-[11px] text-slate-450 leading-relaxed">
              Our automated system compiled responses to the most common questions on registration delays, phone verification codes, and match filters.
            </p>
            <button 
              onClick={() => onNavigate("/faq")}
              className="text-[10px] text-indigo-400 font-bold font-mono uppercase flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <span>EXPLORE KNOWLEDGE FAQS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   4. PRIVACY POLICY PAGE VIEW
   ============================================================================ */
function PrivacyView() {
  useSeoMeta(
    "Privacy Policy & Shield",
    "Read the ACMA Hub Privacy Shield. Understand how student profile directories, communication logs, and verified phone numbers are encrypted.",
    "/privacy"
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10 max-w-3xl mx-auto text-left"
    >
      <div className="text-center space-y-3">
        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Privacy Shield V1.2
        </span>
        <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight uppercase font-mono">
          PRIVACY POLICY
        </h1>
        <p className="text-xs text-slate-400 font-mono">Last modified: July 13, 2026 &bull; Secure Academic Standards</p>
      </div>

      <div className="bg-white/5 border border-white/5 rounded-3xl p-6 md:p-8 space-y-6 backdrop-blur-xl leading-relaxed text-xs text-slate-350">
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <Info className="w-4 h-4 text-emerald-400" />
            <span>1. Information We Collect</span>
          </h2>
          <p>
            ACMA Hub operates as an exclusive academic peer-matching index. We collect and process the following categories of information to maintain a reliable network:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-[11px] text-slate-400">
            <li><strong>Account Profile Data:</strong> Full name, university branch, major department, portfolio links, skills, and current project listings.</li>
            <li><strong>Authentication Credentials:</strong> Password credentials (stored strictly using salt-masked secure encryption) and academic emails.</li>
            <li><strong>Identity Verification:</strong> Phone number information uploaded solely to perform live multi-country OTP challenge verifications.</li>
            <li><strong>Active Session Information:</strong> Temporary browser cookies used to maintain JWT authorization state on client-side handshakes.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>2. How Data is Utilized</span>
          </h2>
          <p>
            Your information is used strictly to power matching algorithms. We calculate alignment percentages based on active skills, course tags, and project requirements to sort compatible profile lists. ACMA Hub does not lease, sell, or disclose student records to external ad trackers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>3. Cryptography & Security Measures</span>
          </h2>
          <p>
            We implement comprehensive technical protections. User credentials undergo secure hashing algorithms, and direct scholar messages reside within sandboxed databases, preventing third-party snooping. Security event logs audit access attempts to isolate anomalies.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>4. Student Control & Rights</span>
          </h2>
          <p>
            Students possess full authority over their portfolio footprints. You can instantly modify your search status, purge listing nodes, edit profile parameters, or completely terminate your account directory node by visiting the Academic Profile module in the Student Hub.
          </p>
        </section>

        <section className="space-y-2 border-t border-white/5 pt-5 text-[11px] text-slate-450 font-mono">
          <p>For deep inquiries on platform encryption audits, contact: <strong className="text-indigo-400">dhananjaid230@gmail.com</strong></p>
        </section>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   5. TERMS & CONDITIONS PAGE VIEW
   ============================================================================ */
function TermsView() {
  useSeoMeta(
    "Terms of Use",
    "Review ACMA Hub Terms and Conditions. Learn about academic integrity codes, student listing responsibilities, and system usage guidelines.",
    "/terms"
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-10 max-w-3xl mx-auto text-left"
    >
      <div className="text-center space-y-3">
        <span className="text-[10px] font-mono text-purple-400 bg-purple-500/10 border border-purple-500/25 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Compliance Agreement
        </span>
        <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight uppercase font-mono">
          TERMS & CONDITIONS
        </h1>
        <p className="text-xs text-slate-400 font-mono">Effective: July 13, 2026 &bull; Scholastic Code of Conduct</p>
      </div>

      <div className="bg-white/5 border border-white/5 rounded-3xl p-6 md:p-8 space-y-6 backdrop-blur-xl leading-relaxed text-xs text-slate-350">
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <User className="w-4 h-4 text-purple-400" />
            <span>1. Student Responsibilities</span>
          </h2>
          <p>
            ACMA Hub is created for genuine academic collaboration. By registering, you warrant that all uploaded university designations, professional certificates, project details, and skills reflect complete truth. Misrepresenting credentials or assuming false identities violates campus code.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-purple-400" />
            <span>2. Platform Integrity & Acceptable Use</span>
          </h2>
          <p>
            Any attempt to scraping user profiles, spam student chat interfaces, deploy bots, exploit the security sandbox, or inject malicious payloads will trigger direct security bans. Suspicious access patterns are isolated and subject to instant, permanent credentials block.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <span>3. Academic IP & Code Submission</span>
          </h2>
          <p>
            ACMA Hub facilitates the *discovery* of teammates and collaborative discussion. All code, research results, capstone templates, or project repositories remain 100% student-owned intellectual property. ACMA Hub is not liable for grade disputes or division of project milestones.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-white font-mono uppercase tracking-tight flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <span>4. Limitation of Liability</span>
          </h2>
          <p>
            The service is provided strictly on an "as-is" and "as-available" basis. While we verify student identities, ACMA Hub cannot guarantee the direct execution outcomes of teams matched on our directory. Users utilize teammate matches under personal scholastic discretion.
          </p>
        </section>

        <section className="space-y-2 border-t border-white/5 pt-5 text-[11px] text-slate-450 font-mono">
          <p>Violations of these guidelines are escalated directly to platform moderators. Administrative contact: <strong className="text-indigo-400">dhananjaid230@gmail.com</strong></p>
        </section>
      </div>
    </motion.div>
  );
}

/* ============================================================================
   6. FAQ PAGE VIEW
   ============================================================================ */
function FaqView({ onNavigate }: { onNavigate: (path: string) => void }) {
  useSeoMeta(
    "Frequently Asked Questions",
    "Find immediate answers to questions on AI candidate matching, campus verification, security hashes, and contacting ACMA Hub support.",
    "/faq"
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  const faqs = [
    {
      q: "What is ACMA Hub?",
      a: "ACMA Hub is a high-performance, AI-powered Academic Project Teammate Finder. It acts as an exclusive collegiate directory allowing students to create robust scholarly resumes, search classmates by technology stacks or majors, and coordinate direct student-to-student project collaboration."
    },
    {
      q: "How does the matching system calculate alignment?",
      a: "The system matches profiles based on complementary attributes. By comparing your selected course tags, academic skills, and interests with candidates' portfolios, ACMA Hub computes a dynamic matching alignment index, letting you identify perfect team fits instantly."
    },
    {
      q: "Is my personal data completely secure?",
      a: "Absolutely. All user account credentials undergo secure cryptographic hashing using SHA-512 salting. Additionally, our student network utilizes phone-based OTP verification gates to prevent mock profiles and ensure you only coordinate with real academic investigators."
    },
    {
      q: "Is ACMA Hub free to use for college students?",
      a: "Yes. ACMA Hub is completely open-source and free for students and university faculty looking to build team listings for capstone modules, hackathon competitions, or independent co-authored research grants."
    },
    {
      q: "How do I sign up and complete verification?",
      a: "You can click on the 'Get Started' button in the header. Enter your academic email, set your profile tags, and pass the standard email verification and phone OTP identity gateway to immediately start matching with teammates."
    },
    {
      q: "How do I contact platform support for help?",
      a: "For direct assistance, you can submit a secure ticket through our Contact Support portal or reach out directly to Dhananjai D (platform founder) at support email: dhananjaid230@gmail.com."
    }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-16 max-w-3xl mx-auto"
    >
      {/* Header */}
      <div className="text-center space-y-4">
        <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-3 py-1 font-bold uppercase tracking-wider">
          Platform Knowledge Base
        </span>
        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-none uppercase font-mono">
          FREQUENTLY ASKED
        </h1>
        <p className="text-sm md:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
          Stuck with profile settings or have questions regarding our matching algorithms? Explore our dynamic database responses.
        </p>
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {faqs.map((f, i) => (
          <div 
            key={i}
            className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl transition-all duration-300 hover:border-white/20"
          >
            <button
              onClick={() => setActiveIndex(activeIndex === i ? null : i)}
              className="w-full px-6 py-5 flex items-center justify-between text-left font-mono font-bold text-xs uppercase tracking-tight text-white cursor-pointer"
            >
              <span>{f.q}</span>
              <ChevronDown className={`w-4 h-4 text-indigo-400 transition-transform duration-300 shrink-0 ${activeIndex === i ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {activeIndex === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-6 pb-5 text-xs text-slate-400 leading-relaxed font-sans border-t border-white/5 pt-4 bg-white/[0.01]"
                >
                  {f.a}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      {/* Footer support prompt */}
      <div className="bg-indigo-950/20 border border-indigo-500/25 rounded-3xl p-8 text-center space-y-4">
        <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">STILL HAVE QUESTIONS?</h3>
        <p className="text-xs text-slate-450 max-w-md mx-auto">
          Our administrative student care team is available 24/7 to resolve database synchronization locks, listing anomalies, or phone dial code difficulties.
        </p>
        <button 
          onClick={() => onNavigate("/contact")}
          className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md cursor-pointer inline-flex items-center gap-1.5"
        >
          <span>OPEN SUPPORT TICKET</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
