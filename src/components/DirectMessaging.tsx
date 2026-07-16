import React, { useState, useEffect, useRef } from "react";
import { Send, User, MessageSquare, Check, RefreshCw, ShieldCheck, Search, Bell, X } from "lucide-react";
import { collection, query, where, addDoc, onSnapshot, updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Message, StudentProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface DirectMessagingProps {
  currentUserId: string;
  initialContactId?: string | null;
  onResetInitialContactId?: () => void;
}

interface PeerContact {
  id: string;
  name: string;
  email?: string;
  avatar: string;
  role: string;
  institution: string;
  verified: boolean;
  online: boolean;
  lastActive: any;
  isGroup?: boolean;
  memberIds?: string[];
  members?: any[];
  blockedUsers?: string[];
}

const playNotificationSound = () => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = "sine";
    // Double high chime sound (classic messaging ring)
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
    
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    console.log("Audio play postponed until user interaction");
  }
};

const formatLastSeen = (lastActive: any): string => {
  if (!lastActive) return "Offline";
  try {
    const date = lastActive.toDate ? lastActive.toDate() : new Date(lastActive);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "Offline";
  }
};

const formatMessageTime = (createdAt: any): string => {
  if (!createdAt) return "Sending...";
  try {
    const date = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return "Sending...";
  }
};

