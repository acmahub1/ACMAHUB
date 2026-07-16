import React, { useState, useEffect } from "react";
import { Calendar as CalendarIcon, Clock, Plus, CheckCircle2, ChevronLeft, ChevronRight, AlertCircle, Trash2, Check } from "lucide-react";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { DeadlineEvent } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface CalendarProps {
  currentUserId: string;
}

export default function CalendarDeadlines({ currentUserId }: CalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date("2026-07-04")); // Lock to academic test timeline month
  const [deadlines, setDeadlines] = useState<DeadlineEvent[]>([]);
  const [projectDeadlines, setProjectDeadlines] = useState<any[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [loading, setLoading] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [projectInput, setProjectInput] = useState("");
  const [dateInput, setDateInput] = useState("2026-07-15");
  const [descInput, setDescInput] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  // Load deadlines and projects from Firestore
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // Load custom deadlines
        const docRef = doc(db, "deadlines", currentUserId);
        const snap = await getDoc(docRef);
        let loadedCustom: DeadlineEvent[] = [];
        if (snap.exists()) {
          loadedCustom = snap.data().events || [];
        } else {
          // Default initial deadlines
          loadedCustom = [
            {
              id: "dl-1",
              projectId: "proj-1",
              projectTitle: "AI Cyber Defender Platform",
              title: "Security Shield Architecture Pitch",
              date: "2026-07-10",
              description: "Deliver slides on SQL Injection protection and backend sandboxing layout to Stanford lab.",
              completed: false,
              userId: currentUserId
            },
            {
              id: "dl-2",
              projectId: "proj-2",
              projectTitle: "Biometric Blockchain Ledger",
              title: "Smart Contract Compilation",
              date: "2026-07-18",
              description: "Complete solidity builds and deploy them to localized test network.",
              completed: true,
              userId: currentUserId
            }
          ];
          await setDoc(docRef, { events: loadedCustom });
        }
        setDeadlines(loadedCustom);

        // Load logged in user profile details for rosters
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setCurrentUserProfile(userSnap.data());
        }

        // Load project deadlines
        const projectsSnap = await getDocs(collection(db, "projects"));
        const pDeadlines: any[] = [];
        projectsSnap.forEach((docSnap) => {
          const data = docSnap.data();
          // Filter out full projects from calendar as requested: "if the project already fill the team before the daedline this project want to disapear automaticaluy"
          const isFull = (data.teamSize >= data.maxTeamSize) || (data.status === "Full");
          if (data.deadlineDate && !isFull) {
            pDeadlines.push({
              id: `proj-dl-${docSnap.id}`,
              projectId: docSnap.id,
              projectTitle: data.title,
              title: `Join Project: ${data.title}`,
              date: data.deadlineDate,
              description: data.description || `Apply and join the team roster for "${data.title}".`,
              completed: false,
              userId: "project-generated",
              isProjectDeadline: true,
              members: data.members || [],
              maxTeamSize: data.maxTeamSize,
              teamSize: data.teamSize
            });
          }
        });
        setProjectDeadlines(pDeadlines);
      } catch (err) {
        console.error("Error loading deadlines and projects:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentUserId, refreshKey]);

  const handleJoinFromCalendar = async (projId: string, projTitle: string, members: any[], teamSize: number, maxTeamSize: number) => {
    if (members.some(m => m.id === currentUserId)) {
      alert("You are already a registered member of this project team!");
      return;
    }

    if (teamSize >= maxTeamSize) {
      alert("This project team is already full!");
      return;
    }

    const updatedMembers = [
      ...members,
      {
        id: currentUserId,
        name: currentUserProfile?.name || "Collaborator",
        role: "Team Collaborator",
        avatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        verified: currentUserProfile?.verified || false
      }
    ];

    try {
      await updateDoc(doc(db, "projects", projId), {
        members: updatedMembers,
        teamSize: updatedMembers.length,
        status: updatedMembers.length >= maxTeamSize ? "Full" : "Open"
      });

      // Post audit log
      await addDoc(collection(db, "collab_logs"), {
        projectId: projId,
        text: `joined the team roster from Milestone Calendar`,
        type: "system",
        userName: currentUserProfile?.name || "Collaborator",
        timestamp: new Date().toISOString()
      });

      alert(`Successfully joined the team for "${projTitle}"!`);
      setRefreshKey(prev => prev + 1);
    } catch (err) {
      console.error("Error joining project from calendar:", err);
      alert("Could not join project at this moment. Please try again.");
    }
  };

  const saveToFirestore = async (eventsList: DeadlineEvent[]) => {
    try {
      const docRef = doc(db, "deadlines", currentUserId);
      await setDoc(docRef, { events: eventsList });
    } catch (err) {
      console.error("Error saving deadlines:", err);
    }
  };

  const handleToggleComplete = async (id: string) => {
    const updated = deadlines.map(event => {
      if (event.id === id) {
        return { ...event, completed: !event.completed };
      }
      return event;
    });
    setDeadlines(updated);
    await saveToFirestore(updated);
  };

  const handleAddDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim()) return;

    const newEvent: DeadlineEvent = {
      id: `dl-${Date.now()}`,
      projectId: `proj-custom-${Date.now()}`,
      projectTitle: projectInput.trim() || "Independent Milestone",
      title: titleInput.trim(),
      date: dateInput,
      description: descInput.trim(),
      completed: false,
      userId: currentUserId
    };

    const updated = [...deadlines, newEvent];
    setDeadlines(updated);
    await saveToFirestore(updated);

    setTitleInput("");
    setProjectInput("");
    setDescInput("");
    setShowAddForm(false);
  };

  const handleDeleteDeadline = async (id: string) => {
    const updated = deadlines.filter(event => event.id !== id);
    setDeadlines(updated);
    await saveToFirestore(updated);
  };

  // Combined user custom milestones and dynamic project deadlines
  const allEvents = [...deadlines, ...projectDeadlines];

  // Helper calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  // Re-align days list matching Sunday-Saturday grid layout
  const calendarDays: Array<{ dayNum: number | null; dateString: string | null }> = [];
  
  // Empty slots for previous month bleed
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push({ dayNum: null, dateString: null });
  }

  // Active month days
  for (let day = 1; day <= daysInMonth; day++) {
    const paddedMonth = String(month + 1).padStart(2, "0");
    const paddedDay = String(day).padStart(2, "0");
    const dateString = `${year}-${paddedMonth}-${paddedDay}`;
    calendarDays.push({ dayNum: day, dateString });
  }

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <div id="calendar-deadlines-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-slate-200">
      
      {/* Visual Monthly Grid Calendar - Frosted Glass */}
      <div className="lg:col-span-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl flex flex-col">
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-xl">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Milestone Deadlines</h3>
              <p className="text-xs text-slate-400">Sync hackathon dates, group submissions, and core peer milestones.</p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
            <button onClick={handlePrevMonth} className="hover:text-indigo-300 text-slate-400 cursor-pointer p-1 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs text-white px-2 font-bold uppercase min-w-[100px] text-center">
              {monthNames[month]} {year}
            </span>
            <button onClick={handleNextMonth} className="hover:text-indigo-300 text-slate-400 cursor-pointer p-1 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar Grid Header */}
        <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs text-slate-500 font-bold mb-2">
          <div>SUN</div>
          <div>MON</div>
          <div>TUE</div>
          <div>WED</div>
          <div>THU</div>
          <div>FRI</div>
          <div>SAT</div>
        </div>

        {/* Grid Slots */}
        <div className="grid grid-cols-7 gap-2 flex-1">
          {calendarDays.map((slot, index) => {
            const dayEvents = slot.dateString 
              ? allEvents.filter(d => d.date === slot.dateString) 
              : [];

            const isCurrentDay = slot.dateString === "2026-07-04"; // Test date mock

            return (
              <div
                key={index}
                className={`min-h-[90px] p-2 rounded-xl border flex flex-col justify-between transition-colors relative ${
                  slot.dayNum === null
                    ? "bg-white/0 border-transparent opacity-30 pointer-events-none"
                    : isCurrentDay
                    ? "bg-indigo-500/20 border-indigo-500/40"
                    : "bg-white/5 border-white/10 hover:border-indigo-500/50"
                }`}
              >
                <div className="flex justify-between items-start font-mono">
                  <span className={`text-xs ${
                    isCurrentDay 
                      ? "text-indigo-300 font-bold bg-indigo-500/30 px-1.5 py-0.5 rounded" 
                      : "text-slate-400"
                  }`}>
                    {slot.dayNum}
                  </span>
                  
                  {dayEvents.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(129,140,248,0.8)]" />
                  )}
                </div>

                {/* Day Events Peek */}
                <div className="mt-1 space-y-1 overflow-hidden max-h-[50px]">
                  {dayEvents.slice(0, 2).map(e => (
                    <div
                      key={e.id}
                      title={e.title}
                      className={`text-[8px] px-1 py-0.5 rounded truncate font-mono ${
                        e.completed
                          ? "bg-green-500/20 text-green-400 border border-green-500/10 line-through"
                          : "bg-indigo-500/20 text-indigo-300 border border-indigo-500/20"
                      }`}
                    >
                      {e.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-[7px] text-slate-500 font-mono text-right">
                      +{dayEvents.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Side list of deadlines & form */}
      <div className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Toggleable Schedule form */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-4">
            <h4 className="font-bold text-sm text-white">Milestone Planner</h4>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-white/10 hover:bg-white/15 text-white px-2 py-1 rounded text-[10px] font-mono border border-white/10 cursor-pointer transition-colors"
            >
              {showAddForm ? "Collapse" : "Create Milestone"}
            </button>
          </div>

          <AnimatePresence>
            {showAddForm && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddDeadline}
                className="space-y-3 bg-black/30 p-3.5 rounded-xl border border-white/10 overflow-hidden"
              >
                <div>
                  <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Milestone Title</label>
                  <input
                    type="text"
                    required
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="e.g. Code Freeze"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Hackathon or Project Name</label>
                  <input
                    type="text"
                    value={projectInput}
                    onChange={(e) => setProjectInput(e.target.value)}
                    placeholder="e.g. Stanford Cyberhack"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
                  />
                </div>

                <div className="grid grid-cols-1 gap-1">
                  <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono transition-all"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Milestone Description</label>
                  <textarea
                    value={descInput}
                    onChange={(e) => setDescInput(e.target.value)}
                    placeholder="Task details..."
                    className="w-full h-16 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none transition-all placeholder-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs py-2 rounded-lg font-bold tracking-wider cursor-pointer transition-colors shadow-lg"
                >
                  Schedule Milestone
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* Chronological Deadlines list */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl flex-1 flex flex-col">
          <h4 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-3 pb-2 border-b border-white/10">
            CHRONOLOGICAL MILESTONES
          </h4>

          <div className="space-y-3 overflow-y-auto max-h-[350px] pr-1">
            {allEvents
              .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
              .map((event) => (
                <div
                  key={event.id}
                  className={`p-3 rounded-xl border text-xs flex gap-3 justify-between items-start transition-all hover:border-indigo-500/30 ${
                    event.completed
                      ? "bg-white/5 border-white/5 opacity-50"
                      : "bg-white/5 border-white/10"
                  }`}
                >
                  {event.isProjectDeadline ? (
                    <div className="mt-0.5 p-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded cursor-default shrink-0">
                      <CalendarIcon className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <button
                      onClick={() => handleToggleComplete(event.id)}
                      className="mt-0.5 text-slate-500 hover:text-green-400 transition-colors cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className={`w-4 h-4 ${event.completed ? "text-green-400 fill-green-400/20" : "text-slate-600"}`} />
                    </button>
                  )}

                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between gap-1 items-start">
                      <span className={`font-bold ${event.completed ? "line-through text-slate-500" : "text-slate-200"}`}>
                        {event.title}
                      </span>
                    </div>
                    
                    <p className="text-[10px] text-indigo-400 font-mono leading-none">{event.projectTitle}</p>
                    
                    {event.description && (
                      <p className="text-[10px] text-slate-400 leading-snug font-sans">{event.description}</p>
                    )}

                    {event.isProjectDeadline && (
                      <div className="pt-2">
                        {event.members.some((m: any) => m.id === currentUserId) ? (
                          <span className="flex items-center gap-1 text-[9px] font-mono font-bold text-green-400 bg-green-500/20 border border-green-500/30 px-2 py-0.5 rounded-lg w-fit">
                            <Check className="w-3 h-3" /> Already Joined Team
                          </span>
                        ) : (
                          <button
                            onClick={() => handleJoinFromCalendar(event.projectId, event.projectTitle, event.members, event.teamSize, event.maxTeamSize)}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-mono px-2.5 py-1 rounded-lg cursor-pointer font-bold shadow-lg transition-colors flex items-center gap-1"
                          >
                            Join Team ({event.teamSize} / {event.maxTeamSize})
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-500 pt-1">
                      <Clock className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>

                  {event.isProjectDeadline ? (
                    <div className="w-4" />
                  ) : (
                    <button
                      onClick={() => handleDeleteDeadline(event.id)}
                      className="text-slate-600 hover:text-rose-400 cursor-pointer p-0.5 shrink-0 transition-colors"
                      title="Delete milestone"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            {allEvents.length === 0 && (
              <div className="text-center py-10 text-slate-500 font-mono text-xs">
                No scheduled milestones. Add one to keep your team projects on track!
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
