import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Shield, Users, MessageSquare, Calendar, BookOpen, 
  ArrowRight, Search, Play, HelpCircle, Check, 
  Cpu, Sparkles, Network, Terminal, Compass, LayoutDashboard,
  User, Sun, Moon, Menu, X, ChevronDown, Laptop, Code, 
  FileText, Activity, Layers, Zap, Info, Mail, Phone, Linkedin, Instagram, MessageCircle
} from "lucide-react";
import AcmaHubLogo from "./AcmaHubLogo";

interface LandingPageProps {
  onLoginClick: () => void;
  onRegisterClick: () => void;
  onNavigate?: (path: string) => void;
}

export default function LandingPage({ onLoginClick, onRegisterClick, onNavigate }: LandingPageProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Hover dropdown state
  const [activeDropdown, setActiveDropdown] = useState<"product" | "solutions" | "resources" | null>(null);
  
  // Interactive search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Interactive Product simulation states
  const [activeTab, setActiveTab] = useState<"chat" | "security" | "analytics">("chat");
  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: "Dr. Ross", text: "Welcome to AcademiaMatch! I read your paper on Distributed Ledger consensus. Let's collaborate.", time: "10:24 AM" },
    { id: 2, sender: "You", text: "Thank you Dr. Ross! I'd love to combine our research for the next SIGGRAPH submission.", time: "10:25 AM" }
  ]);

  // Track page scroll to toggle sticky navbar design
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Add new message to live interactive chat preview
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    setChatMessages([
      ...chatMessages,
      { id: Date.now(), sender: "You", text: chatMessage, time: "Just now" }
    ]);
    setChatMessage("");
    
    // Simulate auto-reply in 1 second
    setTimeout(() => {
      setChatMessages(prev => [
        ...prev,
        { 
          id: Date.now() + 1, 
          sender: "Dr. Ross", 
          text: "Excellent points! Let's arrange a live presentation soon.", 
          time: "Just now" 
        }
      ]);
    }, 1200);
  };

  return (
    <div 
      id="saas-portal"
      className={`min-h-screen transition-colors duration-500 font-sans selection:bg-indigo-500/30 selection:text-indigo-300 relative overflow-x-hidden flex flex-col justify-between ${
        isDarkMode ? "bg-[#06070a] text-slate-200" : "bg-slate-50 text-slate-800"
      }`}
    >
      {/* Dynamic Cosmic Gradient Glow Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[140%] h-[750px] bg-gradient-to-b from-blue-950/20 via-amber-950/5 to-transparent blur-[160px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[350px] left-1/10 w-[450px] h-[450px] bg-blue-500/6 blur-[130px] rounded-full pointer-events-none z-0" />
      <div className="absolute top-[450px] right-1/10 w-[500px] h-[500px] bg-amber-500/5 blur-[140px] rounded-full pointer-events-none z-0" />

      {/* ================= STICKY GLASSMORPHIC NAVBAR ================= */}
      <header 
        id="navbar-sticky"
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled 
            ? isDarkMode 
              ? "bg-[#07090e]/80 border-b border-white/5 backdrop-blur-xl py-3 shadow-[0_10px_30px_rgba(0,0,0,0.5)]" 
              : "bg-white/85 border-b border-slate-200 backdrop-blur-xl py-3 shadow-[0_10px_30px_rgba(0,0,0,0.05)]"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          
          {/* Left Side: Modern futuristic logo */}
          <div 
            id="brand-logo"
            className="cursor-pointer group shrink-0" 
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <AcmaHubLogo variant="compact" size="sm" />
          </div>

          {/* Center Navigation Links (With hover indicators and micro-dropdowns) */}
          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium tracking-wide">
            
            {/* Home link */}
            <a 
              href="#saas-portal" 
              className={`relative py-1 transition-colors duration-200 hover:text-indigo-400 ${
                isDarkMode ? "text-slate-300" : "text-slate-600"
              }`}
            >
              Home
            </a>

            {/* Product Dropdown Trigger */}
            <div 
              className="relative py-1 group"
              onMouseEnter={() => setActiveDropdown("product")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button 
                className={`flex items-center gap-1 cursor-pointer transition-colors duration-200 group-hover:text-indigo-400 ${
                  isDarkMode ? "text-slate-300" : "text-slate-600"
                }`}
              >
                <span>Product</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
              </button>
              
              <AnimatePresence>
                {activeDropdown === "product" && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute top-full left-1/2 -translate-x-1/2 mt-3 w-80 p-5 rounded-2xl shadow-2xl backdrop-blur-2xl border ${
                      isDarkMode 
                        ? "bg-[#090b11]/95 border-white/10 text-slate-300" 
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors">
                        <MessageSquare className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-xs text-white">Direct Chat Engine</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">Fast, high-integrity direct person-to-person messaging.</p>
                        </div>
                      </div>
                      <div className="flex gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors">
                        <Shield className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-xs text-white">Global OTP Shield</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">Authenticate using verified academic institutions and active phone lines.</p>
                        </div>
                      </div>
                      <div className="flex gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors">
                        <Compass className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-xs text-white">Discovery Index</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">Filter peers by scientific publications, field match, and research area.</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Features Link */}
            <button 
              onClick={() => onNavigate ? onNavigate("/features") : window.location.hash = "#use-cases"}
              className={`transition-colors duration-200 hover:text-indigo-400 font-medium cursor-pointer ${
                isDarkMode ? "text-slate-300" : "text-slate-600"
              }`}
            >
              Features
            </button>

            {/* Solutions Dropdown Trigger */}
            <div 
              className="relative py-1 group"
              onMouseEnter={() => setActiveDropdown("solutions")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button 
                className={`flex items-center gap-1 cursor-pointer transition-colors duration-200 group-hover:text-indigo-400 ${
                  isDarkMode ? "text-slate-300" : "text-slate-600"
                }`}
              >
                <span>Solutions</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
              </button>
              
              <AnimatePresence>
                {activeDropdown === "solutions" && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute top-full left-1/2 -translate-x-1/2 mt-3 w-80 p-5 rounded-2xl shadow-2xl backdrop-blur-2xl border ${
                      isDarkMode 
                        ? "bg-[#090b11]/95 border-white/10 text-slate-300" 
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors">
                        <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-xs text-white">For Research Labs</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">Coordinate joint funding proposals and peer review schedules.</p>
                        </div>
                      </div>
                      <div className="flex gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors">
                        <Cpu className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-bold text-xs text-white">Cross-University Clusters</h4>
                          <p className="text-[10px] text-slate-400 leading-normal">Enable seamless co-authorship across worldwide institutions.</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pricing with Green Free Badge */}
            <div className="relative py-1 flex items-center gap-1.5 cursor-pointer group">
              <span className={`transition-colors duration-200 group-hover:text-indigo-400 ${
                isDarkMode ? "text-slate-300" : "text-slate-600"
              }`}>
                Pricing
              </span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/35 animate-pulse">
                Free
              </span>
            </div>

            {/* Templates Link */}
            <a 
              href="#templates" 
              className={`transition-colors duration-200 hover:text-indigo-400 ${
                isDarkMode ? "text-slate-300" : "text-slate-600"
              }`}
            >
              Templates
            </a>

            {/* Resources / Docs Trigger */}
            <div 
              className="relative py-1 group"
              onMouseEnter={() => setActiveDropdown("resources")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button 
                className={`flex items-center gap-1 cursor-pointer transition-colors duration-200 group-hover:text-indigo-400 ${
                  isDarkMode ? "text-slate-300" : "text-slate-600"
                }`}
              >
                <span>Resources</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform duration-300" />
              </button>
              
              <AnimatePresence>
                {activeDropdown === "resources" && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute top-full left-0 mt-3 w-72 p-4 rounded-2xl shadow-2xl backdrop-blur-2xl border ${
                      isDarkMode 
                        ? "bg-[#090b11]/95 border-white/10 text-slate-300" 
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="space-y-1 text-xs">
                      <a href="#documentation" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 hover:text-indigo-400 transition-colors">
                        <FileText className="w-4 h-4 text-indigo-400" />
                        <span>Documentation</span>
                      </a>
                      <a href="#blog" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 hover:text-purple-400 transition-colors">
                        <Layers className="w-4 h-4 text-purple-400" />
                        <span>Blog</span>
                      </a>
                      <a href="#changelog" className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 hover:text-pink-400 transition-colors">
                        <Zap className="w-4 h-4 text-pink-400" />
                        <span>Changelog</span>
                      </a>
                      <button 
                        onClick={() => onNavigate ? onNavigate("/about") : window.location.hash = "#about"}
                        className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 hover:text-amber-400 transition-colors text-left font-medium cursor-pointer"
                      >
                        <Info className="w-4 h-4 text-amber-400" />
                        <span>About</span>
                      </button>
                      <button 
                        onClick={() => onNavigate ? onNavigate("/contact") : window.location.hash = "#contact"}
                        className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 hover:text-emerald-400 transition-colors text-left font-medium cursor-pointer"
                      >
                        <Mail className="w-4 h-4 text-emerald-400" />
                        <span>Contact</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </nav>

          {/* Right Side: Search, Theme, and Glowing Actions */}
          <div className="flex items-center gap-3">
            
            {/* Interactive Search Button */}
            <button 
              id="search-btn"
              onClick={() => setSearchOpen(true)}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                isDarkMode ? "hover:bg-white/5 text-slate-400 hover:text-white" : "hover:bg-black/5 text-slate-600 hover:text-slate-900"
              }`}
              title="Search Portal"
            >
              <Search className="w-4.5 h-4.5" />
            </button>

            {/* Dark / Light Toggle */}
            <button 
              id="theme-toggle"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                isDarkMode ? "hover:bg-white/5 text-amber-400" : "hover:bg-black/5 text-indigo-600"
              }`}
              title="Toggle Contrast Mode"
            >
              {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* Outline Sign In */}
            <button 
              id="signin-btn"
              onClick={onLoginClick}
              className={`inline-flex text-xs font-semibold px-4.5 py-2.5 rounded-xl transition-all cursor-pointer border ${
                isDarkMode 
                  ? "border-white/10 hover:border-white/30 text-white hover:bg-white/5" 
                  : "border-slate-300 hover:border-slate-500 text-slate-800 hover:bg-black/5"
              }`}
            >
              Sign In
            </button>

            {/* Gradient Blue-Gold with Glow "Get Started" */}
            <button 
              id="getstarted-btn"
              onClick={onRegisterClick}
              className="bg-gradient-to-r from-blue-700 via-blue-600 to-amber-500 hover:from-blue-600 hover:to-amber-400 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-[0_4px_20px_rgba(29,78,216,0.35)] hover:shadow-[0_4px_25px_rgba(212,175,55,0.4)] transition-all transform hover:scale-102 flex items-center gap-1.5 cursor-pointer border border-amber-400/20"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* Mobile Hamburger menu */}
            <button 
              id="hamburger-btn"
              onClick={() => setMobileMenuOpen(true)}
              className={`lg:hidden p-2 rounded-xl transition-all cursor-pointer ${
                isDarkMode ? "hover:bg-white/5 text-slate-400 hover:text-white" : "hover:bg-black/5 text-slate-600"
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>

          </div>

        </div>
      </header>

      {/* ================= MOBILE NAVIGATION MENU SLIDE-OUT ================= */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div 
            id="mobile-drawer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", bounce: 0.1, duration: 0.45 }}
            className={`fixed inset-y-0 right-0 w-full max-w-sm z-50 p-6 flex flex-col justify-between border-l shadow-2xl backdrop-blur-2xl ${
              isDarkMode ? "bg-[#08090f]/95 border-white/5 text-slate-200" : "bg-white/95 border-slate-200 text-slate-800"
            }`}
          >
            <div>
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-6 border-b border-white/5 mb-8">
                <div className="flex items-center gap-2">
                  <AcmaHubLogo variant="compact" size="sm" />
                </div>
                <button 
                  id="close-drawer-btn"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`p-2 rounded-xl transition-all ${isDarkMode ? "hover:bg-white/5 text-slate-400" : "hover:bg-black/5 text-slate-600"}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Links */}
              <nav className="flex flex-col gap-4 text-sm font-semibold text-left">
                <a href="#saas-portal" onClick={() => setMobileMenuOpen(false)} className="py-2 hover:text-indigo-400 transition-colors">Home</a>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/about"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">About</button>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/features"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">Features</button>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/faq"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">FAQ</button>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/contact"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">Contact</button>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/privacy"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">Privacy Shield</button>
                <button onClick={() => { setMobileMenuOpen(false); onNavigate?.("/terms"); }} className="text-left py-2 hover:text-indigo-400 transition-colors cursor-pointer">Security Terms</button>
              </nav>
            </div>

            {/* Drawer Footer actions */}
            <div className="flex flex-col gap-3 pt-6 border-t border-white/5">
              <button 
                onClick={() => { setMobileMenuOpen(false); onLoginClick(); }}
                className={`w-full py-3 rounded-xl font-semibold text-xs border text-center ${
                  isDarkMode ? "border-white/10 hover:bg-white/5" : "border-slate-300 hover:bg-black/5"
                }`}
              >
                Sign In
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); onRegisterClick(); }}
                className="w-full py-3 rounded-xl font-semibold text-xs text-white bg-gradient-to-r from-blue-700 via-blue-600 to-amber-500 text-center border border-amber-400/20 shadow-lg"
              >
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= COMMAND PALETTE SEARCH MODAL ================= */}
      <AnimatePresence>
        {searchOpen && (
          <div id="search-modal-overlay" className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.2 }}
              className={`w-full max-w-lg border rounded-2xl shadow-2xl relative z-10 overflow-hidden ${
                isDarkMode ? "bg-[#0b0d14] border-white/10 text-white" : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              <div className="p-4 flex items-center gap-3 border-b border-white/5">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input 
                  type="text" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type a command or search topic..."
                  className="w-full bg-transparent border-none outline-none text-sm placeholder-slate-500 font-sans"
                  autoFocus
                />
                <button 
                  onClick={() => setSearchOpen(false)}
                  className="text-[10px] font-mono px-2 py-1 rounded bg-white/5 border border-white/5 text-slate-400"
                >
                  ESC
                </button>
              </div>

              {/* Mock search index listings */}
              <div className="p-3 max-h-64 overflow-y-auto space-y-1 text-xs">
                <div 
                  onClick={() => { setSearchOpen(false); onRegisterClick(); }}
                  className="p-2 rounded-lg hover:bg-white/5 flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span className="font-medium text-slate-200 group-hover:text-white">Academic Connection Portal</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">Go to Register</span>
                </div>

                <div 
                  onClick={() => { setSearchOpen(false); onLoginClick(); }}
                  className="p-2 rounded-lg hover:bg-white/5 flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-purple-400" />
                    <span className="font-medium text-slate-200 group-hover:text-white">Log in securely</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">Go to Login</span>
                </div>

                <div className="p-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider font-bold pt-4">
                  Suggested Search Matches
                </div>

                {["Stanford AI Lab", "Distributed Systems Group", "Quantum Computing Initiative", "Secure Chat Credentials", "Peer Matching Rules"].map((item, idx) => (
                  <div 
                    key={idx}
                    className="p-2.5 rounded-lg hover:bg-white/5 flex items-center gap-3 cursor-pointer text-slate-400 hover:text-white"
                  >
                    <Compass className="w-4 h-4 text-slate-500" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= MAIN HERO PRESENTATION ================= */}
      <main className="flex-1 flex flex-col items-center pt-28 md:pt-40 px-6 relative z-10 max-w-7xl mx-auto w-full">
        
        {/* Dynamic Interactive Banner Spark */}
        <motion.div 
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 bg-[#0e0a05]/80 border border-amber-500/30 rounded-full px-4 py-1.5 text-[11px] font-mono text-amber-300 tracking-wide shadow-2xl backdrop-blur-md mb-8 hover:border-amber-500/50 transition-all duration-300 hover:scale-102 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
          <span>✨ Vercel-Grade Release: Person-to-Person Direct Chat is now Online</span>
        </motion.div>

        {/* Dynamic Headings */}
        <div className="text-center space-y-6 max-w-4xl px-4">
          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className={`text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight font-sans text-center leading-tight ${
              isDarkMode ? "text-white" : "text-slate-900"
            }`}
          >
            Smarter Academic Networking with{" "}
            <span className="bg-gradient-to-r from-blue-400 via-amber-300 to-amber-500 bg-clip-text text-transparent block mt-2 font-cinzel tracking-wide font-extrabold">
              ACMA HUB
            </span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className={`text-sm sm:text-lg md:text-xl font-medium leading-relaxed max-w-2xl mx-auto font-sans text-center ${
              isDarkMode ? "text-slate-400" : "text-slate-650"
            }`}
          >
            Coordinate peer feedback, schedule joint studies, and unlock encrypted 1-on-1 chats with real scholastic counterparts instantly.
          </motion.p>
        </div>

        {/* Action Callouts */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-4 pt-10 pb-16 font-mono"
        >
          <button 
            id="cta-getstarted-main"
            onClick={onRegisterClick}
            className="bg-gradient-to-r from-blue-700 via-blue-600 to-amber-500 hover:from-blue-600 hover:to-amber-400 text-white font-bold text-xs py-4 px-8 rounded-full tracking-wider shadow-2xl shadow-blue-500/25 hover:shadow-amber-500/35 border border-amber-400/30 transition-all hover:scale-[1.03] flex items-center gap-2 cursor-pointer"
          >
            GET STARTED SECURELY
            <ArrowRight className="w-4 h-4" />
          </button>
          
          <button 
            id="cta-explore-main"
            onClick={() => {
              const element = document.getElementById("interactive-mockup-section");
              element?.scrollIntoView({ behavior: "smooth" });
            }}
            className={`font-bold text-xs py-4 px-7 rounded-full tracking-wider border transition-all cursor-pointer ${
              isDarkMode 
                ? "bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/5" 
                : "bg-black/5 hover:bg-black/10 text-slate-700 hover:text-slate-900 border-slate-200"
            }`}
          >
            EXPLORE THE WORKSPACE
          </button>
        </motion.div>

        {/* ================= DYNAMIC PRODUCT SHOWCASE MOCKUP ================= */}
        <section 
          id="interactive-mockup-section" 
          className={`w-full max-w-5xl border rounded-2xl md:rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.6)] backdrop-blur-2xl relative overflow-hidden flex flex-col h-[520px] p-0 mb-20 animate-fadeIn transition-colors ${
            isDarkMode ? "bg-[#090b11]/90 border-white/10" : "bg-white border-slate-200"
          }`}
        >
          {/* Glass Top Bar operations */}
          <div className="w-full border-b border-white/5 px-5 py-3.5 flex items-center justify-between bg-black/20 shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-rose-500/60 rounded-full" />
              <span className="w-3 h-3 bg-amber-500/60 rounded-full" />
              <span className="w-3 h-3 bg-emerald-500/60 rounded-full" />
            </div>

            {/* Address Bar */}
            <div className="hidden sm:flex items-center gap-2 bg-black/40 border border-white/5 text-[10px] font-mono text-slate-500 px-10 py-1.5 rounded-full select-none">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              <span>https://academiamatch.hub/secure/dashboard</span>
            </div>

            {/* Live Indicator */}
            <div className="flex items-center gap-2 text-[10px] font-mono text-amber-400 bg-amber-500/5 px-3 py-1 rounded-full border border-amber-500/20">
              <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />
              <span>ACMA SECURE PORTAL</span>
            </div>
          </div>

          {/* Interactive Workspace Mockup Grid */}
          <div className="flex-1 grid grid-cols-12 overflow-hidden">
            
            {/* Left Workspace Side: Switch tab controls */}
            <div className="col-span-12 md:col-span-3 border-r border-white/5 bg-black/20 p-4 space-y-4 flex flex-col">
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-bold">Interactive Sandbox</span>
              
              <div className="space-y-1 text-xs font-mono">
                <button 
                  onClick={() => setActiveTab("chat")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all text-left ${
                    activeTab === "chat" 
                      ? "bg-amber-500/10 border border-amber-500/20 text-white" 
                      : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-amber-400" />
                  <span>1-on-1 Chat Demo</span>
                </button>

                <button 
                  onClick={() => setActiveTab("security")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all text-left ${
                    activeTab === "security" 
                      ? "bg-blue-600/10 border border-blue-500/20 text-white" 
                      : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Shield className="w-4 h-4 text-blue-400" />
                  <span>Credential Vault</span>
                </button>

                <button 
                  onClick={() => setActiveTab("analytics")}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all text-left ${
                    activeTab === "analytics" 
                      ? "bg-orange-500/10 border border-orange-500/20 text-white" 
                      : "hover:bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Activity className="w-4 h-4 text-orange-400" />
                  <span>Matching Engine</span>
                </button>
              </div>

              <div className="pt-4 border-t border-white/5 space-y-2 text-[10px] font-mono text-slate-400">
                <span className="text-slate-500 uppercase tracking-wider font-bold">Verified Domains</span>
                <p className="leading-snug">Stanford, MIT, Caltech, Cambridge, Oxford, ETH Zurich and accredited universities worldwide.</p>
              </div>
            </div>

            {/* Central Workspace Canvas */}
            <div className="col-span-12 md:col-span-9 bg-black/10 p-6 flex flex-col justify-between relative overflow-hidden">
              <AnimatePresence mode="wait">
                
                {/* 1. Interactive Chat Simulation */}
                {activeTab === "chat" && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col justify-between h-full space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="text-white font-bold">Dr. Evelyn Ross</span>
                        <span className="text-[10px] text-slate-500">Stanford AI Lab Lead</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Live Simulation</span>
                    </div>

                    <div className="flex-1 space-y-3 font-sans text-xs max-h-56 overflow-y-auto pr-1">
                      {chatMessages.map((msg) => (
                        <div 
                          key={msg.id}
                          className={`flex items-start gap-2.5 ${msg.sender === "You" ? "justify-end" : ""}`}
                        >
                          {msg.sender !== "You" && (
                            <div className="w-7 h-7 rounded-full bg-purple-500/25 flex items-center justify-center shrink-0">
                              <User className="w-3.5 h-3.5 text-purple-400" />
                            </div>
                          )}
                          <div className={`p-2.5 rounded-2xl max-w-[80%] space-y-1 ${
                            msg.sender === "You" 
                              ? "bg-indigo-600 text-white" 
                              : "bg-white/5 border border-white/5 text-slate-200"
                          }`}>
                            <p className="leading-relaxed font-sans">{msg.text}</p>
                            <span className={`text-[8px] block text-right ${msg.sender === "You" ? "text-indigo-200" : "text-slate-500"}`}>
                              {msg.time}
                            </span>
                          </div>
                          {msg.sender === "You" && (
                            <div className="w-7 h-7 rounded-full bg-indigo-500/25 flex items-center justify-center shrink-0">
                              <User className="w-3.5 h-3.5 text-indigo-400" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendMessage} className="flex gap-2 shrink-0 pt-2 border-t border-white/5">
                      <input 
                        type="text" 
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        placeholder="Type a message to Dr. Ross... (Click Send)"
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500/50"
                      />
                      <button 
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500 px-4 rounded-xl flex items-center justify-center text-white transition-all cursor-pointer font-bold text-xs"
                      >
                        Send message
                      </button>
                    </form>
                  </motion.div>
                )}

                {/* 2. Interactive Security vault */}
                {activeTab === "security" && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col justify-between h-full space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="text-xs font-mono text-white font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-purple-400" />
                        SALTED & HASHED PHONETIC IDENTIFIERS
                      </span>
                      <span className="text-[10px] font-mono text-purple-400 font-bold">SHA-256</span>
                    </div>

                    <div className="flex-1 flex flex-col justify-center items-center text-center max-w-md mx-auto space-y-4">
                      <div className="p-4 rounded-full bg-purple-500/10 border border-purple-500/30">
                        <Cpu className="w-8 h-8 text-purple-400 animate-pulse" />
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-sm font-bold text-white">Advanced Cryptographic Isolation</h4>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          Your true academic phone number is never disclosed to anyone. It is salt-hashed using a secure internal algorithm that confirms active regional identity across countries without exposing database files.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 p-3 rounded-xl text-[10px] font-mono text-slate-500 text-center">
                      Verified Identity Standard conforming to ACMA Security Level 4 Protocols.
                    </div>
                  </motion.div>
                )}

                {/* 3. Interactive Matching Engine */}
                {activeTab === "analytics" && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 flex flex-col justify-between h-full space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="text-xs font-mono text-white font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-pink-400" />
                        REAL-TIME MATCH COEFFICIENT
                      </span>
                      <span className="text-[10px] font-mono text-pink-400 font-bold">ALIGNED FIELDS</span>
                    </div>

                    <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                      <div className="bg-white/5 border border-white/5 rounded-2xl p-4 text-center space-y-1.5">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Research Match</span>
                        <div className="text-3xl font-extrabold text-indigo-400">98%</div>
                        <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div className="bg-indigo-400 h-full w-[98%]" />
                        </div>
                      </div>

                      <div className="bg-white/5 border border-white/5 rounded-2xl p-4 text-center space-y-1.5">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Proximity Match</span>
                        <div className="text-3xl font-extrabold text-purple-400">85%</div>
                        <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div className="bg-purple-400 h-full w-[85%]" />
                        </div>
                      </div>

                      <div className="bg-white/5 border border-white/5 rounded-2xl p-4 text-center space-y-1.5">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">Interdisciplinary Match</span>
                        <div className="text-3xl font-extrabold text-pink-400">92%</div>
                        <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden border border-white/5">
                          <div className="bg-pink-400 h-full w-[92%]" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 p-3 rounded-xl text-[10px] font-mono text-slate-500 text-center">
                      Directly matched over 5,000 distinct research projects for academic collaboration.
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

          </div>

        </section>

        {/* ================= USE CASES & FEATURE DESCRIPTION SECTION ================= */}
        <section id="use-cases" className="w-full max-w-5xl mt-8 mb-20 space-y-16 animate-fadeIn">
          
          {/* Main Statement Card - Glassmorphic design */}
          <div className={`border rounded-2xl md:rounded-3xl p-8 md:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-2xl relative overflow-hidden transition-colors ${
            isDarkMode ? "bg-[#090b11]/85 border-white/10" : "bg-white border-slate-200"
          }`}>
            <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-indigo-500/5 blur-[100px] rounded-full pointer-events-none" />
            <div className="space-y-6 max-w-3xl">
              <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 rounded-full px-3 py-1 font-bold tracking-wider uppercase">
                Purpose & Mission
              </span>
              <h2 className={`text-2xl md:text-4xl font-bold tracking-tight font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                Accelerating human knowledge through genuine, direct peer-to-peer discourse.
              </h2>
              <p className={`text-sm md:text-base leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-650"}`}>
                AcademiaMatch Hub was designed to eliminate the barriers in scholastic networking. Our website serves as a highly private, secure directory and messaging network that empowers researchers, graduate students, and professors to find relevant academic counterparts, verify credentials via multi-country phone authentication, and coordinate interdisciplinary studies instantly.
              </p>
            </div>
          </div>

          {/* Core Feature Pillars - Explicit focus on Person-to-Person Chat */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pillar 1: Person-to-Person Direct Chat */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-4 transition-all duration-300 hover:translate-y-[-4px] ${
              isDarkMode ? "bg-[#080a10]/60 border-white/5 hover:border-indigo-500/30" : "bg-white border-slate-200 hover:border-indigo-400 shadow-md"
            }`}>
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className={`text-lg font-bold font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>Person-to-Person Chat</h3>
              <p className={`text-xs md:text-sm leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-650"}`}>
                Skip the delay of academic emails. Connect with your matches in a secure, instant, real-time chat interface. Exchange ideas, project details, and feedback with direct, verified 1-on-1 messaging.
              </p>
              <div className="pt-2 flex items-center gap-2 text-[10px] font-mono text-indigo-400">
                <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
                <span>NO BOTS, NO FAKES</span>
              </div>
            </div>

            {/* Pillar 2: Vetted Phone Verification */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-4 transition-all duration-300 hover:translate-y-[-4px] ${
              isDarkMode ? "bg-[#080a10]/60 border-white/5 hover:border-purple-500/30" : "bg-white border-slate-200 hover:border-purple-400 shadow-md"
            }`}>
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className={`text-lg font-bold font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>Academic Integrity Shield</h3>
              <p className={`text-xs md:text-sm leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-650"}`}>
                All members are vetted using custom secure multi-country phone number OTP verification. We ensure that every profile you chat with represents a legitimate, certified academic investigator.
              </p>
              <div className="pt-2 flex items-center gap-2 text-[10px] font-mono text-purple-400">
                <Check className="w-3.5 h-3.5" />
                <span>GLOBAL DIAL CODES SUPPORTED</span>
              </div>
            </div>

            {/* Pillar 3: Research Matchmaking */}
            <div className={`border rounded-2xl p-6 md:p-8 space-y-4 transition-all duration-300 hover:translate-y-[-4px] ${
              isDarkMode ? "bg-[#080a10]/60 border-white/5 hover:border-pink-500/30" : "bg-white border-slate-200 hover:border-pink-400 shadow-md"
            }`}>
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className={`text-lg font-bold font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>Scholastic Co-authorship</h3>
              <p className={`text-xs md:text-sm leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-650"}`}>
                Find co-authors, thesis advisors, or peer reviewers by filtering research areas, institution locations, and alignment metrics. Easily build teams for grant submissions and collaborative papers.
              </p>
              <div className="pt-2 flex items-center gap-2 text-[10px] font-mono text-pink-400">
                <span className="w-1.5 h-1.5 bg-pink-400 rounded-full animate-pulse" />
                <span>MATCHING METRICS CALCULATED</span>
              </div>
            </div>

          </div>

          {/* Interactive Steps Section: How to use the Platform */}
          <div className="space-y-8">
            <div className="text-center space-y-2">
              <h3 className={`text-xl md:text-2xl font-bold tracking-tight font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                How AcademiaMatch Hub Works
              </h3>
              <p className="text-slate-400 text-xs md:text-sm max-w-xl mx-auto">Get connected in three secure, straightforward steps.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center font-mono text-xs">
              <div className={`border p-6 rounded-xl space-y-3 ${isDarkMode ? "bg-[#0c0d12]/40 border-white/5" : "bg-white border-slate-200 shadow-sm"}`}>
                <span className="text-indigo-400 font-bold text-base block font-mono">01</span>
                <span className={`font-bold block uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-800"}`}>Create Your Profile</span>
                <p className="text-slate-500 leading-normal">Enter your institution, select your active fields of study, and define your research focus.</p>
              </div>

              <div className={`border p-6 rounded-xl space-y-3 ${isDarkMode ? "bg-[#0c0d12]/40 border-white/5" : "bg-white border-slate-200 shadow-sm"}`}>
                <span className="text-purple-400 font-bold text-base block font-mono">02</span>
                <span className={`font-bold block uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-800"}`}>Verify Identity</span>
                <p className="text-slate-500 leading-normal">Authorize via email and complete the secure multi-country phone number validation.</p>
              </div>

              <div className={`border p-6 rounded-xl space-y-3 ${isDarkMode ? "bg-[#0c0d12]/40 border-white/5" : "bg-white border-slate-200 shadow-sm"}`}>
                <span className="text-pink-400 font-bold text-base block font-mono">03</span>
                <span className={`font-bold block uppercase tracking-wider ${isDarkMode ? "text-white" : "text-slate-800"}`}>Start 1-on-1 Chat</span>
                <p className="text-slate-500 leading-normal">Browse compatible scholar cards, instantly open secure chat channels, and start exchanging files or data.</p>
              </div>
            </div>
          </div>

          {/* WhatsApp Updates community banner */}
          <div className={`mt-16 border rounded-2xl md:rounded-3xl p-8 text-center space-y-4 relative overflow-hidden transition-all duration-300 ${
            isDarkMode 
              ? "bg-emerald-950/10 border-emerald-500/20 hover:border-emerald-500/35" 
              : "bg-emerald-50/50 border-emerald-200 hover:border-emerald-300 shadow-md"
          }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 blur-[40px] rounded-full pointer-events-none" />
            <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
              <MessageCircle className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className={`text-lg font-bold font-sans ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                JOIN THE OFFICIAL WHATSAPP COMMUNITY
              </h3>
              <p className={`text-xs md:text-sm max-w-2xl mx-auto leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-650"}`}>
                Want to stay updated with the latest releases, system nodes status, and upcoming feature polls of ACMA Hub? Join our verified WhatsApp updates channel directly and connect with the community of modern scholars.
              </p>
            </div>
            <div className="pt-2">
              <a 
                href="https://whatsapp.com/channel/0029Vb8dT2Y9MF8wadc71n1M"
                target="_blank"
                rel="noreferrer noopener"
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-[1.02] inline-flex items-center"
              >
                <MessageCircle className="w-4 h-4 fill-white shrink-0 mr-1.5" />
                <span>JOIN WHATSAPP CHANNEL</span>
              </a>
            </div>
          </div>

        </section>

      </main>

      {/* Styled Footer matching prompt guidance */}
      <footer className={`w-full border-t py-12 text-center text-[11px] font-mono relative z-10 ${
        isDarkMode ? "bg-[#040507] border-white/5 text-slate-500" : "bg-slate-100 border-slate-200 text-slate-600"
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2 text-left">
            <div className="flex items-center gap-2">
              <AcmaHubLogo variant="icon" size="sm" />
              <span>&copy; 2026 AcademiaMatch Hub. Salted & Hashed Cryptographic Credentials.</span>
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
            <button onClick={() => onNavigate?.("/about")} className="hover:text-slate-300 transition-colors cursor-pointer">About</button>
            <span>&bull;</span>
            <button onClick={() => onNavigate?.("/features")} className="hover:text-slate-300 transition-colors cursor-pointer">Features</button>
            <span>&bull;</span>
            <button onClick={() => onNavigate?.("/faq")} className="hover:text-slate-300 transition-colors cursor-pointer">FAQ</button>
            <span>&bull;</span>
            <button onClick={() => onNavigate?.("/contact")} className="hover:text-slate-300 transition-colors cursor-pointer">Contact</button>
            <span>&bull;</span>
            <button onClick={() => onNavigate?.("/terms")} className="hover:text-slate-300 transition-colors cursor-pointer">Security Protocol</button>
            <span>&bull;</span>
            <button onClick={() => onNavigate?.("/privacy")} className="hover:text-slate-300 transition-colors cursor-pointer">Privacy Shield</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
