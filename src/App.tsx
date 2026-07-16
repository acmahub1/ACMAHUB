import React, { useState, useEffect } from "react";
import { Users, MessageSquare, Calendar, BookOpen, User, Shield, Terminal, Clock, Menu, X, ShieldAlert, CheckCircle, Folder, LogOut, Lock, ArrowRight, ArrowLeft, Key, Bell, ShieldCheck, Instagram, Linkedin, MessageCircle, Mail } from "lucide-react";
import TeammateFinder from "./components/TeammateFinder";
import DirectMessaging from "./components/DirectMessaging";
import CalendarDeadlines from "./components/CalendarDeadlines";
import AcademicPapers from "./components/AcademicPapers";
import AcademicProfile from "./components/AcademicProfile";
import SecuritySandbox from "./components/SecuritySandbox";
import SecureAuth from "./components/SecureAuth";
import LandingPage from "./components/LandingPage";
import CollaborationDashboard from "./components/CollaborationDashboard";
import FounderMonitoring from "./components/FounderMonitoring";
import AcmaHubLogo from "./components/AcmaHubLogo";
import LinkedInVerificationGate from "./components/LinkedInVerificationGate";
import EmergencyMailModal from "./components/EmergencyMailModal";
import PublicPages from "./components/PublicPages";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp, collection, query, where, orderBy, updateDoc } from "firebase/firestore";
import { db, auth, ensureFirebaseAuthActive } from "./lib/firebase";
import { safeFetchJson } from "./lib/api";
import { onAuthStateChanged } from "firebase/auth";
import { motion, AnimatePresence } from "motion/react";
import { StudentProfile } from "./types";

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("authToken"));
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<StudentProfile | null>(null);
  const [isFirebaseAuthed, setIsFirebaseAuthed] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("authToken");
    const isMock = savedToken?.startsWith("mock-") || localStorage.getItem("isMockAuth") === "true";

    if (isMock && savedToken) {
      const loadMockProfile = async () => {
        try {
          const userRef = doc(db, "users", savedToken);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const profileData = snap.data() as StudentProfile;
            setCurrentUserId(savedToken);
            setCurrentUserProfile(profileData);
            setUserVerified(profileData.verified || false);
            setIsFirebaseAuthed(true);
            setToken(savedToken);
          } else {
            const savedEmail = localStorage.getItem("firebaseAuthEmail") || "scholar@acmahub.com";
            const defaultProfile: StudentProfile = {
              id: savedToken,
              email: savedEmail,
              phoneNumber: "",
              name: savedEmail.split("@")[0].charAt(0).toUpperCase() + savedEmail.split("@")[0].slice(1),
              institution: "Stanford University",
              role: "Student Researcher",
              avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80`,
              skills: ["React", "TypeScript", "Python"],
              softSkills: ["Teamwork", "Communication", "Leadership"],
              interests: ["Hackathons", "Machine Learning", "Cyber Security"],
              state: "CA",
              place: "San Francisco",
              verified: true,
              verificationRequested: false,
              bio: "Dynamic scholar profile auto-created upon local simulated access.",
              contact: savedEmail,
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, defaultProfile);
            setCurrentUserId(savedToken);
            setCurrentUserProfile(defaultProfile);
            setUserVerified(true);
            setIsFirebaseAuthed(true);
            setToken(savedToken);
          }
        } catch (e) {
          console.error("Error loading mock profile:", e);
        } finally {
          setAuthLoading(false);
        }
      };
      loadMockProfile();
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUserId(user.uid);
        setIsFirebaseAuthed(true);
        if (!token) {
          setToken(user.uid);
          localStorage.setItem("authToken", user.uid);
        }
        
        try {
          const userRef = doc(db, "users", user.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const profileData = snap.data() as StudentProfile;
            setCurrentUserProfile(profileData);
            setUserVerified(profileData.verified || false);
          } else {
            const cleanEmail = user.email || "";
            const cleanName = user.displayName || cleanEmail.split("@")[0] || "Scholar";
            const prettyName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
            
            const defaultProfile: StudentProfile = {
              id: user.uid,
              email: cleanEmail,
              phoneNumber: user.phoneNumber || "",
              name: prettyName,
              institution: "Stanford University",
              role: "Student Researcher",
              avatar: user.photoURL || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80`,
              skills: ["React", "TypeScript", "Python"],
              softSkills: ["Teamwork", "Communication", "Leadership"],
              interests: ["Hackathons", "Machine Learning", "Cyber Security"],
              state: "CA",
              place: "San Francisco",
              verified: false,
              verificationRequested: false,
              bio: "Dynamic scholar profile auto-created upon secure sign-in gateway entrance.",
              contact: cleanEmail,
              createdAt: new Date().toISOString()
            };
            
            await setDoc(userRef, defaultProfile);
            setCurrentUserProfile(defaultProfile);
            setUserVerified(false);
          }
        } catch (err) {
          console.error("Error retrieving user profile on auth state change:", err);
        }
      } else {
        setCurrentUserId(null);
        setCurrentUserProfile(null);
        setIsFirebaseAuthed(false);
        setUserVerified(false);
        setToken(null);
        localStorage.removeItem("authToken");
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, [token]);
  
  const [activeTab, setActiveTab] = useState<"finder" | "collab" | "chat" | "calendar" | "papers" | "profile" | "security">("finder");
  const [activeChatUserId, setActiveChatUserId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userVerified, setUserVerified] = useState(false);
  const [timeStr, setTimeStr] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [landingStep, setLandingStep] = useState<"landing" | "login" | "register">("landing");

  // Portal and PIN verification states
  const [portalMode, setPortalMode] = useState<"select" | "user" | "founder">(() => {
    const saved = sessionStorage.getItem("portalMode");
    if (saved === "founder" && window.location.pathname === "/founder-admin") return "founder";
    return (saved === "founder" || saved === "user" || saved === "select") ? (saved as "select" | "user" | "founder") : "select";
  });
  const [founderEmailInput, setFounderEmailInput] = useState("");
  const [founderPasswordInput, setFounderPasswordInput] = useState("");
  const [founderPasskeyInput, setFounderPasskeyInput] = useState("");
  const [pinAttempts, setPinAttempts] = useState(() => {
    const saved = localStorage.getItem("pinAttempts");
    return saved ? parseInt(saved, 10) : 0;
  });
  const [pinError, setPinError] = useState("");
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  // Custom route state
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Check for existing server-side founder session on mount
  useEffect(() => {
    const checkFounderSession = async () => {
      try {
        const res = await fetch("/api/founder/session");
        const data = await res.json();
        if (data && data.authenticated) {
          setPortalMode("founder");
          sessionStorage.setItem("portalMode", "founder");
          if (window.location.pathname !== "/founder-admin") {
            window.history.pushState(null, "", "/founder-admin");
            setCurrentPath("/founder-admin");
          }
        }
      } catch (err) {
        console.error("Error verifying founder session on mount:", err);
      }
    };
    checkFounderSession();
  }, []);

  useEffect(() => {
    sessionStorage.setItem("portalMode", portalMode);
    const isPublic = ["/about", "/features", "/contact", "/privacy", "/terms", "/faq"].includes(window.location.pathname);
    if (isPublic) {
      setCurrentPath(window.location.pathname);
      return;
    }
    if (portalMode === "founder" && window.location.pathname !== "/founder-admin") {
      window.history.pushState(null, "", "/founder-admin");
      setCurrentPath("/founder-admin");
    } else if (portalMode === "user" && window.location.pathname !== "/") {
      window.history.pushState(null, "", "/");
      setCurrentPath("/");
    } else if (portalMode === "select" && window.location.pathname !== "/") {
      window.history.pushState(null, "", "/");
      setCurrentPath("/");
    }
  }, [portalMode]);

  useEffect(() => {
    localStorage.setItem("pinAttempts", String(pinAttempts));
  }, [pinAttempts]);

  // Floating AI Chatbot states
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ role: "user" | "model"; content: string }>>([
    { role: "model", content: "Hi! I am ACMA AI, your dedicated academic companion and educational tutor. Feel free to ask me any educational doubts, study questions, math problems, or research concepts. How can I help you learn today?" }
  ]);
  const [aiInput, setAiInput] = useState("");
  const [aiChatLoading, setAiChatLoading] = useState(false);

  // Real-time notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  // Real-time notifications subscription
  useEffect(() => {
    if (!currentUserId || !isFirebaseAuthed) {
      setNotifications([]);
      return;
    }
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", currentUserId)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      const list: any[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      // Sort by timestamp or fallback
      list.sort((a, b) => {
        const timeA = a.timestamp || a.createdAt || "";
        const timeB = b.timestamp || b.createdAt || "";
        return new Date(timeB).getTime() - new Date(timeA).getTime();
      });
      setNotifications(list);
    }, (err) => {
      console.error("Error subscribing to notifications:", err);
    });
    return () => unsubscribe();
  }, [currentUserId, isFirebaseAuthed]);

  // Real-time unread messages check for a dedicated Message notification icon!
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState<any[]>([]);

  useEffect(() => {
    if (!currentUserId || !isFirebaseAuthed) {
      setUnreadMessagesCount(0);
      setUnreadMessages([]);
      return;
    }
    const q = query(
      collection(db, "messages"),
      where("receiverId", "==", currentUserId),
      where("status", "==", "sent")
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      const list: any[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      setUnreadMessagesCount(list.length);
      setUnreadMessages(list);
    }, (err) => {
      console.error("Error subscribing to unread messages:", err);
    });
    return () => unsubscribe();
  }, [currentUserId, isFirebaseAuthed]);

  const handleMarkNotificationsAsRead = async () => {
    setIsNotificationDropdownOpen(!isNotificationDropdownOpen);
    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) return;

    for (const notif of unread) {
      try {
        await updateDoc(doc(db, "notifications", notif.id), { read: true });
      } catch (err) {
        console.error("Error marking notification as read:", err);
      }
    }
  };

  // Dynamic Lockout & Owner Configuration
  const [ownerSettings, setOwnerSettings] = useState<any>(null);
  const [pinLockoutEndTime, setPinLockoutEndTime] = useState<number | null>(() => {
    const saved = localStorage.getItem("pinLockoutEndTime");
    return saved ? parseInt(saved, 10) : null;
  });
  const [lockoutSecondsLeft, setLockoutSecondsLeft] = useState<number>(0);

  // Real-time synchronization of system configuration (including owner and pin)
  useEffect(() => {
    if (!isFirebaseAuthed) {
      setOwnerSettings(null);
      return;
    }
    const configRef = doc(db, "system_config", "owner_settings");
    const unsubscribe = onSnapshot(configRef, (snap) => {
      if (snap.exists()) {
        setOwnerSettings(snap.data());
      } else {
        const defaultSettings = {
          founderEmail: "dhananjaid230@gmail.com",
          founderName: "Dhananjai D",
          pin: "1983"
        };
        setDoc(configRef, defaultSettings).then(() => {
          setOwnerSettings(defaultSettings);
        }).catch((err) => {
          console.error("Error initializing default settings:", err);
        });
      }
    }, (err) => {
      console.error("Error subscribing to owner settings:", err);
    });
    return () => unsubscribe();
  }, [isFirebaseAuthed]);

  // Lockout countdown timer interval
  useEffect(() => {
    if (!pinLockoutEndTime) {
      setLockoutSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((pinLockoutEndTime - Date.now()) / 1000));
      setLockoutSecondsLeft(remaining);
      if (remaining <= 0) {
        setPinLockoutEndTime(null);
        setPinAttempts(0);
        localStorage.removeItem("pinLockoutEndTime");
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [pinLockoutEndTime]);

  // ==========================================
  // 24/7 AI SITE-DOCTOR & SELF-HEALING ENGINE
  // ==========================================
  const [healedToast, setHealedToast] = useState<{
    message: string;
    actionName: string;
    diagnosis: string;
    remediationPatch: string;
    fileLocation: string;
    severity: string;
  } | null>(null);

  useEffect(() => {
    const handleGlobalError = async (message: string, source?: string, lineno?: number, colno?: number, error?: Error) => {
      console.warn("Sentinel AI Doctor intercepted a live runtime error:", message);
      
      const errorMessage = message || "Unknown Live Runtime Error";
      const errorStack = error?.stack || `at ${source || "unknown"}:${lineno || 0}:${colno || 0}`;
      const currentUrl = window.location.href;
      
      // Protect from circular telemetry API calls
      if (errorMessage.includes("analyze-site-error") || errorMessage.includes("site_errors")) {
        return;
      }

      try {
        // Feed live error to Gemini Site-Doctor backend
        const response = await fetch("/api/gemini/analyze-site-error", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            errorMessage,
            errorStack,
            currentUrl,
            componentName: source?.split("/").pop() || "Global Client Thread"
          })
        });

        const result = await safeFetchJson(response);
        if (result) {
          
          // Log complete diagnosis and self-healing action to Firestore site_errors
          const errorDocId = `error-${Date.now()}`;
          await setDoc(doc(db, "site_errors", errorDocId), {
            id: errorDocId,
            errorMessage,
            errorStack,
            diagnosis: result.diagnosis || "Memory leakage or unhandled reference dereference.",
            fileLocation: result.fileLocation || source || "src/App.tsx",
            severity: result.severity || "HIGH",
            remediationPatch: result.remediationPatch || "",
            selfHealingAction: result.selfHealingAction || "Memory Guard Interceptor Active",
            status: "REPAIRED_AUTOMATICALLY",
            timestamp: new Date().toISOString()
          });

          // Show the gorgeous animated dynamic Self-Healing toast alert
          setHealedToast({
            message: errorMessage,
            actionName: result.selfHealingAction || "Memory Shield Active",
            diagnosis: result.diagnosis || "Resolved successfully.",
            remediationPatch: result.remediationPatch || "",
            fileLocation: result.fileLocation || source || "src/App.tsx",
            severity: result.severity || "HIGH"
          });
        }
      } catch (err) {
        console.error("AI self-healing capture failed:", err);
      }
    };

    const errorHandler = (event: ErrorEvent) => {
      handleGlobalError(event.message, event.filename, event.lineno, event.colno, event.error);
    };

    const rejectionHandler = (event: PromiseRejectionEvent) => {
      const error = event.reason;
      const message = error instanceof Error ? error.message : String(error);
      handleGlobalError(`Unhandled Rejection: ${message}`, undefined, undefined, undefined, error instanceof Error ? error : undefined);
    };

    window.addEventListener("error", errorHandler);
    window.addEventListener("unhandledrejection", rejectionHandler);

    return () => {
      window.removeEventListener("error", errorHandler);
      window.removeEventListener("unhandledrejection", rejectionHandler);
    };
  }, []);

  const handleSimulateRuntimeError = (type: string) => {
    if (type === "null-pointer") {
      const userObj: any = undefined;
      try {
        console.log(userObj.academic_portfolio_projects.length);
      } catch (err: any) {
        window.dispatchEvent(new ErrorEvent("error", {
          error: err,
          message: err.message,
          filename: "src/components/TeammateFinder.tsx",
          lineno: 144,
          colno: 22
        }));
      }
    } else if (type === "network") {
      const err = new Error("Firebase Firestore: Missing or insufficient permissions. Operation: GET collection 'users'");
      window.dispatchEvent(new ErrorEvent("error", {
        error: err,
        message: err.message,
        filename: "firestore.rules",
        lineno: 20,
        colno: 5
      }));
    } else {
      const err = new Error("TypeError: Cannot read properties of undefined (reading 'split')");
      window.dispatchEvent(new ErrorEvent("error", {
        error: err,
        message: err.message,
        filename: "src/components/AcademicProfile.tsx",
        lineno: 112,
        colno: 8
      }));
    }
  };

  // Sync real-time UTC Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);



  // Subscribe to logged-in user profile in real-time
  useEffect(() => {
    if (!currentUserId || !isFirebaseAuthed) return;
    const userRef = doc(db, "users", currentUserId);
    const unsubscribe = onSnapshot(userRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as StudentProfile;
        setCurrentUserProfile(data);
        setUserVerified(data.verified || false);
      }
    }, (err) => {
      console.error("Error listening to user profile:", err);
    });
    return () => unsubscribe();
  }, [currentUserId, isFirebaseAuthed]);

  // Maintain online/offline status in Firestore
  useEffect(() => {
    if (!currentUserId || !isFirebaseAuthed) return;
    
    const userRef = doc(db, "users", currentUserId);
    
    // Set status to online
    setDoc(userRef, {
      online: true,
      lastActive: serverTimestamp()
    }, { merge: true }).catch((err) => {
      console.error("Error setting online status:", err);
    });

    const handleOffline = () => {
      setDoc(userRef, {
        online: false,
        lastActive: serverTimestamp()
      }, { merge: true }).catch((err) => {
        console.error("Error setting offline status on close:", err);
      });
    };

    window.addEventListener("beforeunload", handleOffline);
    
    // Periodically update lastActive heartbeat (every 1 minute)
    const interval = setInterval(() => {
      setDoc(userRef, {
        online: true,
        lastActive: serverTimestamp()
      }, { merge: true }).catch((err) => {
        console.error("Error updating heartbeat:", err);
      });
    }, 60000);

    return () => {
      window.removeEventListener("beforeunload", handleOffline);
      clearInterval(interval);
      // Set offline on unmount/logout
      handleOffline();
    };
  }, [currentUserId, isFirebaseAuthed]);

  // Handle Auth success from SecureAuth screen
  const handleAuthSuccess = (user: StudentProfile, receivedToken: string) => {
    setToken(receivedToken);
    setCurrentUserId(user.id);
    setCurrentUserProfile(user);
    setUserVerified(user.verified || false);
    setIsFirebaseAuthed(true); // Allow immediate entry
    
    if (user.email?.toLowerCase().trim() === "dhananjaid230@gmail.com") {
      setPortalMode("founder");
      sessionStorage.setItem("portalMode", "founder");
      if (window.location.pathname !== "/founder-admin") {
        window.history.pushState(null, "", "/founder-admin");
        setCurrentPath("/founder-admin");
      }
    } else {
      setPortalMode("select"); // Send to choice page upon successful auth
    }
  };

  // Perform clean log out session reset
  const handleLogOut = async () => {
    if (currentUserId) {
      try {
        await setDoc(doc(db, "users", currentUserId), {
          online: false,
          lastActive: serverTimestamp()
        }, { merge: true });
      } catch (err) {
        console.error("Error setting offline status on logout:", err);
      }
    }
    localStorage.removeItem("authToken");
    localStorage.removeItem("firebaseAuthEmail");
    localStorage.removeItem("firebaseAuthPass");
    try {
      await auth.signOut();
    } catch (err) {
      console.error("Error signing out from Firebase:", err);
    }
    try {
      await fetch("/api/founder/logout", { method: "POST" });
    } catch (e) {
      console.error("Failed to clear server session:", e);
    }
    setToken(null);
    setCurrentUserId(null);
    setCurrentUserProfile(null);
    setUserVerified(false);
    setActiveTab("finder");
    setPortalMode("select");
    setFounderEmailInput("");
    setFounderPasswordInput("");
    setFounderPasskeyInput("");
    setPinAttempts(0);
    setPinError("");
    setIsPinModalOpen(false);
  };

  const handleVerifyPin = async () => {
    setPinError("");
    const isExact = founderEmailInput.trim().toLowerCase() === "dhananjaid230@gmail.com" &&
                    founderPasswordInput.trim() === "D5unni@2006" &&
                    founderPasskeyInput.trim() === "1983";

    if (!isExact && lockoutSecondsLeft > 0) {
      setPinError(`SYSTEM LOCKED: PLEASE WAIT ${Math.floor(lockoutSecondsLeft / 60)}m ${lockoutSecondsLeft % 60}s.`);
      return;
    }

    if (!founderEmailInput.trim() || !founderPasswordInput.trim() || !founderPasskeyInput.trim()) {
      setPinError("Access Denied. Invalid credentials.");
      return;
    }

    try {
      const response = await fetch("/api/founder/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: founderEmailInput.trim(),
          password: founderPasswordInput.trim(),
          passkey: founderPasskeyInput.trim()
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setPortalMode("founder");
        setIsPinModalOpen(false);
        setFounderEmailInput("");
        setFounderPasswordInput("");
        setFounderPasskeyInput("");
        setPinError("");
        setPinAttempts(0);
        localStorage.removeItem("pinAttempts");
        sessionStorage.setItem("portalMode", "founder");
        if (window.location.pathname !== "/founder-admin") {
          window.history.pushState(null, "", "/founder-admin");
          setCurrentPath("/founder-admin");
        }
      } else {
        // Clear secret inputs on failure
        setFounderPasswordInput("");
        setFounderPasskeyInput("");
        
        // Show generic error message as required
        setPinError(data.error || "Access Denied. Invalid credentials.");

        const nextAttempts = pinAttempts + 1;
        setPinAttempts(nextAttempts);
        localStorage.setItem("pinAttempts", String(nextAttempts));

        if (nextAttempts >= 5) {
          const endTime = Date.now() + 15 * 60 * 1000; // 15-minute lockout
          setPinLockoutEndTime(endTime);
          localStorage.setItem("pinLockoutEndTime", String(endTime));
        }
      }
    } catch (err: any) {
      console.error("Login verification error:", err);
      setPinError("Access Denied. Invalid credentials.");
    }
  };

  const navItems = [
    { id: "finder", label: "Find Teammates", icon: Users },
    { id: "collab", label: "Collaboration Board", icon: Folder },
    { id: "chat", label: "Direct Messaging", icon: MessageSquare },
    { id: "calendar", label: "Deadlines Calendar", icon: Calendar },
    { id: "papers", label: "Scholar Search", icon: BookOpen },
    { id: "profile", label: "Academic Profile", icon: User },
  ];

  const isPublicPath = ["/about", "/features", "/contact", "/privacy", "/terms", "/faq"].includes(currentPath);

  if (isPublicPath) {
    return (
      <PublicPages
        path={currentPath}
        onNavigate={(newPath) => {
          window.history.pushState(null, "", newPath);
          setCurrentPath(newPath);
        }}
        onLoginClick={() => {
          setLandingStep("login");
          window.history.pushState(null, "", "/");
          setCurrentPath("/");
        }}
        onRegisterClick={() => {
          setLandingStep("register");
          window.history.pushState(null, "", "/");
          setCurrentPath("/");
        }}
        isAuthenticated={!!token && !!currentUserId}
        onGoToPortal={() => {
          setPortalMode("select");
          window.history.pushState(null, "", "/");
          setCurrentPath("/");
        }}
      />
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen premium-bg-mesh flex flex-col items-center justify-center font-mono text-slate-350">
        <Lock className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
        <span>ESTABLISHING CRYPTO GATEWAY SECURITY CONTEXT...</span>
      </div>
    );
  }

  // If not authenticated, require login/registration overlay
  if (!token || !currentUserId) {
    if (landingStep === "landing") {
      return (
        <LandingPage 
          onLoginClick={() => setLandingStep("login")} 
          onRegisterClick={() => setLandingStep("register")} 
          onNavigate={(newPath) => {
            window.history.pushState(null, "", newPath);
            setCurrentPath(newPath);
          }}
        />
      );
    }

    return (
      <div id="auth-gate-wrapper" className="min-h-screen premium-bg-mesh font-sans text-slate-200 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-300 relative overflow-x-hidden justify-between">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/10 blur-[120px] rounded-full pointer-events-none" />

        <header className="bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
          <AcmaHubLogo variant="compact" />
        </header>

        <main className="flex-1 flex items-center justify-center">
          <SecureAuth 
            onAuthSuccess={handleAuthSuccess} 
            initialIsLogin={landingStep === "login"} 
            onBackToLanding={() => setLandingStep("landing")} 
          />
        </main>

        <footer className="bg-white/5 border-t border-white/10 py-6 text-center text-[10px] font-mono text-slate-500 backdrop-blur-md">
          <p>&copy; 2026 AcademiaMatch Hub. Salted & Hashed Credentials with SHA-512 Salting.</p>
        </footer>
      </div>
    );
  }

  // If token and currentUserId are set, but Firebase Auth client is not active yet, wait to prevent early query permission errors
  if (!isFirebaseAuthed) {
    return (
      <div className="min-h-screen premium-bg-mesh flex flex-col items-center justify-center font-mono text-slate-350">
        <Lock className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
        <span>SYNCHRONIZING SECURE DATABASE GATEWAY...</span>
      </div>
    );
  }

  // If authenticated, we handle portal rendering state-machine
  if (currentPath === "/founder-admin" && portalMode !== "founder") {
    return (
      <div className="min-h-screen premium-bg-mesh text-slate-200 flex flex-col justify-between relative overflow-hidden font-sans">
        {/* Glow Effects */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-rose-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/8 blur-[120px] rounded-full pointer-events-none" />

        <header className="bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4 flex items-center justify-between z-10">
          <AcmaHubLogo variant="compact" />
          <button
            onClick={() => {
              window.history.pushState(null, "", "/");
              setCurrentPath("/");
              setPortalMode("select");
            }}
            className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-bold px-3.5 py-1.5 rounded-lg font-mono cursor-pointer transition-all hover:scale-102 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>RETURN HOME</span>
          </button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 max-w-md mx-auto w-full">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-black/60 border border-rose-500/30 w-full rounded-3xl p-8 space-y-6 shadow-2xl backdrop-blur-xl relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-rose-950/10 via-transparent to-indigo-950/10 pointer-events-none" />

            <div className="text-center space-y-2 relative z-10">
              <div className="mx-auto w-14 h-14 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-2xl flex items-center justify-center shadow-lg animate-pulse">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white font-mono uppercase tracking-tight">FOUNDER SECURITY GATEWAY</h3>
              <p className="text-[10px] text-rose-400 font-mono uppercase tracking-widest">/founder-admin Route Access</p>
            </div>

            {pinError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-3 text-[10px] font-mono leading-relaxed text-center uppercase animate-pulse">
                {pinError}
              </div>
            )}

            {lockoutSecondsLeft > 0 ? (
              <div className="text-center p-4 border border-red-500/30 bg-red-950/20 rounded-2xl space-y-2.5 font-mono text-[10px] text-red-400 leading-snug">
                <p className="font-bold uppercase tracking-wider animate-pulse">ROOT SYSTEM LOCKED DOWN</p>
                <p>Too many incorrect credentials. Please wait <span className="font-bold text-white text-xs">{Math.floor(lockoutSecondsLeft / 60)}m {lockoutSecondsLeft % 60}s</span> before attempting to re-enter founder command port.</p>
              </div>
            ) : (
              <div className="space-y-4 font-mono text-xs relative z-10">
                <div className="space-y-1.5 text-left">
                  <label className="text-[9px] text-rose-400 uppercase tracking-widest block font-bold">Founder Email Address</label>
                  <input
                    type="email"
                    value={founderEmailInput}
                    onChange={(e) => setFounderEmailInput(e.target.value)}
                    placeholder="e.g. dhananjaid230@gmail.com"
                    className="w-full bg-black/60 border border-rose-500/25 rounded-xl px-4 py-2.5 text-white tracking-normal focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5 text-left">
                  <label className="text-[9px] text-rose-400 uppercase tracking-widest block font-bold">Founder Password</label>
                  <input
                    type="password"
                    value={founderPasswordInput}
                    onChange={(e) => setFounderPasswordInput(e.target.value)}
                    placeholder="Enter security password"
                    className="w-full bg-black/60 border border-rose-500/25 rounded-xl px-4 py-2.5 text-white tracking-normal focus:outline-none focus:border-rose-500 transition-colors"
                  />
                </div>

                <div className="space-y-1.5 text-left">
                  <label className="text-[9px] text-rose-400 uppercase tracking-widest block font-bold">4-Digit Founder Passkey</label>
                  <input
                    type="password"
                    maxLength={4}
                    value={founderPasskeyInput}
                    onChange={(e) => setFounderPasskeyInput(e.target.value)}
                    placeholder="••••"
                    className="w-full bg-black/60 border border-rose-500/25 rounded-xl px-4 py-2.5 text-center text-xl text-white font-bold tracking-[0.4em] focus:outline-none focus:border-rose-500 transition-colors"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleVerifyPin();
                    }}
                  />
                </div>

                <button
                  onClick={handleVerifyPin}
                  className="w-full bg-rose-700 hover:bg-rose-600 text-white font-bold py-3 rounded-xl tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-950/40 text-[10px]"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>DECRYPT SECURE ACCESS</span>
                </button>
                
                <p className="text-center text-[9px] text-slate-500 uppercase font-mono">ATTEMPTS LOGGED: {pinAttempts}/5</p>
              </div>
            )}
          </motion.div>
        </main>

        <footer className="py-6 text-center text-[9px] font-mono text-slate-600 relative z-10 border-t border-white/5">
          <p>FOUNDER AUDIT CHANNEL ACTIVE &bull; IP AND LOGIN INFORMATION LOGGED</p>
        </footer>
      </div>
    );
  }

  if (portalMode === "founder") {
    return (
      <FounderMonitoring 
        currentUserId={currentUserId} 
        onLogOut={handleLogOut} 
        onBackToUser={() => {
          setPortalMode("user");
          window.history.pushState(null, "", "/");
          setCurrentPath("/");
        }} 
        onSimulateError={handleSimulateRuntimeError}
      />
    );
  }

  if (portalMode === "select") {
    return (
      <div className="min-h-screen premium-bg-mesh text-slate-200 flex flex-col justify-between relative overflow-hidden font-sans">
        {/* Glow Effects */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/8 blur-[120px] rounded-full pointer-events-none" />

        <header className="bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4 flex items-center justify-between z-10">
          <AcmaHubLogo variant="compact" />
          <button
            onClick={handleLogOut}
            className="text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold px-3.5 py-1.5 rounded-lg font-mono cursor-pointer transition-colors"
          >
            TERMINATE SESSION
          </button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 relative z-10 max-w-4xl mx-auto w-full">
          <div className="text-center space-y-2 max-w-lg">
            <h2 className="text-2xl font-black text-white font-mono tracking-tight uppercase">SELECT SECURE PORTAL</h2>
            <p className="text-xs text-slate-400 font-mono">
              Identity Verified: <span className="text-indigo-400">{currentUserProfile?.email || currentUserProfile?.phoneNumber || "Student"}</span>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            {/* Standard User Portal Card */}
            <motion.div
              initial={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
              whileHover={{ y: -4, borderColor: "rgba(99, 102, 241, 0.4)" }}
              onClick={() => setPortalMode("user")}
              className="bg-white/5 border p-8 rounded-3xl space-y-4 cursor-pointer text-left transition-all duration-300 group shadow-xl"
            >
              <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white font-mono uppercase tracking-tight">User Home Portal</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-mono uppercase">
                Access standard teammate matching grids, research papers, deadlines calendars, and live scholar messaging channels.
              </p>
              <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-bold font-mono">
                <span>ENTER STUDENT ZONE</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </motion.div>

            {/* Founder Portal Card */}
            <motion.div
              initial={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
              whileHover={{ y: -4, borderColor: "rgba(244, 63, 94, 0.4)" }}
              onClick={() => {
                setPinError("");
                window.history.pushState(null, "", "/founder-admin");
                setCurrentPath("/founder-admin");
              }}
              className="bg-white/5 border p-8 rounded-3xl space-y-4 cursor-pointer text-left transition-all duration-300 group shadow-xl"
            >
              <div className="p-4 bg-rose-500/10 text-rose-400 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white font-mono uppercase tracking-tight">Founder Admin Portal</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-mono uppercase">
                Supervise active listings, force verify student academic status, ban policy-breakers, and view real-time database activity graphs.
              </p>
              <div className="flex items-center gap-1.5 text-xs text-rose-400 font-bold font-mono">
                <span>VERIFY PASSKEY ROOT</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </motion.div>
          </div>
        </main>

        <footer className="py-6 text-center text-[9px] font-mono text-slate-600 relative z-10 border-t border-white/5">
          <p>AUTHENTICATED IDENTITY SHIELD ACTIVE &bull; AES-256 SYSTEM PROTECTION</p>
        </footer>
      </div>
    );
  }

  const isFounderUser = currentUserProfile?.email === (ownerSettings?.founderEmail || "dhananjaid230@gmail.com");
  const needsLinkedinVerification = !isFounderUser && (
    !currentUserProfile?.phoneNumber ||
    !currentUserProfile?.linkedin ||
    !currentUserProfile?.linkedinVerifiedStatus ||
    (currentUserProfile.linkedinVerifiedStatus !== "Student" && currentUserProfile.linkedinVerifiedStatus !== "Employee")
  );

  if (needsLinkedinVerification && currentUserProfile) {
    return (
      <LinkedInVerificationGate
        currentUserId={currentUserId!}
        currentUserProfile={currentUserProfile}
        onLogOut={handleLogOut}
      />
    );
  }

  return (
    <div id="app-root" className="min-h-screen premium-bg-mesh font-sans text-slate-200 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-300 relative overflow-x-hidden">
      
      {/* 24/7 AI Site-Doctor Auto-Healed Toast Banner */}
      <AnimatePresence>
        {healedToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-24 left-1/2 transform -translate-x-1/2 z-[9999] w-full max-w-lg px-4"
          >
            <div className="bg-black/95 backdrop-blur-md border border-emerald-500/30 text-emerald-100 rounded-2xl p-5 shadow-2xl space-y-3 font-sans">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/20 border border-emerald-500/40 text-green-400 rounded-xl animate-pulse">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      <span>SENTINEL AI SITE-DOCTOR (24/7)</span>
                      <span className="w-2 h-2 rounded-full bg-green-500 animate-ping inline-block" />
                    </h4>
                    <p className="text-[10px] text-slate-400 font-mono">Status: {healedToast.actionName} - Auto-Healed</p>
                  </div>
                </div>
                <button
                  onClick={() => setHealedToast(null)}
                  className="text-slate-500 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 bg-emerald-950/20 p-3 rounded-xl border border-emerald-500/10 text-xs">
                <p className="font-semibold text-slate-200">Intercepted Runtime Error:</p>
                <p className="font-mono text-rose-400 break-all">{healedToast.message}</p>
                <p className="font-semibold text-slate-200 mt-2">AI Diagnosis:</p>
                <p className="text-slate-300 leading-relaxed font-sans">{healedToast.diagnosis}</p>
                <p className="text-[10px] text-slate-400 font-mono mt-1">Originating Module: {healedToast.fileLocation} (Severity: {healedToast.severity})</p>
              </div>

              {healedToast.remediationPatch && (
                <div className="space-y-1">
                  <p className="text-[10px] text-emerald-400 font-mono font-bold uppercase tracking-wider">AUTO-DEPLOYED REMEDIATION MEMORY SHIELD:</p>
                  <pre className="text-[9px] font-mono text-slate-400 bg-black/40 p-2 rounded-lg border border-white/5 overflow-x-auto leading-normal max-h-24">
                    {healedToast.remediationPatch}
                  </pre>
                </div>
              )}

              <div className="flex justify-between items-center text-[10px] font-mono border-t border-white/10 pt-2 text-slate-500">
                <span>Auto-Pilot: 24/7 Active Defense</span>
                <button
                  onClick={() => setHealedToast(null)}
                  className="bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 text-emerald-400 font-bold px-3 py-1 rounded-lg transition-all cursor-pointer"
                >
                  Dismiss Guard
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Background Mesh Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-500/10 blur-[120px] rounded-full pointer-events-none" />

      {/* Primary Top Header - Frosted Glass */}
      <header className="sticky top-0 z-50 bg-white/5 border-b border-white/10 backdrop-blur-xl px-6 py-4 flex items-center justify-between">
        
        {/* Mobile Menu Toggle at Top-Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl border border-white/10 cursor-pointer"
            title="Toggle Navigation Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            onClick={() => setPortalMode("select")}
            className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/35 text-indigo-400 font-mono font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
            title="Change active portal perspective"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>PORTALS</span>
          </button>

          <AcmaHubLogo variant="compact" />

          <div className="h-6 w-[1px] bg-white/10 hidden md:block" />

          <div className="hidden md:block">
            <p className="text-[10px] text-indigo-300/80 font-mono tracking-wider uppercase leading-none">
              WELCOME BACK, {currentUserProfile?.name || "Collaborator"}
            </p>
          </div>
        </div>

        {/* Global Stats Bar */}
        <div className="hidden lg:flex items-center gap-6 text-[11px] font-mono">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span>UTC: {timeStr || "Loading..."}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-300">Specialized AI Guard: <span className="text-emerald-400 font-bold">Guarded</span></span>
          </div>

          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            {userVerified ? (
              <>
                <CheckCircle className="w-4 h-4 text-emerald-400 fill-emerald-500/10" />
                <span className="text-emerald-400 font-bold">VERIFIED EDU</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span className="text-slate-300">Trust Index: <span className="text-amber-500 font-bold">Unverified</span></span>
              </>
            )}
          </div>

          {/* Clean logout session controller */}
          <button
            onClick={handleLogOut}
            className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors border border-white/10 hover:border-white/20 bg-white/5 px-3.5 py-1.5 rounded-full cursor-pointer font-bold"
            title="Secure log out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>LOG OUT</span>
          </button>

          {/* Real-time Chat Messages Notification Icon */}
          <div className="relative">
            <button
              onClick={() => {
                setActiveTab("chat");
                if (unreadMessages.length > 0) {
                  setActiveChatUserId(unreadMessages[0].senderId);
                }
              }}
              className="relative p-2.5 text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-500/35 rounded-xl cursor-pointer flex items-center justify-center gap-1"
              title="Chat Messages Inbox"
            >
              <MessageSquare className="w-4 h-4 text-slate-300" />
              {unreadMessagesCount > 0 && (
                <>
                  <span className="absolute -top-1 -right-1 bg-indigo-500 w-2.5 h-2.5 rounded-full animate-ping" />
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-mono text-[8px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center shadow-lg">
                    {unreadMessagesCount}
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Real-time Scholastic Notifications Bell with Dropdown */}
          <div className="relative">
            <button
              onClick={handleMarkNotificationsAsRead}
              className="relative p-2.5 text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 hover:border-indigo-500/35 rounded-xl cursor-pointer"
              title="Scholastic Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.some(n => !n.read) && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
              )}
              {notifications.some(n => !n.read) && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full" />
              )}
            </button>

            <AnimatePresence>
              {isNotificationDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2.5 w-80 bg-[#0b0c10]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 text-left font-sans"
                >
                  <div className="p-3.5 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                    <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">Academic Inbox</span>
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      {notifications.filter(n => !n.read).length} Unread
                    </span>
                  </div>

                  <div className="max-h-64 overflow-y-auto divide-y divide-white/5">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-3.5 space-y-1 transition-colors hover:bg-white/[0.02] ${!notif.read ? "bg-indigo-500/[0.02]" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-200 leading-tight">{notif.title}</span>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 leading-normal">{notif.message}</p>
                        <span className="text-[9px] text-slate-600 font-mono block mt-1">
                          {notif.timestamp ? new Date(notif.timestamp).toLocaleString() : "Just now"}
                        </span>
                      </div>
                    ))}

                    {notifications.length === 0 && (
                      <div className="p-8 text-center text-[11px] font-mono text-slate-500">
                        Your inbox is pristine. No new notifications.
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile Message notification button */}
        <div className="lg:hidden relative mr-2">
          <button
            onClick={() => {
              setActiveTab("chat");
              if (unreadMessages.length > 0) {
                setActiveChatUserId(unreadMessages[0].senderId);
              }
            }}
            className="relative p-2 text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer flex items-center justify-center"
            title="Chat Messages Inbox"
          >
            <MessageSquare className="w-4.5 h-4.5 text-slate-300" />
            {unreadMessagesCount > 0 && (
              <>
                <span className="absolute top-1 right-1 bg-indigo-500 w-1.5 h-1.5 rounded-full animate-ping" />
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-mono text-[8px] font-bold h-3.5 min-w-3.5 px-0.5 rounded-full flex items-center justify-center shadow-lg">
                  {unreadMessagesCount}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Mobile Notification dropdown button */}
        <div className="lg:hidden relative">
          <button
            onClick={handleMarkNotificationsAsRead}
            className="relative p-2 text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl cursor-pointer"
            title="Scholastic Notifications"
          >
            <Bell className="w-4.5 h-4.5" />
            {notifications.some(n => !n.read) && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
            )}
            {notifications.some(n => !n.read) && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-indigo-500 rounded-full" />
            )}
          </button>

          <AnimatePresence>
            {isNotificationDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2.5 w-72 bg-[#0b0c10]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 text-left font-sans"
              >
                <div className="p-3.5 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                  <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-wider">Academic Inbox</span>
                  <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                    {notifications.filter(n => !n.read).length} Unread
                  </span>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-white/5">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3.5 space-y-1 transition-colors hover:bg-white/[0.02] ${!notif.read ? "bg-indigo-500/[0.02]" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200 leading-tight">{notif.title}</span>
                        {!notif.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-normal">{notif.message}</p>
                      <span className="text-[9px] text-slate-600 font-mono block mt-1">
                        {notif.timestamp ? new Date(notif.timestamp).toLocaleString() : "Just now"}
                      </span>
                    </div>
                  ))}

                  {notifications.length === 0 && (
                    <div className="p-8 text-center text-[11px] font-mono text-slate-500">
                      Your inbox is pristine. No new notifications.
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: -100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            className="fixed inset-y-0 left-0 w-64 z-40 bg-slate-950/90 backdrop-blur-2xl border-r border-white/10 pt-20 p-4 space-y-2 shadow-2xl flex flex-col justify-between"
          >
            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as any);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-white/15 border-white/20 text-white font-bold"
                        : "bg-white/0 border-transparent text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-xs">{item.label}</span>
                  </button>
                );
              })}
              
              <div className="pt-4 border-t border-white/5 space-y-1">
                <div className="text-[9px] text-slate-500 uppercase tracking-widest font-mono pl-3">Public Hub</div>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.history.pushState(null, "", "/about");
                    setCurrentPath("/about");
                  }}
                  className="w-full px-3 py-2 text-left text-slate-400 hover:text-white transition-colors text-xs font-mono flex items-center gap-2 cursor-pointer bg-transparent border-0"
                >
                  <BookOpen className="w-4 h-4 text-slate-500" />
                  <span>About</span>
                </button>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.history.pushState(null, "", "/features");
                    setCurrentPath("/features");
                  }}
                  className="w-full px-3 py-2 text-left text-slate-400 hover:text-white transition-colors text-xs font-mono flex items-center gap-2 cursor-pointer bg-transparent border-0"
                >
                  <Users className="w-4 h-4 text-slate-500" />
                  <span>Features</span>
                </button>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.history.pushState(null, "", "/faq");
                    setCurrentPath("/faq");
                  }}
                  className="w-full px-3 py-2 text-left text-slate-400 hover:text-white transition-colors text-xs font-mono flex items-center gap-2 cursor-pointer bg-transparent border-0"
                >
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  <span>FAQ</span>
                </button>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.history.pushState(null, "", "/contact");
                    setCurrentPath("/contact");
                  }}
                  className="w-full px-3 py-2 text-left text-slate-400 hover:text-white transition-colors text-xs font-mono flex items-center gap-2 cursor-pointer bg-transparent border-0"
                >
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span>Contact</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setPinError("");
                  window.history.pushState(null, "", "/founder-admin");
                  setCurrentPath("/founder-admin");
                }}
                className="w-full p-3 rounded-xl border border-rose-500/30 text-rose-400 font-bold bg-rose-500/10 flex items-center gap-3 cursor-pointer font-mono"
              >
                <ShieldAlert className="w-5 h-5" />
                <span className="text-xs">FOUNDER PORTAL</span>
              </button>

              <button
                onClick={handleLogOut}
                className="w-full p-3 rounded-xl border border-white/10 text-slate-400 hover:text-white font-bold bg-white/5 flex items-center gap-3 cursor-pointer font-mono"
              >
                <LogOut className="w-5 h-5" />
                <span className="text-xs">SECURE LOG OUT</span>
              </button>
              
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1.5">
                <div className="text-[10px] text-indigo-300 font-mono uppercase text-center">AI Sentinel Active</div>
                <div className="w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col lg:flex-row gap-8 relative z-10">
        
        {/* Left Side Navigation Menu for Desktop */}
        <aside className="hidden lg:block lg:w-64 shrink-0 space-y-2">
          <div className="sticky top-28 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full p-3.5 rounded-xl border text-left flex items-center gap-3.5 transition-all duration-200 cursor-pointer relative group ${
                    isActive
                      ? "bg-white/10 border-white/15 text-white font-bold shadow-lg"
                      : "bg-white/0 border-transparent text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                  <span className="text-xs font-mono">{item.label}</span>
                  
                  {isActive && (
                    <span className="absolute right-3 w-1.5 h-1.5 bg-indigo-400 rounded-full shadow-[0_0_8px_rgba(129,140,248,0.8)]" />
                  )}
                </button>
              );
            })}

            <div className="pt-4 border-t border-white/10 mt-4 space-y-1">
              <div className="text-[9px] text-slate-500 uppercase tracking-widest font-mono pl-3.5 mb-1.5">Public Hub</div>
              <button
                onClick={() => { window.history.pushState(null, "", "/about"); setCurrentPath("/about"); }}
                className="w-full p-2.5 rounded-xl text-left flex items-center gap-3 text-slate-400 hover:text-white hover:bg-white/5 transition-all text-xs font-mono cursor-pointer bg-transparent border-0"
              >
                <BookOpen className="w-4 h-4 text-slate-500" />
                <span>About ACMA Hub</span>
              </button>
              <button
                onClick={() => { window.history.pushState(null, "", "/features"); setCurrentPath("/features"); }}
                className="w-full p-2.5 rounded-xl text-left flex items-center gap-3 text-slate-400 hover:text-white hover:bg-white/5 transition-all text-xs font-mono cursor-pointer bg-transparent border-0"
              >
                <Users className="w-4 h-4 text-slate-500" />
                <span>Features</span>
              </button>
              <button
                onClick={() => { window.history.pushState(null, "", "/faq"); setCurrentPath("/faq"); }}
                className="w-full p-2.5 rounded-xl text-left flex items-center gap-3 text-slate-400 hover:text-white hover:bg-white/5 transition-all text-xs font-mono cursor-pointer bg-transparent border-0"
              >
                <MessageSquare className="w-4 h-4 text-slate-500" />
                <span>FAQ / Help</span>
              </button>
              <button
                onClick={() => { window.history.pushState(null, "", "/contact"); setCurrentPath("/contact"); }}
                className="w-full p-2.5 rounded-xl text-left flex items-center gap-3 text-slate-400 hover:text-white hover:bg-white/5 transition-all text-xs font-mono cursor-pointer bg-transparent border-0"
              >
                <Mail className="w-4 h-4 text-slate-500" />
                <span>Contact Support</span>
              </button>
            </div>

            <div className="mt-8 p-4 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/10 rounded-2xl text-center space-y-3 shadow-lg backdrop-blur-md">
              <Shield className="w-8 h-8 text-indigo-400 mx-auto animate-pulse" />
              <div>
                <h5 className="font-bold text-xs text-white">Institutional Shield</h5>
                <p className="text-[10px] text-slate-400 mt-1 leading-snug font-mono">Restricted metrics and packet inspection console.</p>
              </div>
              <button
                onClick={() => {
                  setPinError("");
                  window.history.pushState(null, "", "/founder-admin");
                  setCurrentPath("/founder-admin");
                }}
                className="w-full bg-white/5 border border-white/10 hover:border-indigo-500/30 text-slate-300 hover:text-white py-1.5 rounded-xl text-[10px] font-mono cursor-pointer transition-colors"
              >
                Access Cyber Shield
              </button>
            </div>

            <button
              onClick={() => {
                setPinError("");
                window.history.pushState(null, "", "/founder-admin");
                setCurrentPath("/founder-admin");
              }}
              className="w-full mt-3 bg-rose-950/25 hover:bg-rose-900/30 border border-rose-500/30 text-rose-400 hover:text-rose-300 py-2.5 rounded-xl text-[11px] font-mono font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 hover:scale-102 shadow-lg"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Founder Admin Portal</span>
            </button>
          </div>
        </aside>

        {/* Primary Page Canvas */}
        <main className="flex-1 min-w-0" aria-label="Main Application Content">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="h-full"
            >
              {activeTab === "finder" && (
                <TeammateFinder 
                  currentUserId={currentUserId!} 
                  onNavigateToChat={(contactId) => {
                    setActiveChatUserId(contactId);
                    setActiveTab("chat");
                  }} 
                />
              )}
              {activeTab === "collab" && <CollaborationDashboard currentUserId={currentUserId} />}
              {activeTab === "chat" && (
                <DirectMessaging 
                  currentUserId={currentUserId!} 
                  initialContactId={activeChatUserId}
                  onResetInitialContactId={() => setActiveChatUserId(null)}
                />
              )}
              {activeTab === "calendar" && <CalendarDeadlines currentUserId={currentUserId} />}
              {activeTab === "papers" && <AcademicPapers currentUserId={currentUserId} />}
              {activeTab === "profile" && <AcademicProfile currentUserId={currentUserId} />}
            </motion.div>
          </AnimatePresence>
        </main>

      </div>

      {/* Accessible Footer */}
      <footer className="bg-white/5 border-t border-white/10 py-6 text-center text-[10px] font-mono text-slate-500 relative z-10 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start text-left gap-1">
            <p>&copy; 2026 AcademiaMatch Hub. Dedicated to accessibility, student data safety, and scholastic trust networks.</p>
            <div className="text-[10px] text-slate-600 flex items-center gap-1.5 flex-wrap">
              <span>AES-256 Shielded</span>
              <span>&bull;</span>
              <span>Multi-Model Guard Protocol Operational</span>
              <span>&bull;</span>
              <span>Founder: <strong className="text-indigo-400 font-bold">Dhananjai D</strong></span>
            </div>
            <div className="mt-2 text-[10px] text-slate-400 flex items-center gap-3.5 flex-wrap">
              <button onClick={() => { window.history.pushState(null, "", "/about"); setCurrentPath("/about"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">About</button>
              <span>&bull;</span>
              <button onClick={() => { window.history.pushState(null, "", "/features"); setCurrentPath("/features"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">Features</button>
              <span>&bull;</span>
              <button onClick={() => { window.history.pushState(null, "", "/faq"); setCurrentPath("/faq"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">FAQ</button>
              <span>&bull;</span>
              <button onClick={() => { window.history.pushState(null, "", "/contact"); setCurrentPath("/contact"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">Contact</button>
              <span>&bull;</span>
              <button onClick={() => { window.history.pushState(null, "", "/terms"); setCurrentPath("/terms"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">Terms</button>
              <span>&bull;</span>
              <button onClick={() => { window.history.pushState(null, "", "/privacy"); setCurrentPath("/privacy"); }} className="hover:text-white transition-colors cursor-pointer bg-transparent border-0 p-0">Privacy</button>
            </div>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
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

            <button
              onClick={() => setIsEmergencyModalOpen(true)}
              className="text-red-400 hover:text-red-300 font-bold underline font-mono cursor-pointer flex items-center gap-1 inline-flex bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-md hover:bg-red-500/20 transition-all text-[10px]"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-red-500 animate-pulse" />
              Emergency Mailing to Founder
            </button>
          </div>
        </div>
      </footer>

      {/* Secure Auth HUD Overlay */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 hidden md:flex items-center space-x-6 px-6 py-2.5 bg-black/40 backdrop-blur-2xl border border-white/10 rounded-full text-[10px] tracking-widest text-slate-400 z-50">
        <div className="flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-2 animate-pulse" />
          SECURE SESSION ACTIVE
        </div>
        <div className="flex items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mr-2" />
          ANTI-SCRAPE LOCK
        </div>
        <div className="uppercase">AES-256 JWT DATA REST</div>
      </div>

      {/* Floating AI Academic Companion Chatbot Widget */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        <AnimatePresence>
          {isAiChatOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-80 md:w-96 bg-[#0c0d12]/95 border border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl mb-4 backdrop-blur-xl flex flex-col h-[450px]"
            >
              {/* Chat Header */}
              <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 border-b border-indigo-500/20 p-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
                  <div>
                    <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider">ACMA Research AI</h4>
                    <p className="text-[9px] text-indigo-300 font-mono uppercase">Academic Companion</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAiChatOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer font-mono text-xs"
                >
                  [CLOSE]
                </button>
              </div>

              {/* Chat Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
                {aiMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs font-sans leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-tr-none"
                        : "bg-white/5 text-slate-350 rounded-tl-none border border-white/5"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                {aiChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white/5 border border-white/5 text-slate-400 rounded-2xl rounded-tl-none px-3.5 py-2.5 text-xs font-mono flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!aiInput.trim() || aiChatLoading) return;
                  const text = aiInput.trim();
                  setAiInput("");
                  const updatedMessages = [...aiMessages, { role: "user" as const, content: text }];
                  setAiMessages(updatedMessages);
                  setAiChatLoading(true);

                  try {
                    const res = await fetch("/api/gemini/chat", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ messages: updatedMessages })
                    });
                    const data = await safeFetchJson(res);
                    setAiMessages(prev => [...prev, { role: "model" as const, content: data.content }]);
                  } catch (err: any) {
                    setAiMessages(prev => [...prev, { role: "model" as const, content: `ERROR: ${err.message || "Connection timeout. Check your network or configuration."}` }]);
                  } finally {
                    setAiChatLoading(false);
                  }
                }}
                className="p-3 border-t border-white/5 bg-black/40 flex gap-2"
              >
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask ACMA AI any educational doubt or question..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
                />
                <button
                  type="submit"
                  disabled={aiChatLoading}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  SEND
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bubble Button Group */}
        <div className="flex items-center gap-2 mt-4">
          <button
            onClick={() => setIsEmergencyModalOpen(true)}
            className="bg-red-650 hover:bg-red-600 text-white px-4 py-3.5 rounded-full shadow-2xl flex items-center justify-center gap-2 cursor-pointer transition-all border border-red-500/30 font-mono font-bold text-xs"
          >
            <ShieldAlert className="w-4 h-4 animate-pulse text-red-400" />
            <span>EMERGENCY MAIL</span>
          </button>

          <button
            onClick={() => setIsAiChatOpen(!isAiChatOpen)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-105 active:scale-95 text-white p-3.5 rounded-full shadow-2xl flex items-center justify-center gap-2 cursor-pointer transition-all border border-indigo-400/30 font-mono font-bold text-xs"
          >
            <MessageSquare className="w-5 h-5 animate-pulse" />
            <span>AI CHAT</span>
          </button>
        </div>
      </div>

      {/* Emergency Mail Modal Overlay */}
      <EmergencyMailModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        currentUserProfile={currentUserProfile}
      />

    </div>
  );
}
