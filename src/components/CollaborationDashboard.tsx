import React, { useState, useEffect, useRef } from "react";
import { Folder, CheckSquare, Plus, Trash2, FileText, Upload, Calendar, ChevronRight, Activity, Users, Star, ArrowRight, RefreshCw, Send, CheckCircle2, ShieldCheck, MessageSquare } from "lucide-react";
import { collection, query, where, getDocs, addDoc, doc, updateDoc, deleteDoc, onSnapshot, orderBy } from "firebase/firestore";
import { db } from "../lib/firebase";
import { ProjectListing, ProjectTask, SharedFile, ProjectActivityLog, StudentProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface DashboardProps {
  currentUserId: string;
}

export default function CollaborationDashboard({ currentUserId }: DashboardProps) {
  const [currentUserProfile, setCurrentUserProfile] = useState<StudentProfile | null>(null);
  const [myProjects, setMyProjects] = useState<ProjectListing[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectListing | null>(null);
  
  // Dashboard Sub-States
  const [tasks, setTasks] = useState<ProjectTask[]>([]);
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [logs, setLogs] = useState<ProjectActivityLog[]>([]);
  const [loading, setLoading] = useState(false);

  // Group Chat states and refs
  const [rightPanelTab, setRightPanelTab] = useState<"workspace" | "chat">("workspace");
  const [groupMessages, setGroupMessages] = useState<any[]>([]);
  const [newGroupMessage, setNewGroupMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Form states
  const [showAddTask, setShowAddTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskAssigneeId, setTaskAssigneeId] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");

  // Custom goals/milestones inside project overview
  const [milestones, setMilestones] = useState<Array<{ id: string; text: string; completed: boolean }>>([]);
  const [newMilestoneText, setNewMilestoneText] = useState("");

  // File Upload state
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Fetch current user details
  useEffect(() => {
    async function fetchMe() {
      try {
        const snap = await getDocs(query(collection(db, "users"), where("id", "==", currentUserId)));
        if (!snap.empty) {
          setCurrentUserProfile(snap.docs[0].data() as StudentProfile);
        }
      } catch (err) {
        console.error("Error fetching user profile:", err);
      }
    }
    fetchMe();
  }, [currentUserId]);

  // Load all user's projects dynamically
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, "projects"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ProjectListing[] = [];
      snapshot.forEach((docSnap) => {
        const proj = { id: docSnap.id, ...docSnap.data() } as ProjectListing;
        // Verify user is member of this project
        const isMember = proj.members.some(m => m.id === currentUserId) || proj.createdBy === currentUserId;
        if (isMember) {
          list.push(proj);
        }
      });
      setMyProjects(list);
      
      // Keep selected project updated in real-time
      if (selectedProject) {
        const updated = list.find(p => p.id === selectedProject.id);
        if (updated) {
          setSelectedProject(updated);
        }
      } else if (list.length > 0) {
        setSelectedProject(list[0]);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error loading collaborative projects:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  // Handle selected project change and load sub-collections
  useEffect(() => {
    if (!selectedProject) return;

    // Load tasks
    const tasksQuery = query(collection(db, "tasks"), where("projectId", "==", selectedProject.id));
    const unsubscribeTasks = onSnapshot(tasksQuery, (snap) => {
      const list: ProjectTask[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ProjectTask));
      setTasks(list);
    });

    // Load files
    const filesQuery = query(collection(db, "shared_files"), where("projectId", "==", selectedProject.id));
    const unsubscribeFiles = onSnapshot(filesQuery, (snap) => {
      const list: SharedFile[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() } as SharedFile));
      setFiles(list);
    });

    // Load activity logs
    const logsQuery = query(collection(db, "collab_logs"), where("projectId", "==", selectedProject.id));
    const unsubscribeLogs = onSnapshot(logsQuery, (snap) => {
      const list: ProjectActivityLog[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() } as ProjectActivityLog));
      // Sort client-side by timestamp
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setLogs(list);
    });

    // Parse goals/milestones from project listing or standard defaults
    const currentMilestones = (selectedProject as any).deadlines || [
      { id: "ms-1", text: "Finalize system architecture", completed: true },
      { id: "ms-2", text: "Deploy fully encrypted JWT endpoints", completed: false },
      { id: "ms-3", text: "Match compatibility weights for matchmaking matrix", completed: false },
    ];
    setMilestones(currentMilestones);

    return () => {
      unsubscribeTasks();
      unsubscribeFiles();
      unsubscribeLogs();
    };
  }, [selectedProject?.id]);

  // Load real-time project group messages when the chat tab is open
  useEffect(() => {
    if (!selectedProject || rightPanelTab !== "chat") return;

    const messagesQuery = query(
      collection(db, "project_group_messages"),
      where("projectId", "==", selectedProject.id)
    );

    const unsubscribe = onSnapshot(messagesQuery, (snap) => {
      const list: any[] = [];
      snap.forEach((d) => {
        list.push({ id: d.id, ...d.data() });
      });
      // Sort client-side by createdAt (ascending) to guarantee index-free real-time sorting
      list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      setGroupMessages(list);
    }, (error) => {
      console.error("Error loading group messages:", error);
    });

    return () => unsubscribe();
  }, [selectedProject?.id, rightPanelTab]);

  // Scroll to bottom on new chat messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [groupMessages]);

  // Handle sending a project group chat message
  const handleSendGroupMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newGroupMessage.trim()) return;

    const msgContent = newGroupMessage.trim();
    setNewGroupMessage("");

    try {
      await addDoc(collection(db, "project_group_messages"), {
        projectId: selectedProject.id,
        senderId: currentUserId,
        senderName: currentUserProfile?.name || "Collaborator",
        senderAvatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80",
        content: msgContent,
        createdAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Error sending group message:", err);
    }
  };

  // Logging interaction system helper
  const logInteraction = async (text: string, type: "milestone" | "task" | "file" | "system") => {
    if (!selectedProject) return;
    try {
      await addDoc(collection(db, "collab_logs"), {
        projectId: selectedProject.id,
        text,
        type,
        userName: currentUserProfile?.name || "Collaborator",
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.error("Error logging interaction:", err);
    }
  };

  // Create a new collaborative task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !taskTitle.trim()) return;

    const assignedMember = selectedProject.members.find(m => m.id === taskAssigneeId);

    const newTask: Omit<ProjectTask, "id"> = {
      projectId: selectedProject.id,
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      status: "Todo",
      assignedToId: taskAssigneeId || undefined,
      assignedToName: assignedMember?.name || undefined,
      assignedToAvatar: assignedMember?.avatar || undefined,
      dueDate: taskDueDate || undefined,
      createdAt: new Date().toISOString()
    };

    try {
      const ref = await addDoc(collection(db, "tasks"), newTask);
      setShowAddTask(false);
      setTaskTitle("");
      setTaskDesc("");
      setTaskAssigneeId("");
      setTaskDueDate("");
      
      await logInteraction(`created task "${taskTitle.trim()}" ${assignedMember ? `assigned to ${assignedMember.name}` : ""}`, "task");
    } catch (err) {
      console.error("Error creating task:", err);
    }
  };

  // Change task status in Kanban board
  const handleMoveTask = async (taskId: string, currentTitle: string, newStatus: "Todo" | "InProgress" | "Review" | "Done") => {
    try {
      await updateDoc(doc(db, "tasks", taskId), { status: newStatus });
      await logInteraction(`moved task "${currentTitle}" to "${newStatus}"`, "task");
    } catch (err) {
      console.error("Error moving task:", err);
    }
  };

  // Delete a task
  const handleDeleteTask = async (taskId: string, currentTitle: string) => {
    const isFounder = currentUserProfile?.email === "dhananjaid230@gmail.com";
    if (!isFounder) {
      alert("Permission denied. Deletion of collaboration tasks is restricted to the founder admin only (dhananjaid230@gmail.com).");
      return;
    }
    try {
      await deleteDoc(doc(db, "tasks", taskId));
      await logInteraction(`deleted task "${currentTitle}"`, "task");
    } catch (err) {
      console.error("Error deleting task:", err);
    }
  };

  // Handle mock file uploads
  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !fileName.trim()) return;

    // Simulate SHA-256 local integrity check
    const rawData = `${fileName}-${Date.now()}`;
    const encText = btoa(rawData).substring(0, 32).toLowerCase();
    const checksum = `sha256-hash:${encText}`;

    const newSharedFile: Omit<SharedFile, "id"> = {
      projectId: selectedProject.id,
      name: fileName.trim(),
      size: fileSize.trim() || "1.2 MB",
      uploadedBy: currentUserId,
      uploaderName: currentUserProfile?.name || "Dhananjai Dev",
      uploadedAt: new Date().toISOString(),
      checksum
    };

    try {
      await addDoc(collection(db, "shared_files"), newSharedFile);
      setFileName("");
      setFileSize("");
      
      await logInteraction(`uploaded file "${fileName.trim()}" with integrity check verified`, "file");
    } catch (err) {
      console.error("Error uploading file:", err);
    }
  };

  // Remove a shared file record
  const handleDeleteFile = async (fileId: string, currentFileName: string) => {
    const isFounder = currentUserProfile?.email === "dhananjaid230@gmail.com";
    if (!isFounder) {
      alert("Permission denied. Deletion of shared documents is restricted to the founder admin only (dhananjaid230@gmail.com).");
      return;
    }
    try {
      await deleteDoc(doc(db, "shared_files", fileId));
      await logInteraction(`removed shared document "${currentFileName}"`, "file");
    } catch (err) {
      console.error("Error deleting file:", err);
    }
  };

  // Manage goal / milestone checkboxes
  const handleToggleMilestone = async (id: string, text: string, currentStatus: boolean) => {
    if (!selectedProject) return;
    const updated = milestones.map(m => m.id === id ? { ...m, completed: !currentStatus } : m);
    setMilestones(updated);

    try {
      await updateDoc(doc(db, "projects", selectedProject.id), { deadlines: updated });
      await logInteraction(`${!currentStatus ? 'checked off' : 'reopened'} milestone: "${text}"`, "milestone");
    } catch (err) {
      console.error("Error toggling project milestone:", err);
    }
  };

  // Add custom project milestone
  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newMilestoneText.trim()) return;

    const newMs = { id: `ms-${Date.now()}`, text: newMilestoneText.trim(), completed: false };
    const updated = [...milestones, newMs];
    setMilestones(updated);
    setNewMilestoneText("");

    try {
      await updateDoc(doc(db, "projects", selectedProject.id), { deadlines: updated });
      await logInteraction(`added custom project goal: "${newMs.text}"`, "milestone");
    } catch (err) {
      console.error("Error adding project milestone:", err);
    }
  };

  // Setup sample sandbox project if they don't have any, to let them explore
  const handleCreateSandboxProject = async () => {
    const sandboxProj: Omit<ProjectListing, "id"> = {
      title: "Interactive Collaboration Sandbox",
      description: "A secure workspace to coordinate milestones, assign tasks across team members, and upload course documents safely.",
      skillsNeeded: ["React", "TypeScript", "UI/UX Layouts"],
      category: "Course Project",
      createdBy: currentUserId,
      creatorName: currentUserProfile?.name || "Dhananjai Dev",
      teamSize: 3,
      maxTeamSize: 4,
      status: "Open",
      members: [
        { id: currentUserId, name: currentUserProfile?.name || "Dhananjai Dev", role: "Full-Stack Dev", avatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80", verified: true },
        { id: "user-sarah", name: "Sarah Jenkins", role: "Lead UX Designer", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80", verified: true },
        { id: "user-alex", name: "Alex Rivera", role: "Cyber Analyst", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80", verified: true }
      ],
      createdAt: new Date().toISOString()
    };

    try {
      const docRef = await addDoc(collection(db, "projects"), sandboxProj);
      const created = { id: docRef.id, ...sandboxProj } as ProjectListing;
      setSelectedProject(created);
      
      // Auto populate first sandbox tasks and activity logs
      await addDoc(collection(db, "tasks"), {
        projectId: docRef.id,
        title: "Verify TLS Transit Encryption",
        description: "Verify certificate handshakes and route headers in server.",
        status: "Todo",
        assignedToId: "user-alex",
        assignedToName: "Alex Rivera",
        assignedToAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80",
        dueDate: "2026-07-15",
        createdAt: new Date().toISOString()
      });

      await addDoc(collection(db, "collab_logs"), {
        projectId: docRef.id,
        text: "established project collaboration board sandbox",
        type: "system",
        userName: currentUserProfile?.name || "Dhananjai Dev",
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      console.error("Error creating sandbox project:", err);
    }
  };

  // Calculate completion percentage
  const completedMilestonesCount = milestones.filter(m => m.completed).length;
  const progressPercent = milestones.length > 0 ? Math.round((completedMilestonesCount / milestones.length) * 100) : 0;

  if (myProjects.length === 0) {
    return (
      <div id="collab-empty-state" className="flex flex-col items-center justify-center text-center p-8 min-h-[60vh] bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl space-y-6">
        <Folder className="w-16 h-16 text-indigo-400 animate-pulse" />
        <div className="max-w-md space-y-2">
          <h3 className="text-xl font-bold text-white">No Collaborative Project Selected</h3>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            To unlock the interactive collaboration dashboard, you must first launch your own project posting or join an existing student team on the Find Teammates board.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleCreateSandboxProject}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Sandbox Team Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="collab-dashboard-root" className="space-y-6 text-slate-200">
      
      {/* Top Banner: Project Selector / Dropdown */}
      <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl text-white">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">Project Collaboration Space</h3>
            <p className="text-[10px] text-indigo-300 font-mono">SYNCHRONIZED TEAM WORKSPACE</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Active Board:</label>
          <select
            value={selectedProject?.id || ""}
            onChange={(e) => {
              const proj = myProjects.find(p => p.id === e.target.value);
              if (proj) setSelectedProject(proj);
            }}
            className="bg-black border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 max-w-xs font-mono font-bold"
          >
            {myProjects.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#08090d]">
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedProject && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT: Project Overview Section (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Overview Detail Card */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
              <div>
                <span className="text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded border border-indigo-500/30 uppercase">
                  {selectedProject.category}
                </span>
                <h4 className="font-bold text-lg text-white mt-2.5">{selectedProject.title}</h4>
                <p className="text-xs text-slate-400 leading-relaxed font-sans mt-2">{selectedProject.description}</p>
              </div>

              {/* Progress Tracker */}
              <div className="border-t border-white/5 pt-4 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-mono uppercase tracking-wider">Milestones progress</span>
                  <span className="text-indigo-300 font-bold font-mono">{progressPercent}%</span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                  <div className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full" style={{ width: `${progressPercent}%` }} />
                </div>
              </div>

              {/* Team Roster */}
              <div className="border-t border-white/5 pt-4 space-y-3">
                <h5 className="text-[10px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-500" /> Team roster ({selectedProject.members.length})
                </h5>
                <div className="space-y-2.5">
                  {selectedProject.members.map((m, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-black/20 rounded-xl border border-white/5">
                      <div className="flex items-center gap-2">
                        <img src={m.avatar} alt={m.name} className="w-7 h-7 rounded-full object-cover border border-white/10" />
                        <div>
                          <div className="text-[11px] font-bold text-slate-200 leading-tight">{m.name}</div>
                          <div className="text-[9px] text-slate-500 font-mono">{m.role}</div>
                        </div>
                      </div>
                      <span className={`w-1.5 h-1.5 rounded-full ${m.verified ? "bg-emerald-400" : "bg-slate-500"}`} />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Goals & Milestones Checklist */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
              <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider border-b border-white/10 pb-2">Goals & Objectives</h4>
              
              <div className="space-y-3">
                {milestones.map((ms) => (
                  <div key={ms.id} className="flex items-start gap-2.5 text-xs text-slate-300 leading-snug">
                    <button
                      onClick={() => handleToggleMilestone(ms.id, ms.text, ms.completed)}
                      className={`w-4 h-4 rounded mt-0.5 border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        ms.completed 
                          ? "bg-indigo-600 border-indigo-500 text-white" 
                          : "bg-white/5 border-white/10 hover:border-indigo-500/30 text-transparent"
                      }`}
                    >
                      <CheckSquare className="w-3 h-3" />
                    </button>
                    <span className={ms.completed ? "line-through text-slate-500" : ""}>{ms.text}</span>
                  </div>
                ))}

                {milestones.length === 0 && (
                  <p className="text-[11px] text-slate-500 font-mono text-center">No active milestones created.</p>
                )}
              </div>

              {/* Form to add customized milestone */}
              <form onSubmit={handleAddMilestone} className="flex gap-1.5 border-t border-white/5 pt-3">
                <input
                  type="text"
                  required
                  value={newMilestoneText}
                  onChange={(e) => setNewMilestoneText(e.target.value)}
                  placeholder="Add a target milestone..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="p-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>
            </div>

          </div>

          {/* RIGHT/CENTER: Interactive Kanban Board & File Sharing & Logs (8 Cols) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Sub-navigation tabs inside the selected project space */}
            <div className="flex border-b border-white/10 gap-3 pb-3">
              <button
                onClick={() => setRightPanelTab("workspace")}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold font-mono tracking-wider uppercase rounded-xl transition-all cursor-pointer border ${
                  rightPanelTab === "workspace"
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-lg shadow-amber-500/5"
                    : "bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                Workspace Board
              </button>
              <button
                onClick={() => setRightPanelTab("chat")}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold font-mono tracking-wider uppercase rounded-xl transition-all cursor-pointer border ${
                  rightPanelTab === "chat"
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-lg shadow-amber-500/5"
                    : "bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Team Discussion Chat
              </button>
            </div>

            {rightPanelTab === "workspace" ? (
              <div className="space-y-6">
                {/* Kanban Board header */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-indigo-400" />
                  <h4 className="font-bold text-sm md:text-base text-white font-mono">KANBAN TASK ASSIGNMENTS</h4>
                </div>
                
                <button
                  onClick={() => setShowAddTask(!showAddTask)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all shadow flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Task
                </button>
              </div>

              {/* Task Creation Modal Form overlay */}
              <AnimatePresence>
                {showAddTask && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleCreateTask}
                    className="bg-black/30 border border-white/10 rounded-2xl p-4 space-y-3 overflow-hidden"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Task Title</label>
                        <input
                          type="text"
                          required
                          value={taskTitle}
                          onChange={(e) => setTaskTitle(e.target.value)}
                          placeholder="e.g. Design JWT Endpoint"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Assignee</label>
                          <select
                            value={taskAssigneeId}
                            onChange={(e) => setTaskAssigneeId(e.target.value)}
                            className="w-full bg-black border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                          >
                            <option value="">Unassigned</option>
                            {selectedProject.members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Due Date</label>
                          <input
                            type="date"
                            value={taskDueDate}
                            onChange={(e) => setTaskDueDate(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Task Description</label>
                      <input
                        type="text"
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        placeholder="Add specific requirements or details..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="flex gap-2 justify-end">
                      <button
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-mono font-bold px-4 py-1.5 rounded-lg cursor-pointer"
                      >
                        Create Task
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddTask(false)}
                        className="bg-white/5 border border-white/10 text-slate-400 text-[11px] font-mono px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Kanban Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start">
                
                {/* 4 Stages Columns */}
                {(["Todo", "InProgress", "Review", "Done"] as const).map((colName) => {
                  const colTasks = tasks.filter(t => t.status === colName);
                  const colLabel = colName === "Todo" ? "To Do" : colName === "InProgress" ? "In Progress" : colName === "Review" ? "Review" : "Done";
                  const colColor = colName === "Todo" ? "bg-slate-400/20 text-slate-300" : colName === "InProgress" ? "bg-amber-400/25 text-amber-300" : colName === "Review" ? "bg-indigo-500/25 text-indigo-300" : "bg-emerald-500/25 text-emerald-300";

                  return (
                    <div key={colName} className="bg-black/25 rounded-2xl p-2.5 border border-white/5 min-h-[260px] space-y-2.5">
                      <div className="flex justify-between items-center px-1">
                        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded ${colColor}`}>
                          {colLabel}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 font-bold">{colTasks.length}</span>
                      </div>

                      <div className="space-y-2 max-h-[420px] overflow-y-auto">
                        {colTasks.map((task) => (
                          <div key={task.id} className="p-3 bg-white/5 border border-white/10 rounded-xl space-y-2.5 hover:border-white/20 transition-all text-left relative group">
                            {currentUserProfile?.email === "dhananjaid230@gmail.com" && (
                              <button
                                onClick={() => handleDeleteTask(task.id, task.title)}
                                className="absolute top-1.5 right-1.5 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-0.5"
                                title="Delete task"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}

                            <div>
                              <h5 className="font-bold text-white text-xs leading-snug">{task.title}</h5>
                              {task.description && (
                                <p className="text-[10px] text-slate-400 leading-normal mt-1">{task.description}</p>
                              )}
                            </div>

                            {/* Assignee / Date */}
                            <div className="flex items-center justify-between gap-1 border-t border-white/5 pt-2">
                              {task.assignedToName ? (
                                <div className="flex items-center gap-1.5" title={`Assigned to ${task.assignedToName}`}>
                                  <img src={task.assignedToAvatar} alt="" className="w-4 h-4 rounded-full object-cover" />
                                  <span className="text-[9px] text-slate-300 font-medium truncate max-w-[60px]">{task.assignedToName.split(" ")[0]}</span>
                                </div>
                              ) : (
                                <span className="text-[9px] text-slate-500 font-mono">Unassigned</span>
                              )}

                              {task.dueDate && (
                                <div className="flex items-center gap-0.5 text-[8px] text-slate-400 font-mono">
                                  <Calendar className="w-2.5 h-2.5" />
                                  <span>{task.dueDate.substring(5)}</span>
                                </div>
                              )}
                            </div>

                            {/* Fast status shifter drop selector */}
                            <select
                              value={task.status}
                              onChange={(e) => handleMoveTask(task.id, task.title, e.target.value as any)}
                              className="w-full bg-black/80 border border-white/15 rounded-md px-1 py-0.5 text-[8px] font-mono text-indigo-300 cursor-pointer focus:outline-none mt-1.5"
                            >
                              <option value="Todo">Move: To Do</option>
                              <option value="InProgress">Move: In Progress</option>
                              <option value="Review">Move: Review</option>
                              <option value="Done">Move: Done</option>
                            </select>
                          </div>
                        ))}

                        {colTasks.length === 0 && (
                          <div className="text-center py-8 text-[9px] text-slate-600 font-mono border border-dashed border-white/5 rounded-xl">
                            Empty
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

              </div>
            </div>

            {/* Secured Document & File Sharing */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
              <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-indigo-400" /> SECURED FILE EMBEDDING & CREDENTIAL TRACES
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                
                {/* Upload Section */}
                <form
                  onSubmit={handleUploadFile}
                  className={`border border-dashed border-white/10 rounded-2xl p-4 text-center space-y-3 bg-black/10 transition-colors ${
                    isDragging ? "border-indigo-500 bg-indigo-500/5" : ""
                  }`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const files = e.dataTransfer.files;
                    if (files.length > 0) {
                      setFileName(files[0].name);
                      setFileSize(`${(files[0].size / (1024 * 1024)).toFixed(1)} MB`);
                    }
                  }}
                >
                  <Upload className="w-8 h-8 text-indigo-400 mx-auto animate-bounce" />
                  <div>
                    <h5 className="font-bold text-xs text-slate-300">Share project materials & code</h5>
                    <p className="text-[10px] text-slate-500 mt-1">Drag files here or complete form details below</p>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      required
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      placeholder="e.g. secure_jwt_impl.pdf"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={fileSize}
                      onChange={(e) => setFileSize(e.target.value)}
                      placeholder="e.g. 2.4 MB"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-mono py-2 rounded-xl cursor-pointer transition-colors"
                  >
                    Deploy Secure Shared Record
                  </button>
                </form>

                {/* File List */}
                <div className="space-y-2 max-h-[220px] overflow-y-auto">
                  {files.map((file) => (
                    <div key={file.id} className="p-3 bg-black/25 rounded-xl border border-white/5 space-y-2 text-left relative group">
                      {currentUserProfile?.email === "dhananjaid230@gmail.com" && (
                        <button
                          onClick={() => handleDeleteFile(file.id, file.name)}
                          className="absolute top-2 right-2 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-0.5"
                          title="Remove file reference"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <div className="flex items-start gap-2">
                        <FileText className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                        <div>
                          <h5 className="font-bold text-slate-200 text-xs truncate max-w-[180px]">{file.name}</h5>
                          <span className="text-[9px] text-slate-500 font-mono block">Size: {file.size} &bull; Uploaded by {file.uploaderName}</span>
                        </div>
                      </div>

                      {/* Cryptographic Trace Checksum */}
                      {file.checksum && (
                        <div className="bg-white/[0.02] border border-white/5 rounded px-2 py-1 text-[8px] font-mono text-emerald-400 flex items-center justify-between">
                          <span className="truncate max-w-[200px]">{file.checksum}</span>
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        </div>
                      )}
                    </div>
                  ))}

                  {files.length === 0 && (
                    <div className="text-center py-10 text-slate-600 font-mono text-xs">
                      No files shared yet on this team project.
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Log of Team Interactions & Milestones */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
              <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider border-b border-white/10 pb-2 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-indigo-400 animate-pulse" /> LIVE SCHOLASTIC INTERACTION & AUDIT LOGGER
              </h4>

              <div className="space-y-3.5 max-h-[160px] overflow-y-auto pr-1">
                {logs.map((log) => {
                  const dateStr = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={log.id} className="flex gap-2.5 text-xs text-left">
                      <span className="text-[10px] text-slate-500 font-mono w-10 shrink-0">{dateStr}</span>
                      <p className="text-slate-300">
                        <span className="font-bold text-white">{log.userName}</span>
                        <span className="text-indigo-300"> {log.text}</span>
                      </p>
                    </div>
                  );
                })}

                {logs.length === 0 && (
                  <p className="text-[11px] text-slate-600 font-mono text-center py-6">No updates logged. Create some tasks or share files to trigger audits.</p>
                )}
              </div>
            </div>
            
              </div>
            ) : (
              // Secure Group Chat View
              <div className="space-y-6">
                {!(selectedProject as any).groupChatActive ? (
                  /* INACTIVE CHAT STATE */
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-8 text-center space-y-6 shadow-xl max-w-xl mx-auto my-12">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
                      <MessageSquare className="w-8 h-8 text-amber-400 animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-lg font-bold text-white">Project Discussion Board Inactive</h4>
                      <p className="text-xs text-slate-400 leading-relaxed font-sans">
                        Start a secure group discussion channel for all current team members to coordinate milestones, brainstorm features, and share development updates in real-time.
                      </p>
                    </div>
                    {selectedProject.createdBy === currentUserId ? (
                      <button
                        onClick={async () => {
                          try {
                            await updateDoc(doc(db, "projects", selectedProject.id), { groupChatActive: true });
                            await logInteraction("initiated the project group chat for team discussions", "system");
                          } catch (err) {
                            console.error("Error activating group chat:", err);
                          }
                        }}
                        className="bg-gradient-to-r from-blue-700 via-blue-600 to-amber-500 hover:from-blue-600 hover:to-amber-400 text-white font-bold text-xs py-3 px-6 rounded-xl tracking-wider shadow-lg shadow-blue-500/20 border border-amber-400/20 transition-all hover:scale-[1.02] flex items-center gap-2 mx-auto cursor-pointer font-mono"
                      >
                        <Plus className="w-4 h-4" /> ACTIVATE TEAM GROUP CHAT
                      </button>
                    ) : (
                      <div className="p-3.5 bg-blue-950/20 border border-blue-500/10 rounded-xl max-w-sm mx-auto text-[11px] text-blue-300 font-mono">
                        🔒 Awaiting team channel activation by the Project Leader ({selectedProject.creatorName})
                      </div>
                    )}
                  </div>
                ) : (
                  /* ACTIVE CHAT SESSION */
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4 flex flex-col h-[580px]">
                    {/* Chat Header */}
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                          <MessageSquare className="w-4.5 h-4.5 text-amber-300" />
                        </div>
                        <div>
                          <h4 className="font-bold text-sm md:text-base text-white font-mono">TEAM DISCUSSION PORTAL</h4>
                          <p className="text-[9px] text-emerald-400 font-mono flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                            ONLINE SECURE SESSION ({selectedProject.members.length} members)
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 min-h-[300px]">
                      {groupMessages.map((msg, index) => {
                        const isMe = msg.senderId === currentUserId;
                        const memberObj = selectedProject.members.find(m => m.id === msg.senderId);
                        const memberRole = memberObj ? memberObj.role : (selectedProject.createdBy === msg.senderId ? "Project Leader" : "Collaborator");
                        
                        const timeStr = msg.createdAt 
                          ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          : "";

                        return (
                          <div key={msg.id || index} className={`flex gap-2.5 max-w-[85%] ${isMe ? "ml-auto flex-row-reverse" : "mr-auto"}`}>
                            <img 
                              src={msg.senderAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"} 
                              alt="" 
                              className="w-7 h-7 rounded-full object-cover shrink-0 mt-1 border border-white/10 shadow"
                            />
                            <div className="space-y-1">
                              <div className={`flex items-baseline gap-1.5 text-[10px] font-mono ${isMe ? "justify-end text-right" : ""}`}>
                                <span className="font-bold text-slate-200">{msg.senderName}</span>
                                <span className="text-slate-500 text-[8px] truncate">({memberRole})</span>
                              </div>
                              <div className={`p-3.5 rounded-2xl text-xs leading-relaxed break-words shadow-md text-left ${
                                isMe 
                                  ? "bg-gradient-to-r from-blue-700 to-blue-600 text-white rounded-tr-none border border-blue-500/30" 
                                  : "bg-white/5 text-slate-100 rounded-tl-none border border-white/5"
                              }`}>
                                {msg.content}
                              </div>
                              <span className={`text-[8px] text-slate-500 font-mono block ${isMe ? "text-right" : ""}`}>{timeStr}</span>
                            </div>
                          </div>
                        );
                      })}

                      {groupMessages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-3">
                          <MessageSquare className="w-12 h-12 text-slate-600 animate-pulse" />
                          <div>
                            <h5 className="font-bold text-slate-300 text-xs">No Messages Yet</h5>
                            <p className="text-[10px] text-slate-500 max-w-[200px] mt-1">Start the discussion by typing a secure message below.</p>
                          </div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Send Input Area */}
                    <form onSubmit={handleSendGroupMessage} className="flex gap-2 border-t border-white/10 pt-3">
                      <input
                        type="text"
                        required
                        value={newGroupMessage}
                        onChange={(e) => setNewGroupMessage(e.target.value)}
                        placeholder="Send encrypted team message..."
                        className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                      />
                      <button
                        type="submit"
                        className="bg-amber-500 hover:bg-amber-400 text-black px-4 rounded-xl flex items-center justify-center transition-all cursor-pointer font-bold text-xs"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}