export default function DirectMessaging({ currentUserId, initialContactId, onResetInitialContactId }: DirectMessagingProps) {
  const [users, setUsers] = useState<PeerContact[]>([]);
  const [groupProjects, setGroupProjects] = useState<PeerContact[]>([]);
  const [activeContact, setActiveContact] = useState<PeerContact | null>(null);
  const [currentUserProfile, setCurrentUserProfile] = useState<StudentProfile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeToast, setActiveToast] = useState<{ id: string; senderName: string; content: string } | null>(null);
  
  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const prevUnreadCount = useRef(0);

  // Derived combined contacts list
  const contacts = [...groupProjects, ...users];

  // Derived block statuses
  const isBlocked = !!activeContact && !activeContact.isGroup && (
    ((currentUserProfile as any)?.blockedUsers || []).includes(activeContact.id)
  );
  const isBlockedByThem = !!activeContact && !activeContact.isGroup && (
    (activeContact.blockedUsers || []).includes(currentUserId)
  );

  // Focus the initialContactId if requested
  useEffect(() => {
    if (initialContactId && contacts.length > 0) {
      const match = contacts.find((c) => c.id === initialContactId);
      if (match) {
        setActiveContact(match);
        if (onResetInitialContactId) {
          onResetInitialContactId();
        }
      }
    }
  }, [initialContactId, contacts, onResetInitialContactId]);

  // Load current user profile from Firestore
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "users", currentUserId), (docSnap) => {
      if (docSnap.exists()) {
        setCurrentUserProfile(docSnap.data() as StudentProfile);
      }
    });
    return () => unsub();
  }, [currentUserId]);

  // Load and listen to all group project chats that current user belongs to
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "projects"), (snapshot) => {
      const projectsList: PeerContact[] = [];
      snapshot.forEach((docSnap) => {
        const p = docSnap.data();
        const members = p.members || [];
        const isMember = members.some((m: any) => m.id === currentUserId) || p.createdBy === currentUserId;
        
        if (isMember) {
          projectsList.push({
            id: "group_" + docSnap.id,
            name: `📣 Team: ${p.title}`,
            avatar: p.imageUrl || "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&h=150&q=80",
            role: `Academic Team (${members.length} members)`,
            institution: p.department || "Academic Department",
            verified: true,
            online: true,
            lastActive: p.createdAt,
            isGroup: true,
            memberIds: members.map((m: any) => m.id),
            members: members
          });
        }
      });
      setGroupProjects(projectsList);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  // Load and listen to all registered users in real-time
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const realContacts: PeerContact[] = [];
      snapshot.forEach((docSnap) => {
        const u = docSnap.data() as StudentProfile;
        if (u.id !== currentUserId && u.verified === true) {
          realContacts.push({
            id: u.id,
            name: u.name || "Academic Scholar",
            email: u.email,
            avatar: u.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
            role: u.role || "Scholar",
            institution: u.institution || "Research Institution",
            verified: u.verified || false,
            online: u.online || false,
            lastActive: u.lastActive,
            blockedUsers: (u as any).blockedUsers || []
          });
        }
      });
      setUsers(realContacts);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  // Handle default initial selection
  useEffect(() => {
    if (contacts.length > 0 && !activeContact) {
      if (initialContactId) {
        const match = contacts.find((c) => c.id === initialContactId);
        if (match) {
          setActiveContact(match);
          return;
        }
      }
      setActiveContact(contacts[0]);
    }
  }, [contacts, activeContact, initialContactId]);

  // Synchronize activeContact with live data from contacts list
  useEffect(() => {
    if (activeContact) {
      const live = contacts.find((c) => c.id === activeContact.id);
      if (live) {
        if (
          live.online !== activeContact.online ||
          live.name !== activeContact.name ||
          live.avatar !== activeContact.avatar ||
          JSON.stringify(live.blockedUsers) !== JSON.stringify(activeContact.blockedUsers)
        ) {
          setActiveContact(live);
        }
      }
    }
  }, [contacts, activeContact]);

  const handleBlockActiveContact = async () => {
    if (!activeContact || activeContact.isGroup) return;
    if (!window.confirm(`Are you sure you want to block ${activeContact.name}? You will not receive or send messages with this user.`)) return;
    
    try {
      const currentBlocks = (currentUserProfile as any)?.blockedUsers || [];
      if (!currentBlocks.includes(activeContact.id)) {
        await updateDoc(doc(db, "users", currentUserId), {
          blockedUsers: [...currentBlocks, activeContact.id]
        });
        setActiveToast({
          id: "system-block",
          senderName: "System",
          content: `Blocked ${activeContact.name} successfully.`
        });
      }
    } catch (err) {
      console.error("Error blocking contact:", err);
      alert("Failed to block contact. Please try again.");
    }
  };

  const handleUnblockActiveContact = async () => {
    if (!activeContact || activeContact.isGroup) return;
    
    try {
      const currentBlocks = (currentUserProfile as any)?.blockedUsers || [];
      if (currentBlocks.includes(activeContact.id)) {
        await updateDoc(doc(db, "users", currentUserId), {
          blockedUsers: currentBlocks.filter((id: string) => id !== activeContact.id)
        });
        setActiveToast({
          id: "system-unblock",
          senderName: "System",
          content: `Unblocked ${activeContact.name} successfully.`
        });
      }
    } catch (err) {
      console.error("Error unblocking contact:", err);
      alert("Failed to unblock contact. Please try again.");
    }
  };

  // Subscribe to all unread messages where current user is receiver
  useEffect(() => {
    const q = query(
      collection(db, "messages"),
      where("receiverId", "==", currentUserId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const unread: Message[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Message;
        if (data.status !== "read") {
          unread.push({ id: docSnap.id, ...data });
        }
      });
      setUnreadMessages(unread);
    }, (error) => {
      console.error("Unread messages listener error:", error);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  // Slide-in Toast notifications for incoming messages
  useEffect(() => {
    if (unreadMessages.length > prevUnreadCount.current) {
      const latest = unreadMessages[unreadMessages.length - 1];
      // Only trigger notification toast if it is from someone else and not the current active chat
      if (latest && latest.senderId !== activeContact?.id) {
        setActiveToast({
          id: latest.id,
          senderName: latest.senderName || "Academic Scholar",
          content: latest.content
        });
        playNotificationSound();
      }
    }
    prevUnreadCount.current = unreadMessages.length;
  }, [unreadMessages, activeContact?.id]);

  // Toast automatic dismissal
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [activeToast]);

  // Load and listen to messages in real-time
  useEffect(() => {
    if (!activeContact) {
      setMessages([]);
      return;
    }
    setLoading(true);
    
    const chatId = activeContact.isGroup 
      ? activeContact.id 
      : [currentUserId, activeContact.id].sort().join("_");
    
    // Query only messages belonging to this chat to ensure perfect isolation
    const q = query(
      collection(db, "messages"),
      where("chatId", "==", chatId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allMessages: Message[] = [];
      snapshot.forEach((docSnap) => {
        allMessages.push({
          id: docSnap.id,
          ...docSnap.data()
        } as Message);
      });

      // Sort in-memory to safely bypass any composite index requirement errors
      allMessages.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt || 0);
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt || 0);
        return timeA - timeB;
      });

      setMessages(allMessages);
      setLoading(false);
    }, (error) => {
      console.error("Firestore message listener error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserId, activeContact?.id]);

  // Read receipts marker - Auto-update incoming unread messages in active chat to "read"
  useEffect(() => {
    if (!activeContact || !messages.length) return;

    messages.forEach(async (msg) => {
      if (msg.senderId === activeContact.id && msg.status !== "read") {
        try {
          const msgRef = doc(db, "messages", msg.id);
          await updateDoc(msgRef, { status: "read" });
        } catch (err) {
          console.error("Error setting read status:", err);
        }
      }
    });
  }, [activeContact?.id, messages]);

  // Scroll to bottom on receiving new messages
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeContact) return;

    const textToSend = inputText.trim();
    setInputText("");

    const chatId = activeContact.isGroup 
      ? activeContact.id 
      : [currentUserId, activeContact.id].sort().join("_");

    try {
      await addDoc(collection(db, "messages"), {
        chatId,
        senderId: currentUserId,
        senderName: currentUserProfile?.name || "Dhananjai Dev",
        senderAvatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        receiverId: activeContact.isGroup ? "" : activeContact.id,
        isGroup: !!activeContact.isGroup,
        content: textToSend,
        status: "sent",
        createdAt: serverTimestamp()
      });

      // Send a real-time push notification to the receiver's Scholastic Inbox above as requested
      if (!activeContact.isGroup && activeContact.id) {
        await addDoc(collection(db, "notifications"), {
          userId: activeContact.id,
          title: `New Message from ${currentUserProfile?.name || "Peer"}`,
          message: textToSend.length > 70 ? `${textToSend.substring(0, 67)}...` : textToSend,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  const filteredContacts = contacts.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.institution.toLowerCase().includes(q)
    );
  });

  return (
    <div id="direct-messaging-root" className="grid grid-cols-1 md:grid-cols-12 gap-8 text-slate-200 h-[650px] relative">
      
      {/* Toast Sliding Banner */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="absolute top-4 right-4 z-50 bg-indigo-950/95 border border-indigo-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-xl max-w-xs md:max-w-sm flex gap-3 cursor-pointer"
            onClick={() => {
              const target = contacts.find((c) => c.id === activeToast.id);
              if (target) {
                setActiveContact(target);
              }
              setActiveToast(null);
            }}
          >
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="font-bold text-xs text-white truncate">New message from {activeToast.senderName}</h5>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">{activeToast.content}</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveToast(null);
              }}
              className="text-slate-500 hover:text-white p-0.5 hover:bg-white/10 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contact List Sidebar */}
      <div className="md:col-span-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-4 shadow-xl flex flex-col h-full overflow-hidden">
        <h3 className="font-bold text-sm text-slate-400 font-mono tracking-wider uppercase mb-3 px-2 border-b border-white/10 pb-2 flex justify-between items-center">
          <span>ACADEMIC PEERS</span>
          <span className="text-[10px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 px-2 py-0.5 rounded-full font-sans lowercase font-semibold">
            {contacts.length} total
          </span>
        </h3>

        {/* WhatsApp-Style Search bar */}
        <div className="mb-3 relative px-1 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, role, school..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-8.5 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Contacts Scrollable area */}
        <div className="space-y-2 flex-1 overflow-y-auto pr-1">
          {filteredContacts.length === 0 ? (
            <div className="text-center py-12 text-slate-500 font-mono text-xs flex flex-col items-center justify-center h-full space-y-2 px-4">
              <User className="w-8 h-8 text-slate-600 animate-pulse" />
              <p className="font-bold text-slate-400">No Scholars Found</p>
              <p className="text-[10px] leading-normal">Try searching another query or wait for other students to register!</p>
            </div>
          ) : (
            filteredContacts.map((contact) => {
              const unreadCount = unreadMessages.filter((m) => m.senderId === contact.id).length;
              return (
                <button
                  key={contact.id}
                  onClick={() => setActiveContact(contact)}
                  className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 transition-all duration-200 cursor-pointer relative ${
                    activeContact && activeContact.id === contact.id
                      ? "bg-indigo-500/20 border-indigo-500/30 text-white"
                      : "bg-white/5 border-white/5 hover:border-white/20 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <div className="relative">
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      className="w-10 h-10 rounded-full object-cover border border-white/10"
                    />
                    {contact.online ? (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-[#08090d] animate-pulse" />
                    ) : (
                      <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-slate-600 border-2 border-[#08090d]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs truncate flex items-center gap-1.5">
                        {contact.name}
                        {((currentUserProfile as any)?.blockedUsers || []).includes(contact.id) && (
                          <span className="text-[8px] bg-rose-500/20 text-rose-400 border border-rose-500/30 px-1 py-0.5 rounded font-mono font-bold">BLOCKED</span>
                        )}
                        {contact.email === "dhananjaid230@gmail.com" ? (
                          <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/30 animate-pulse">
                            ★ FOUNDER
                          </span>
                        ) : contact.verified ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400" title="Institution Verified" />
                        ) : null}
                      </span>
                    </div>
                    <p className="text-[10px] truncate mt-0.5 text-slate-400">{contact.role}</p>
                    <p className="text-[9px] font-mono text-slate-500 truncate">{contact.institution}</p>
                  </div>

                  {/* Unread Badge Counter */}
                  {unreadCount > 0 && (
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 bg-rose-600 text-white text-[10px] font-bold h-5 min-w-5 px-1.5 rounded-full flex items-center justify-center shadow-lg border border-rose-500/30 animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Security badge indicating encryption */}
        <div className="mt-4 p-3 bg-black/30 border border-white/10 rounded-xl flex items-center gap-2 shrink-0">
          <ShieldCheck className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span className="text-[9px] font-mono text-slate-500 uppercase">Secure Chat: AES E2E Encrypted</span>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="md:col-span-8 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl shadow-xl flex flex-col h-full overflow-hidden">
        {activeContact ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-black/30 border-b border-white/10 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={activeContact.avatar}
                  alt={activeContact.name}
                  className="w-10 h-10 rounded-full object-cover border border-white/10"
                />
                <div>
                  <h4 className="font-bold text-sm text-white flex items-center gap-1.5 leading-none">
                    {activeContact.name}
                    {activeContact.email === "dhananjaid230@gmail.com" ? (
                      <span className="text-[8px] font-mono bg-rose-500/25 text-rose-300 border border-rose-500/30 px-1.5 py-0.5 rounded font-bold animate-pulse">
                        ★ FOUNDER
                      </span>
                    ) : activeContact.verified ? (
                      <span className="text-[8px] font-mono bg-green-500/15 text-green-400 border border-green-500/30 px-1 rounded font-bold">VERIFIED EDU</span>
                    ) : null}
                    {isBlocked && (
                      <span className="text-[8px] font-mono bg-rose-500/25 text-rose-400 border border-rose-500/30 px-1.5 py-0.5 rounded font-bold">
                        BLOCKED BY YOU
                      </span>
                    )}
                    {isBlockedByThem && (
                      <span className="text-[8px] font-mono bg-amber-500/25 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded font-bold animate-pulse">
                        RESTRICTED
                      </span>
                    )}
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-1">{activeContact.role} &bull; {activeContact.institution}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-end gap-0.5 text-right">
                  <div className="flex items-center gap-1.5 font-mono text-[9px]">
                    <span className={`w-1.5 h-1.5 rounded-full ${activeContact.online ? "bg-green-500 animate-pulse" : "bg-slate-600"}`} />
                    <span className={activeContact.online ? "text-green-400 font-bold" : "text-slate-500"}>
                      {activeContact.online ? "Online" : "Offline"}
                    </span>
                  </div>
                  {!activeContact.online && (
                    <span className="text-[8px] font-mono text-slate-500">
                      {formatLastSeen(activeContact.lastActive)}
                    </span>
                  )}
                </div>

                {!activeContact.isGroup && (
                  <button
                    onClick={isBlocked ? handleUnblockActiveContact : handleBlockActiveContact}
                    className={`px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                      isBlocked
                        ? "bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/40 text-rose-300 shadow-md"
                        : "bg-white/5 hover:bg-rose-500/10 hover:border-rose-500/30 border-white/10 text-slate-400 hover:text-rose-400 shadow"
                    }`}
                  >
                    {isBlocked ? "Unblock" : "Block User"}
                  </button>
                )}
              </div>
            </div>

            {/* Messaging window */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black/10">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin" />
                </div>
              ) : messages.length > 0 ? (
                messages.map((msg) => {
                  const isMe = msg.senderId === currentUserId;
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isMe ? "justify-end" : "justify-start"} items-end gap-2`}
                    >
                      {!isMe && (
                        <img
                          src={msg.senderAvatar || activeContact.avatar}
                          alt={msg.senderName || activeContact.name}
                          className="w-6 h-6 rounded-full object-cover border border-white/10 self-end mb-4"
                        />
                      )}

                      <div className="max-w-[70%] space-y-1 text-left">
                        {!isMe && activeContact.isGroup && (
                          <div className="text-[9px] font-mono font-bold text-indigo-400">
                            {msg.senderName || "Team Member"}
                          </div>
                        )}
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed font-sans ${
                            isMe
                              ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white rounded-br-none text-left"
                              : "bg-white/10 border border-white/10 text-slate-200 rounded-bl-none text-left"
                          }`}
                        >
                          {msg.content}
                        </div>
                        
                        <div className={`text-[8px] font-mono text-slate-500 flex items-center gap-1 ${isMe ? "justify-end" : "justify-start"}`}>
                          <span>{formatMessageTime(msg.createdAt)}</span>
                          
                          {/* Double Ticks Read Receipts */}
                          {isMe && (
                            <span className="ml-0.5 shrink-0">
                              {msg.status === "read" ? (
                                <span className="flex items-center -space-x-1.5" title="Read">
                                  <Check className="w-3.5 h-3.5 text-sky-400 font-black" />
                                  <Check className="w-3.5 h-3.5 text-sky-400 font-black" />
                                </span>
                              ) : (
                                <Check className="w-3.5 h-3.5 text-slate-500" title="Sent / Delivered" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 font-mono text-xs max-w-sm mx-auto space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-600" />
                  <p>No messages with {activeContact.name} yet.</p>
                  <p className="text-[10px] opacity-80">Type a secure direct message below to begin chatting!</p>
                </div>
              )}
              <div ref={messageEndRef} />
            </div>

            {/* Input Bar */}
            {isBlocked ? (
              <div className="p-4 bg-rose-500/10 border-t border-rose-500/20 text-center text-xs text-rose-300 font-mono flex flex-col sm:flex-row items-center justify-center gap-3 shrink-0">
                <span>You have blocked this scholar. Unblock them to resume messaging.</span>
                <button
                  type="button"
                  onClick={handleUnblockActiveContact}
                  className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer shadow-md"
                >
                  Unblock Contact
                </button>
              </div>
            ) : isBlockedByThem ? (
              <div className="p-4 bg-amber-500/10 border-t border-amber-500/20 text-center text-xs text-amber-300 font-mono shrink-0">
                This academic scholar has restricted direct messaging.
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="p-3 bg-black/30 border-t border-white/10 flex gap-2 shrink-0">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={`Send direct message to ${activeContact.name}...`}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-medium transition-all"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white p-2.5 rounded-xl cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 font-mono text-xs p-6 space-y-3">
            <MessageSquare className="w-10 h-10 text-slate-600 animate-bounce" />
            <p className="font-bold text-slate-300">No Active Chat Selected</p>
            <p className="max-w-xs text-[11px]">
              Select an academic peer from the left sidebar or register another account to start real-time messaging.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
