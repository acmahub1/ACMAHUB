import React, { useState, useEffect } from "react";
import { collection, getDocs, doc, updateDoc, deleteDoc, onSnapshot, query, orderBy, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { safeFetchJson } from "../lib/api";
import { StudentProfile, ProjectListing } from "../types";
import { Shield, Trash2, CheckCircle, XCircle, Users, Folder, Activity, Database, Award, Search, Lock, AlertTriangle, ShieldAlert, FileText, Check, ArrowLeft, Mail, BookOpen, Calendar } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from "recharts";
import SecuritySandbox from "./SecuritySandbox";

interface FounderMonitoringProps {
  currentUserId: string;
  onLogOut: () => void;
  onBackToUser?: () => void;
  onSimulateError?: (type: string) => void;
}

interface CollabLog {
  id: string;
  projectId: string;
  text: string;
  type: string;
  userName: string;
  timestamp: string;
  bannedUserEmail?: string;
  bannedUserId?: string;
}

export default function FounderMonitoring({ currentUserId, onLogOut, onBackToUser, onSimulateError }: FounderMonitoringProps) {
  const [users, setUsers] = useState<StudentProfile[]>([]);
  const [projects, setProjects] = useState<ProjectListing[]>([]);
  const [logs, setLogs] = useState<CollabLog[]>([]);
  const [emergencyMails, setEmergencyMails] = useState<any[]>([]);
  
  const [userSearch, setUserSearch] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "projects" | "logs" | "security" | "settings" | "emergency">("overview");
  const [selectedDossierUser, setSelectedDossierUser] = useState<StudentProfile | null>(null);

  // Dynamic Owner / Settings states
  const [ownerConfig, setOwnerConfig] = useState<any>(null);
  const [editOwnerName, setEditOwnerName] = useState("");
  const [editOwnerEmail, setEditOwnerEmail] = useState("");
  const [editPin, setEditPin] = useState("");
  const [editOwnerPassword, setEditOwnerPassword] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState("");
  const [firebaseAuthError, setFirebaseAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setFirebaseAuthError((window as any).__firebaseAuthError || null);
    }
  }, []);

  useEffect(() => {
    const configRef = doc(db, "system_config", "owner_settings");
    const unsubscribe = onSnapshot(configRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setOwnerConfig(data);
        setEditOwnerName(data.founderName || "Dhananjai D");
        setEditOwnerEmail(data.founderEmail || "dhananjaid230@gmail.com");
        setEditPin(data.pin || "1983");
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOwnerName.trim() || !editOwnerEmail.trim()) {
      alert("All fields (Name and Email) are compulsory for owner credentials.");
      return;
    }
    if (editPin && editPin !== "••••") {
      if (editPin.length !== 4 || isNaN(Number(editPin))) {
        alert("Passkey PIN must be exactly 4 numeric digits.");
        return;
      }
    }
    setSavingSettings(true);
    setSettingsSuccess("");
    try {
      const response = await fetch("/api/founder/update-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: editOwnerName.trim(),
          founderEmail: editOwnerEmail.trim(),
          password: editOwnerPassword.trim() || undefined,
          pin: (editPin && editPin !== "••••") ? editPin.trim() : undefined
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSettingsSuccess("System Owner credentials updated securely on the server!");
        setEditOwnerPassword("");
        setTimeout(() => setSettingsSuccess(""), 4000);
      } else {
        alert(data.error || "Failed to save credentials on the server.");
      }
    } catch (err: any) {
      console.error(err);
      alert("Failed to save credentials to system config: " + err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  // Compile chart data from logs for admin action breakdown
  const getChartData = () => {
    const typeCounts: Record<string, number> = {
      "system": 0,
      "milestone": 0,
      "task": 0,
      "file": 0,
      "critical-ban": 0,
    };
    
    logs.forEach(log => {
      const type = log.type || "system";
      if (typeCounts[type] !== undefined) {
        typeCounts[type]++;
      } else {
        typeCounts[type] = (typeCounts[type] || 0) + 1;
      }
    });

    return Object.keys(typeCounts).map(key => ({
      name: key.toUpperCase(),
      count: typeCounts[key],
      fill: key === "critical-ban" ? "#f43f5e" : key === "file" ? "#a855f7" : key === "task" ? "#3b82f6" : "#ec4899"
    }));
  };

  // Group logs by hour or timeline ticks
  const getTimelineData = () => {
    const timelineMap: Record<string, number> = {};
    logs.forEach(log => {
      try {
        const date = new Date(log.timestamp);
        const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        timelineMap[timeStr] = (timelineMap[timeStr] || 0) + 1;
      } catch (e) {}
    });

    // Get last 8 active timeline points sorted
    return Object.keys(timelineMap)
      .slice(-8)
      .map(time => ({
        time,
        actions: timelineMap[time]
      }));
  };

  // Load all platform data
  useEffect(() => {
    setLoading(true);

    // 1. Listen to Users
    const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
      const uList: StudentProfile[] = [];
      snapshot.forEach((snap) => {
        uList.push(snap.data() as StudentProfile);
      });
      setUsers(uList);
    });

    // 2. Listen to Projects
    const unsubscribeProjects = onSnapshot(collection(db, "projects"), (snapshot) => {
      const pList: ProjectListing[] = [];
      snapshot.forEach((snap) => {
        pList.push({ id: snap.id, ...snap.data() } as ProjectListing);
      });
      setProjects(pList);
    });

    // 3. Listen to Activity Logs
    const unsubscribeLogs = onSnapshot(collection(db, "collab_logs"), (snapshot) => {
      const lList: CollabLog[] = [];
      snapshot.forEach((snap) => {
        lList.push({ id: snap.id, ...snap.data() } as CollabLog);
      });
      // Sort newest first
      lList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setLogs(lList);
      setLoading(false);
    });

    // 4. Listen to Emergency Mails
    const unsubscribeEmergencyMails = onSnapshot(collection(db, "emergency_mails"), (snapshot) => {
      const eList: any[] = [];
      snapshot.forEach((snap) => {
        eList.push({ id: snap.id, ...snap.data() });
      });
      // Sort newest first
      eList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setEmergencyMails(eList);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeProjects();
      unsubscribeLogs();
      unsubscribeEmergencyMails();
    };
  }, []);

  // Actions: Emergency Mails
  const handleDeleteEmergencyMail = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this emergency communication from the secure database vault?")) return;
    try {
      await deleteDoc(doc(db, "emergency_mails", id));
    } catch (err) {
      console.error("Error deleting emergency mail:", err);
      alert("Failed to delete record.");
    }
  };

  const handleToggleEmergencyStatus = async (id: string, currentStatus: string) => {
    try {
      await updateDoc(doc(db, "emergency_mails", id), {
        status: currentStatus === "read" ? "unread" : "read"
      });
    } catch (err) {
      console.error("Error updating emergency status:", err);
      alert("Failed to update status.");
    }
  };

  // Actions: User management
  const handleToggleVerification = async (userId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "users", userId), {
        verified: !currentStatus
      });
    } catch (err) {
      console.error("Error toggling verification:", err);
      alert("Failed to update verification status in database.");
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    const currentUser = users.find(u => u.id === currentUserId);
    const adminEmail = currentUser?.email || "dhananjaid230@gmail.com";
    const isFounder = adminEmail === (ownerConfig?.founderEmail || "dhananjaid230@gmail.com");
    if (!isFounder) {
      alert("Permission denied. Deletion of user profiles is restricted to the founder admin only.");
      return;
    }
    if (userId === currentUserId) {
      alert("Self-destruction of founder profile is locked for security integrity.");
      return;
    }
    if (!window.confirm(`Are you absolutely sure you want to PERMANENTLY ERASE student profile: "${userName}"? This cannot be undone.`)) {
      return;
    }
    try {
      const response = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          adminEmail,
          targetUserId: userId
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete user profile.");
      }

      alert(data.message || `Account for "${userName}" successfully purged.`);
    } catch (err: any) {
      console.error("Error deleting user:", err);
      alert(err.message || "Failed to delete user profile.");
    }
  };

  // Actions: Project management
  const handleDeleteProject = async (projectId: string, projectTitle: string) => {
    const currentUser = users.find(u => u.id === currentUserId);
    const isFounder = currentUser?.email === (ownerConfig?.founderEmail || "dhananjaid230@gmail.com");
    if (!isFounder) {
      alert("Permission denied. Deletion of project listings is restricted to the founder admin only.");
      return;
    }
    if (!window.confirm(`Are you sure you want to DELEGATE/NUKE project listing: "${projectTitle}" from the public board?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, "projects", projectId));
    } catch (err) {
      console.error("Error deleting project:", err);
      alert("Failed to remove project listing.");
    }
  };

  const handleDeleteLog = async (logId: string) => {
    const currentUser = users.find(u => u.id === currentUserId);
    const isFounder = currentUser?.email === (ownerConfig?.founderEmail || "dhananjaid230@gmail.com");
    if (!isFounder) {
      alert("Permission denied. Deletion of audit logs is restricted to the founder admin only.");
      return;
    }
    try {
      await deleteDoc(doc(db, "collab_logs", logId));
    } catch (err) {
      console.error("Error deleting log:", err);
      alert("Failed to delete log entry.");
    }
  };

  const handleClearLogs = async () => {
    const currentUser = users.find(u => u.id === currentUserId);
    const isFounder = currentUser?.email === (ownerConfig?.founderEmail || "dhananjaid230@gmail.com");
    if (!isFounder) {
      alert("Permission denied. Clearing of system audit logs is restricted to the founder admin only.");
      return;
    }
    if (!window.confirm("Are you absolutely sure you want to PERMANENTLY ERASE all system intelligence audit trail telemetry logs? This cannot be undone.")) {
      return;
    }
    try {
      const snapshot = await getDocs(collection(db, "collab_logs"));
      const promises = snapshot.docs.map(docSnap => deleteDoc(doc(db, "collab_logs", docSnap.id)));
      await Promise.all(promises);
      alert("All system audit trail telemetry logs have been successfully cleared.");
    } catch (err) {
      console.error("Error clearing logs:", err);
      alert("Failed to clear audit logs.");
    }
  };

  const handleUnbanUser = async (userId: string, email: string) => {
    const currentUser = users.find(u => u.id === currentUserId);
    const isFounder = currentUser?.email === (ownerConfig?.founderEmail || "dhananjaid230@gmail.com");
    if (!isFounder) {
      alert("Permission denied. Unbanning is restricted to the founder admin only.");
      return;
    }

    if (!window.confirm(`Are you sure you want to lift the suspension and restore the student profile for: ${email}?`)) {
      return;
    }

    try {
      const response = await fetch("/api/moderation/unban-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userId,
          email,
          adminEmail: currentUser?.email || "dhananjaid230@gmail.com"
        })
      });

      const data = await safeFetchJson(response);
      alert("Success! Suspension rescinded and profile restored successfully.");
    } catch (err: any) {
      console.error("Error unbanning user:", err);
      alert(err.message || "An error occurred while unbanning the user.");
    }
  };

  // Filters
  const filteredUsers = users.filter(u => {
    const name = String(u?.name || "");
    const email = String(u?.email || "");
    const institution = String(u?.institution || "");
    const college = String(u?.college || "");
    const dept = String(u?.department || u?.major || "");
    const skills = Array.isArray(u?.skills) ? u.skills.join(", ") : "";
    const search = String(userSearch || "").toLowerCase();
    return (
      name.toLowerCase().includes(search) ||
      email.toLowerCase().includes(search) ||
      institution.toLowerCase().includes(search) ||
      college.toLowerCase().includes(search) ||
      dept.toLowerCase().includes(search) ||
      skills.toLowerCase().includes(search)
    );
  });

  const filteredProjects = projects.filter(p => {
    const title = String(p?.title || "");
    const category = String(p?.category || "");
    const creatorName = String(p?.creatorName || "");
    const search = String(projectSearch || "");
    return (
      title.toLowerCase().includes(search.toLowerCase()) ||
      category.toLowerCase().includes(search.toLowerCase()) ||
      creatorName.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div id="founder-dashboard-wrapper" className="min-h-screen bg-[#060305] text-rose-100 font-sans p-4 md:p-8 relative selection:bg-rose-500/30 selection:text-rose-300">
      
      {/* Top Left Back option */}
      {onBackToUser && (
        <div className="mb-6">
          <button
            onClick={onBackToUser}
            className="inline-flex items-center gap-2 text-xs font-mono font-bold text-rose-400 hover:text-rose-300 transition-colors border border-rose-500/20 bg-rose-950/40 px-4 py-2 rounded-xl cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← BACK TO STUDENT HUB</span>
          </button>
        </div>
      )}

      {/* Visual background crimson glow overlay */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-rose-950/20 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-red-950/20 blur-[120px] rounded-full pointer-events-none" />

      {/* Founder Command Header */}
      <header className="border-b border-rose-950/30 pb-6 mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-rose-950/40 border border-rose-500/30 rounded-2xl text-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.15)] animate-pulse">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-white font-mono">FOUNDER ADMIN PORTAL</h1>
              <span className="text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/40 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-widest animate-pulse">SUPREME ROOT</span>
            </div>
            <p className="text-xs text-rose-400/80 font-mono mt-0.5">Campus Database Control & Live Stream Telemetry</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onLogOut}
            className="bg-rose-950/40 border border-rose-500/30 hover:bg-rose-900/50 hover:border-rose-400/50 text-rose-300 hover:text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all duration-200 cursor-pointer shadow-[0_0_10px_rgba(244,63,94,0.05)]"
          >
            TERMINATE SESSION
          </button>
        </div>
      </header>

      {/* Tabs Menu */}
      <div className="flex gap-2 overflow-x-auto border-b border-rose-950/20 pb-4 mb-8 font-mono text-xs">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "overview"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Database className="w-4 h-4" />
          Platform Overview
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "users"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Users className="w-4 h-4" />
          User Moderation ({users.length})
        </button>
        <button
          onClick={() => setActiveTab("projects")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "projects"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Folder className="w-4 h-4" />
          Project Control ({projects.length})
        </button>
        <button
          onClick={() => setActiveTab("logs")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "logs"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Activity className="w-4 h-4" />
          Audit Log Stream ({logs.length})
        </button>
        <button
          onClick={() => setActiveTab("security")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "security"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Shield className="w-4 h-4" />
          AI Cyber Sandbox
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "settings"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Lock className="w-4 h-4" />
          Change Owner Settings
        </button>
        <button
          onClick={() => setActiveTab("emergency")}
          className={`px-4 py-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === "emergency"
              ? "bg-rose-950/40 border-rose-500/40 text-white font-bold"
              : "border-transparent text-rose-400 hover:text-white hover:bg-rose-950/10"
          }`}
        >
          <Mail className="w-4 h-4" />
          Emergency Transmissions ({emergencyMails.filter(m => m.status === 'unread').length})
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 font-mono text-rose-400">
          <Activity className="w-10 h-10 animate-spin text-rose-500 mb-3" />
          <p className="animate-pulse">STREAMING LIVE DATA FROM FIRESTORE...</p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Stats Bento Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase text-rose-400">TOTAL REGISTERED USERS</span>
                    <Users className="w-5 h-5 text-rose-500" />
                  </div>
                  <h4 className="text-3xl font-black tracking-tight text-white font-mono">{users.length}</h4>
                  <p className="text-[10px] text-rose-500 font-mono mt-1">▲ Real-time Cloud Sync</p>
                </div>

                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase text-rose-400">BOARD LISTINGS ACTIVE</span>
                    <Folder className="w-5 h-5 text-rose-500" />
                  </div>
                  <h4 className="text-3xl font-black tracking-tight text-white font-mono">{projects.length}</h4>
                  <p className="text-[10px] text-rose-500 font-mono mt-1">● Moderation Available</p>
                </div>

                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase text-rose-400">VERIFIED STUDENTS</span>
                    <Award className="w-5 h-5 text-rose-500" />
                  </div>
                  <h4 className="text-3xl font-black tracking-tight text-white font-mono">
                    {users.filter(u => u.verified).length}
                  </h4>
                  <p className="text-[10px] text-rose-500 font-mono mt-1">✓ Verified Academic Status</p>
                </div>

                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono uppercase text-rose-400">SYSTEM AUDIT EVENTS</span>
                    <Activity className="w-5 h-5 text-rose-500" />
                  </div>
                  <h4 className="text-3xl font-black tracking-tight text-white font-mono">{logs.length}</h4>
                  <p className="text-[10px] text-rose-500 font-mono mt-1">Live tracking telemetry</p>
                </div>
              </div>

              {firebaseAuthError && (
                <div id="firebase-diagnostic-alert" className="bg-amber-950/20 border border-amber-500/40 rounded-3xl p-6 text-slate-200 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 blur-3xl rounded-full pointer-events-none" />
                  <div className="flex items-start gap-4">
                    <div className="bg-amber-500/20 p-3 rounded-2xl text-amber-400">
                      <ShieldAlert className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="space-y-3 flex-1">
                      <h4 className="text-sm font-bold font-mono text-amber-300 uppercase tracking-wide">
                        ⚠️ Firebase Client Authentication Providers Disabled
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                        A client-side Firebase Auth operation threw an error code: <code className="bg-amber-500/15 px-1.5 py-0.5 rounded text-amber-400 font-mono text-[11px]">{firebaseAuthError}</code>.
                        This occurs when the authentication providers are not fully configured or active in your Firebase project. Ensure your credentials and custom token settings are fully aligned in the Firebase Console.
                      </p>
                      
                      <div className="bg-black/40 border border-white/5 rounded-2xl p-4 mt-2 space-y-2">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">
                          Step-by-Step Enablement Guide (Takes 1 Minute):
                        </span>
                        <ol className="text-xs text-slate-400 list-decimal pl-4 space-y-1">
                          <li>Go to your <a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer noopener" className="text-indigo-400 hover:underline">Firebase Console</a> and select your project.</li>
                          <li>In the left-hand navigation menu, expand <strong>Build</strong> and click <strong>Authentication</strong>.</li>
                          <li>Click on the <strong>Sign-in method</strong> tab at the top.</li>
                          <li>Click <strong>Add new provider</strong> (or edit the existing list) and enable:
                            <ul className="list-disc pl-4 mt-1 space-y-0.5">
                              <li><strong>Email/Password</strong></li>
                              <li><strong>Anonymous</strong></li>
                            </ul>
                          </li>
                          <li>Click <strong>Save</strong> to commit both providers.</li>
                        </ol>
                      </div>
                      
                      <div className="text-[10px] font-mono text-amber-400 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" /> Real-time Firestore synchronization will fully activate as soon as these providers are enabled in your console!
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic Database Action Graphs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-6 space-y-4">
                  <h4 className="text-xs font-bold font-mono text-white flex items-center gap-2 uppercase tracking-wide">
                    <Activity className="w-4 h-4 text-rose-500" />
                    Database Action Distribution
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getChartData()}>
                        <XAxis dataKey="name" stroke="#f43f5e" fontSize={9} tickLine={false} />
                        <YAxis stroke="#f43f5e" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: "#1c0a0e", borderColor: "#f43f5e", color: "#f43f5e", fontFamily: "monospace", fontSize: "10px" }} />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                          {getChartData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-rose-950/10 border border-rose-950/30 rounded-3xl p-6 space-y-4">
                  <h4 className="text-xs font-bold font-mono text-white flex items-center gap-2 uppercase tracking-wide">
                    <Database className="w-4 h-4 text-rose-500" />
                    Live Database Action Timeline
                  </h4>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={getTimelineData()}>
                        <XAxis dataKey="time" stroke="#f43f5e" fontSize={9} tickLine={false} />
                        <YAxis stroke="#f43f5e" fontSize={9} tickLine={false} />
                        <Tooltip contentStyle={{ backgroundColor: "#1c0a0e", borderColor: "#f43f5e", color: "#f43f5e", fontFamily: "monospace", fontSize: "10px" }} />
                        <Area type="monotone" dataKey="actions" stroke="#f43f5e" fill="rgba(244, 63, 94, 0.2)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Informative Security Control Center Block */}
              <div className="bg-rose-950/20 border border-rose-500/20 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Lock className="w-5 h-5 text-rose-500" />
                    FOUNDER ROOT CONTROL SYSTEM OVERRIDE
                  </h3>
                  <p className="text-xs text-rose-300">
                    As the platform founder, you have supreme authority. You can bypass academic locks, force verify student accounts, and nuke listings violating campus integrity protocols.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setActiveTab("users")} className="bg-rose-900/40 hover:bg-rose-900/60 border border-rose-500/30 text-rose-200 px-4 py-2 rounded-xl text-xs font-mono font-bold cursor-pointer transition-colors">
                    MANAGE USERS
                  </button>
                  <button onClick={() => setActiveTab("projects")} className="bg-rose-900/40 hover:bg-rose-900/60 border border-rose-500/30 text-rose-200 px-4 py-2 rounded-xl text-xs font-mono font-bold cursor-pointer transition-colors">
                    MODERATE PROJECTS
                  </button>
                </div>
              </div>

              {/* Audit Stream Preview */}
              <div className="bg-rose-950/5 border border-rose-950/30 rounded-3xl p-6 space-y-4">
                <h4 className="text-sm font-bold font-mono text-white flex items-center gap-2 uppercase tracking-wide">
                  <Activity className="w-4.5 h-4.5 text-rose-500" />
                  Recent Database Actions Stream
                </h4>
                <div className="space-y-2.5 max-h-60 overflow-y-auto">
                  {logs.slice(0, 10).map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 bg-rose-950/10 border border-rose-950/20 rounded-2xl text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping" />
                        <span className="text-rose-300 font-bold uppercase">{log.userName}</span>
                        <span className="text-rose-400">{log.text}</span>
                      </div>
                      <span className="text-[10px] text-rose-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  ))}
                  {logs.length === 0 && (
                    <div className="text-center py-6 text-rose-500 text-xs">No audit logs logged in current database context yet.</div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* USER MODERATION TAB */}
          {activeTab === "users" && (
            <motion.div
              key="users"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Founder Bulk Actions */}
              <div id="founder-bulk-maintenance" className="flex flex-col sm:flex-row items-center justify-between p-4 bg-rose-950/20 border border-rose-500/30 rounded-2xl gap-4 text-left">
                <div className="space-y-1">
                  <h4 className="text-white font-bold font-mono text-xs flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
                    FOUNDER BULK MAINTENANCE
                  </h4>
                  <p className="text-[11px] text-rose-300 font-sans">
                    There are <strong className="text-rose-200 font-mono font-bold text-xs">{users.filter(u => !u.verified).length}</strong> unverified student account(s) registered on the portal. Purge them to preserve academic excellence.
                  </p>
                </div>
                <button
                  id="btn-bulk-delete-unverified"
                  onClick={async () => {
                    const unverifiedUsers = users.filter(u => !u.verified);
                    if (unverifiedUsers.length === 0) {
                      alert("There are no unverified student accounts to delete.");
                      return;
                    }
                    if (!window.confirm(`Are you absolutely sure you want to PERMANENTLY BULK DELETE ALL ${unverifiedUsers.length} UNVERIFIED STUDENT ACCOUNTS? This operation is completely irreversible and will nuke their profiles from the database.`)) {
                      return;
                    }
                    if (!window.confirm("FINAL CONFIRMATION: Type 'NUKE' to execute database purge of all unverified accounts.")) {
                      return;
                    }
                    try {
                      setLoading(true);
                      const targetIds = unverifiedUsers
                        .filter(u => u.id !== currentUserId)
                        .map(u => u.id);

                      if (targetIds.length === 0) {
                        alert("No other unverified student accounts to delete.");
                        setLoading(false);
                        return;
                      }

                      const response = await fetch("/api/admin/bulk-delete-unverified", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                          adminEmail: "dhananjaid230@gmail.com",
                          userIds: targetIds
                        })
                      });

                      const data = await safeFetchJson(response);
                      if (data && data.success) {
                        alert(`Successfully purged ${data.deletedCount} unverified student account(s) from the database via secure server.`);
                      } else {
                        throw new Error("Failed secure bulk purge");
                      }
                    } catch (err: any) {
                      console.error("Bulk delete error:", err);
                      alert(`Failed during bulk deletion process: ${err.message}`);
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-mono font-bold text-[11px] px-4 py-2.5 rounded-xl cursor-pointer transition-colors shadow-md flex items-center gap-1.5 shrink-0 hover:scale-[1.01]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  BULK DELETE ALL UNVERIFIED ACCOUNTS
                </button>
              </div>

              <div className="flex items-center gap-4 bg-rose-950/10 border border-rose-950/30 rounded-2xl p-3">
                <Search className="w-4 h-4 text-rose-400 ml-2" />
                <input
                  type="text"
                  placeholder="Search registered students by name, email, or institution..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="flex-1 bg-transparent border-none text-rose-100 placeholder-rose-500/70 text-sm focus:outline-none focus:ring-0"
                />
              </div>

              <div className="overflow-x-auto bg-rose-950/5 border border-rose-950/30 rounded-3xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-rose-950/20 bg-rose-950/20 text-rose-400 font-mono uppercase tracking-wider text-[10px]">
                      <th className="p-4">Student Profile</th>
                      <th className="p-4">Email Address</th>
                      <th className="p-4">Phone (Founder Only)</th>
                      <th className="p-4">Institution & Role</th>
                      <th className="p-4">Verification State</th>
                      <th className="p-4 text-right">Moderator Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="border-b border-rose-950/10 hover:bg-rose-950/10 transition-colors">
                        <td className="p-4 flex items-center gap-3">
                          <img
                            src={u.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80"}
                            alt={u.name}
                            className="w-8 h-8 rounded-full border border-rose-500/20 object-cover"
                          />
                          <div>
                            <span className="font-bold text-white block">{u.name}</span>
                            <span className="text-[10px] font-mono text-rose-400">{u.place || "City Not Set"}</span>
                          </div>
                        </td>
                        <td className="p-4 font-mono text-rose-300">{u.email}</td>
                        <td className="p-4 font-mono text-amber-300 font-bold">
                          {u.phoneNumber || u.phone || "Not Set"}
                        </td>
                        <td className="p-4">
                          <span className="text-white font-medium block">{u.role}</span>
                          <span className="text-[10px] text-rose-400 font-mono block">{u.institution}</span>
                        </td>
                        <td className="p-4 space-y-1.5">
                          {u.banned && (
                            <span className="inline-flex items-center gap-1 bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-1 rounded font-mono font-bold uppercase tracking-wide text-[9px] block max-w-max">
                              <ShieldAlert className="w-3 h-3 animate-pulse text-rose-500" /> BANNED
                            </span>
                          )}
                          <div>
                            {u.verified ? (
                              <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-green-400 border border-green-500/30 px-2 py-1 rounded font-mono font-bold uppercase tracking-wide">
                                <CheckCircle className="w-3.5 h-3.5" /> VERIFIED
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-1 rounded font-mono font-bold uppercase tracking-wide">
                                <AlertTriangle className="w-3.5 h-3.5" /> UNVERIFIED
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <button
                            onClick={() => setSelectedDossierUser(u)}
                            className="px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 hover:text-indigo-300 inline-flex items-center align-middle"
                            title="View Student Dossier"
                          >
                            DOSSIER
                          </button>
                          {u.banned ? (
                            <button
                              onClick={() => handleUnbanUser(u.id, u.email)}
                              className="px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer bg-teal-500/20 hover:bg-teal-500/35 border border-teal-500/30 text-teal-400 hover:text-white"
                            >
                              UNBAN & RESTORE
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleVerification(u.id, u.verified)}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                                u.verified
                                  ? "bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400"
                                  : "bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-green-400"
                              }`}
                            >
                              {u.verified ? "REVOKE VERIFICATION" : "FORCE VERIFY"}
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            disabled={u.id === currentUserId}
                            className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 p-2 rounded-lg cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed inline-flex items-center align-middle"
                            title="Nuke Profile"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr key="no-matching-students">
                        <td colSpan={5} className="p-8 text-center text-rose-500 font-mono">No matching student accounts found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* PROJECT CONTROL TAB */}
          {activeTab === "projects" && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center gap-4 bg-rose-950/10 border border-rose-950/30 rounded-2xl p-3">
                <Search className="w-4 h-4 text-rose-400 ml-2" />
                <input
                  type="text"
                  placeholder="Search project listings by title, category, or owner name..."
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  className="flex-1 bg-transparent border-none text-rose-100 placeholder-rose-500/70 text-sm focus:outline-none focus:ring-0"
                />
              </div>

              <div className="grid grid-cols-1 gap-4">
                {filteredProjects.map((proj) => (
                  <div key={proj.id} className="bg-rose-950/5 border border-rose-950/30 rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-left">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider">{proj.category}</span>
                        <h4 className="font-bold text-white text-base leading-snug">{proj.title}</h4>
                      </div>
                      <p className="text-xs text-rose-300 leading-relaxed max-w-2xl">{proj.description}</p>
                      <div className="flex items-center gap-4 text-[10px] font-mono text-rose-400">
                        <span>LAUNCHED BY: <strong className="text-white">{proj.creatorName}</strong></span>
                        <span>ROSTER SIZE: <strong className="text-white">{proj.teamSize} / {proj.maxTeamSize}</strong></span>
                        <span>STATUS: <strong className="text-white uppercase">{proj.status}</strong></span>
                      </div>
                    </div>

                    <div className="flex gap-2 shrink-0 justify-end">
                      <button
                        onClick={() => handleDeleteProject(proj.id, proj.title)}
                        className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 p-3 rounded-xl cursor-pointer transition-colors flex items-center gap-2 text-xs font-mono font-bold uppercase"
                        title="Moderate / Delete Listing"
                      >
                        <Trash2 className="w-4 h-4" />
                        Nuke Listing
                      </button>
                    </div>
                  </div>
                ))}
                {filteredProjects.length === 0 && (
                  <div className="text-center py-12 bg-rose-950/5 border border-rose-950/30 rounded-3xl text-rose-500 font-mono text-xs">
                    No active collaborative project listings found matching the search criteria.
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* AUDIT LOG TAB */}
          {activeTab === "logs" && (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="bg-rose-950/5 border border-rose-950/30 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-rose-950/20 pb-3 flex-wrap gap-2">
                  <h4 className="font-bold font-mono text-white flex items-center gap-2">
                    <Activity className="w-4.5 h-4.5 text-rose-500" />
                    SYSTEM INTELLIGENCE AUDIT TRAIL TELEMETRY
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2.5 py-0.5 rounded font-mono">REAL-TIME</span>
                    <button
                      onClick={handleClearLogs}
                      className="text-[10px] bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 text-rose-300 hover:text-white font-bold px-2.5 py-1 rounded-lg font-mono flex items-center gap-1.5 cursor-pointer transition-all duration-200"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>CLEAR ALL TELEMETRY LOGS</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {logs.map((log) => (
                    <div key={log.id} className="p-3.5 bg-rose-950/10 border border-rose-950/20 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <div className="w-2 h-2 rounded-full bg-rose-500" />
                        <span className="text-white font-bold uppercase">{log.userName}</span>
                        <span className="text-rose-300">{log.text}</span>
                        {log.projectId && log.projectId !== "global" && (
                          <span className="text-[10px] text-rose-500 border border-rose-950/40 px-2 py-0.5 rounded">PID: {log.projectId.slice(0, 8)}...</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        {log.type === "critical-ban" && log.bannedUserId && log.bannedUserEmail && (
                          <button
                            onClick={async () => {
                              await handleUnbanUser(log.bannedUserId!, log.bannedUserEmail!);
                              await handleDeleteLog(log.id);
                            }}
                            className="text-[9px] bg-teal-500/10 hover:bg-teal-500/25 border border-teal-500/20 text-teal-400 font-mono font-bold px-2.5 py-1 rounded transition-colors cursor-pointer"
                            title="Rescind Ban and Restore User Account"
                          >
                            RESCIND BAN & RESTORE
                          </button>
                        )}
                        <div className="text-[10px] text-rose-500 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1 hover:bg-rose-500/20 rounded text-rose-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Erase Log Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {logs.length === 0 && (
                    <div className="text-center py-12 text-rose-500 text-xs font-mono">No live telemetry records available yet in current cloud shard.</div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* SECURITY SANDBOX TAB */}
          {activeTab === "security" && (
            <motion.div
              key="security"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="bg-rose-950/5 border border-rose-950/30 rounded-3xl p-6">
                <div className="border-b border-rose-950/20 pb-3 mb-6">
                  <h4 className="font-bold font-mono text-white flex items-center gap-2">
                    <Shield className="w-4.5 h-4.5 text-rose-500" />
                    AI CYBER SHIELD - ROOT DEVIATION SANDBOX
                  </h4>
                  <p className="text-xs text-rose-300 mt-1">This console is strictly restricted to authenticated system owners.</p>
                </div>
                <SecuritySandbox onSimulateError={onSimulateError} />
              </div>
            </motion.div>
          )}

          {/* CHANGE OWNER / PASSWORD SETTINGS TAB */}
          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-[#0f070b] border border-rose-500/20 rounded-3xl p-6 md:p-8 max-w-2xl mx-auto space-y-6 text-left shadow-2xl relative">
                <div className="absolute top-4 right-4 text-rose-500/20">
                  <Lock className="w-16 h-16" />
                </div>

                <div className="border-b border-rose-950/30 pb-4">
                  <h3 className="text-lg font-mono font-bold text-white flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-rose-500" />
                    CHANGE SYSTEM OWNER & ROOT CREDENTIALS
                  </h3>
                  <p className="text-xs text-rose-400 mt-1">
                    Transfer system ownership, update root email addresses, or reset the 4-digit PIN bypass key. All modifications take effect globally in real-time.
                  </p>
                </div>

                {settingsSuccess && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl p-4 text-xs font-mono font-bold flex items-center gap-2 animate-pulse uppercase">
                    <Check className="w-4 h-4" />
                    {settingsSuccess}
                  </div>
                )}

                <form onSubmit={handleSaveSettings} className="space-y-4 font-mono text-xs">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-rose-400 uppercase tracking-wider block">Owner Full Name</label>
                      <input
                        type="text"
                        value={editOwnerName}
                        onChange={(e) => setEditOwnerName(e.target.value)}
                        placeholder="e.g. Dhananjai Dev"
                        className="w-full bg-black/60 border border-rose-950/40 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-rose-500 transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-rose-400 uppercase tracking-wider block">Owner Root Email Address</label>
                      <input
                        type="email"
                        value={editOwnerEmail}
                        onChange={(e) => setEditOwnerEmail(e.target.value)}
                        placeholder="e.g. dhananjaid230@gmail.com"
                        className="w-full bg-black/60 border border-rose-950/40 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-rose-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-rose-400 uppercase tracking-wider block">4-Digit Security Bypass PIN</label>
                      <input
                        type="password"
                        maxLength={4}
                        value={editPin}
                        onChange={(e) => setEditPin(e.target.value)}
                        placeholder="••••"
                        className="w-full bg-black/60 border border-rose-950/40 rounded-xl px-4 py-2.5 text-white text-base font-bold tracking-widest focus:outline-none focus:border-rose-500 transition-colors"
                      />
                      <span className="text-[9px] text-rose-500/70 block uppercase leading-snug">Note: This PIN acts as the physical/digital root gate key (default is 1983).</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-rose-400 uppercase tracking-wider block">New Secure Password (Optional)</label>
                      <input
                        type="password"
                        value={editOwnerPassword}
                        onChange={(e) => setEditOwnerPassword(e.target.value)}
                        placeholder="Leave blank to keep current"
                        className="w-full bg-black/60 border border-rose-950/40 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-rose-500 transition-colors"
                      />
                      <span className="text-[9px] text-rose-500/70 block uppercase leading-snug">Note: Used for secure server-side login.</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-rose-950/30 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="bg-rose-700 hover:bg-rose-600 disabled:opacity-50 text-white font-mono font-bold px-6 py-2.5 rounded-xl cursor-pointer transition-colors shadow-lg shadow-rose-950/40 uppercase tracking-wider flex items-center gap-2 text-[10px]"
                    >
                      {savingSettings ? "SAVING..." : "COMMIT ROOT CHANGES"}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* EMERGENCY COMMUNICATIONS TAB */}
          {activeTab === "emergency" && (
            <motion.div
              key="emergency"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6 text-left"
            >
              <div className="bg-rose-950/5 border border-rose-950/30 rounded-3xl p-6">
                <div className="border-b border-rose-950/20 pb-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-mono font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                      <ShieldAlert className="w-5 h-5 text-rose-500" />
                      EMERGENCY DISPATCHES SECURE VAULT
                    </h3>
                    <p className="text-xs text-rose-300 mt-1">
                      Direct, high-priority emergency user transmissions dispatched to founder inbox (dhananjaid230@gmail.com).
                    </p>
                  </div>
                  <div className="text-xs font-mono text-rose-400/80 bg-rose-950/30 border border-rose-950/50 rounded-xl px-4 py-2 shrink-0">
                    Pending Urgent Alerts: <span className="font-bold text-white text-sm">{emergencyMails.filter(m => m.status === 'unread').length}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  {emergencyMails.map((mail) => {
                    const isUnread = mail.status === "unread";
                    const isCritical = mail.priority === "emergency" || mail.priority === "high";

                    return (
                      <div
                        key={mail.id}
                        className={`border rounded-2xl p-5 transition-all ${
                          isUnread
                            ? isCritical
                              ? "bg-red-950/20 border-red-500/40 shadow-md shadow-red-950/10"
                              : "bg-rose-950/10 border-rose-500/30"
                            : "bg-black/20 border-rose-950/20 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-rose-950/10 pb-3 mb-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold font-mono text-white tracking-wide">
                                {mail.subject}
                              </span>
                              <span
                                className={`text-[9px] font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                                  mail.priority === "emergency"
                                    ? "bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse"
                                    : mail.priority === "high"
                                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/35"
                                    : mail.priority === "medium"
                                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/35"
                                    : "bg-slate-500/20 text-slate-400 border border-slate-500/35"
                                }`}
                              >
                                {mail.priority}
                              </span>
                              {isUnread && (
                                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider animate-pulse">
                                  NEW
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-4 text-[10px] font-mono text-rose-350/70 mt-1 flex-wrap">
                              <span>From: <strong className="text-white font-bold">{mail.senderName}</strong> ({mail.senderEmail})</span>
                              {mail.senderPhone && (
                                <span>Phone: <strong className="text-rose-300">{mail.senderPhone}</strong></span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-rose-500/60 shrink-0">
                            {new Date(mail.createdAt).toLocaleString()}
                          </span>
                        </div>

                        <div className="text-xs font-sans text-slate-300 leading-relaxed bg-black/30 rounded-xl p-3.5 border border-rose-950/15 whitespace-pre-wrap">
                          {mail.message}
                        </div>

                        <div className="flex justify-end items-center gap-2 mt-4 pt-3 border-t border-rose-950/10">
                          <button
                            onClick={() => handleToggleEmergencyStatus(mail.id, mail.status)}
                            className={`px-3 py-1.5 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                              isUnread
                                ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-950/40"
                                : "bg-rose-950/10 border-rose-950/30 text-rose-400 hover:bg-rose-950/20"
                            }`}
                          >
                            {isUnread ? "MARK RECEIVED / PROCESSED" : "MARK AS UNREAD"}
                          </button>
                          <button
                            onClick={() => handleDeleteEmergencyMail(mail.id)}
                            className="px-3 py-1.5 bg-red-950/20 hover:bg-red-900/30 border border-red-500/30 hover:border-red-500/50 text-red-400 rounded-lg transition-all cursor-pointer text-[10px] font-mono font-bold flex items-center gap-1.5"
                            title="Delete this emergency mail"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>DELETE DISPATCH</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {emergencyMails.length === 0 && (
                    <div className="text-center py-12 bg-black/10 border border-rose-950/10 rounded-2xl text-rose-500 text-xs font-mono">
                      No urgent emergency transmissions received in current secure vault context.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Control Footer */}
      <footer className="mt-12 border-t border-rose-950/30 pt-6 text-center text-[10px] font-mono text-rose-500/70">
        <p>FOUNDER ROOT ACCESS OVERLAY OPERATION &bull; LIVE SHA-512 SECURE SESSION</p>
        <p className="mt-1">All monitoring telemetry complies with scholastic data protection and academic security standards.</p>
      </footer>

      {/* Student Dossier Modal */}
      <AnimatePresence>
        {selectedDossierUser && (
          <div
            id="student-dossier-overlay"
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              id="student-dossier-modal"
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              className="bg-zinc-950/90 border border-rose-500/30 w-full max-w-lg rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden font-sans text-left"
            >
              {/* Visual Glows */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-3xl rounded-full" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-rose-500/5 blur-3xl rounded-full" />

              <div className="flex items-center justify-between border-b border-white/10 pb-4 relative z-10">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-sm font-black text-white font-mono uppercase tracking-wider">STUDENT PROFILE DOSSIER</h3>
                </div>
                <button
                  onClick={() => setSelectedDossierUser(null)}
                  className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer transition-colors"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col items-center text-center space-y-3 pb-2 relative z-10 border-b border-white/5">
                <img
                  src={selectedDossierUser.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80"}
                  alt=""
                  className="w-20 h-20 rounded-full object-cover border-2 border-indigo-500/30 shadow-lg shadow-indigo-950/40"
                />
                <div>
                  <h4 className="text-lg font-bold text-white font-sans">{selectedDossierUser.name}</h4>
                  <span className="text-xs bg-indigo-500/10 text-indigo-300 font-mono border border-indigo-500/20 px-2 py-0.5 rounded-full mt-1.5 inline-block">
                    {selectedDossierUser.role || "Scholar Student"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono relative z-10">
                {/* Left Column: Core Contact details */}
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">EMAIL ADDRESS</span>
                    <div className="flex items-center gap-2 text-slate-350">
                      <Mail className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-200 select-all font-mono">{selectedDossierUser.email}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">PHONE NUMBER</span>
                    <div className="flex items-center gap-2 text-slate-350 font-mono">
                      <Database className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-amber-300 select-all font-bold">{selectedDossierUser.phoneNumber || selectedDossierUser.contact || "NOT REGISTERED"}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">COLLEGE / INSTITUTION</span>
                    <div className="flex items-center gap-2 text-slate-350">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-200 font-sans">{selectedDossierUser.college || selectedDossierUser.institution || "NOT SPECIFIED"}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">DEPARTMENT / MAJOR</span>
                    <div className="flex items-center gap-2 text-slate-350">
                      <Folder className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-200 font-sans">{(selectedDossierUser as any).department || (selectedDossierUser as any).major || "NOT SPECIFIED"}</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Status and timeline */}
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">YEAR OF STUDY</span>
                    <div className="flex items-center gap-2 text-slate-350 font-bold">
                      <Award className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-200 font-sans">{(selectedDossierUser as any).year || "Not set"}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">ACCOUNT CREATION DATE</span>
                    <div className="flex items-center gap-2 text-slate-350">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-300">
                        {selectedDossierUser.createdAt 
                          ? new Date(selectedDossierUser.createdAt.seconds ? selectedDossierUser.createdAt.seconds * 1000 : selectedDossierUser.createdAt).toLocaleDateString() 
                          : "N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">LAST ACTIVE LOGIN</span>
                    <div className="flex items-center gap-2 text-slate-350">
                      <Activity className="w-3.5 h-3.5 text-indigo-400" />
                      <span className="text-slate-300 font-mono">
                        {selectedDossierUser.lastActive 
                          ? new Date(selectedDossierUser.lastActive.seconds ? selectedDossierUser.lastActive.seconds * 1000 : selectedDossierUser.lastActive).toLocaleDateString() 
                          : "N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] text-slate-500 uppercase tracking-widest block">USER STATUS</span>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {selectedDossierUser.banned ? (
                        <span className="bg-rose-500/25 text-rose-400 border border-rose-500/35 px-2 py-0.5 rounded font-bold text-[10px]">BANNED</span>
                      ) : (
                        <span className="bg-emerald-500/25 text-emerald-400 border border-emerald-500/35 px-2 py-0.5 rounded font-bold text-[10px]">ACTIVE</span>
                      )}
                      {selectedDossierUser.verified ? (
                        <span className="bg-teal-500/25 text-teal-400 border border-teal-500/35 px-2 py-0.5 rounded font-bold text-[10px]">VERIFIED</span>
                      ) : (
                        <span className="bg-amber-500/25 text-amber-400 border border-amber-500/35 px-2 py-0.5 rounded font-bold text-[10px]">UNVERIFIED</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 relative z-10 border-t border-white/5 pt-4">
                <span className="text-[9px] text-slate-500 font-mono uppercase tracking-widest block">TECHNICAL SKILLS AND REPERTOIRE</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedDossierUser.skills && selectedDossierUser.skills.map((s, i) => (
                    <span key={i} className="text-[9px] font-mono bg-white/5 text-slate-350 px-2.5 py-1 rounded border border-white/5">
                      {s}
                    </span>
                  ))}
                  {(!selectedDossierUser.skills || selectedDossierUser.skills.length === 0) && (
                    <span className="text-xs text-slate-500 font-mono">No registered skills.</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10 relative z-10">
                <button
                  onClick={() => setSelectedDossierUser(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-slate-350 hover:text-white text-xs font-mono cursor-pointer transition-colors"
                >
                  CLOSE DOSSIER
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
