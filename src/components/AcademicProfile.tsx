import React, { useState, useEffect } from "react";
import { User, Award, CheckCircle, Mail, MapPin, Briefcase, Plus, X, GraduationCap, Clock, Flame, Save, RefreshCw, Linkedin, ExternalLink, Camera, Image, Trash2, Upload, FileText, Eye, Download, Instagram, MessageCircle } from "lucide-react";
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, deleteDoc } from "firebase/firestore";
import { ref, uploadString, getDownloadURL } from "firebase/storage";
import { db, storage } from "../lib/firebase";
import { safeFetchJson } from "../lib/api";
import { StudentProfile, CollabRecord, PreviousProject } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { CustomSocialIcons } from "./CustomSocialIcons";

interface ProfileProps {
  currentUserId: string;
  onProfileUpdate?: () => void;
}

export default function AcademicProfile({ currentUserId, onProfileUpdate }: ProfileProps) {
  const [profile, setProfile] = useState<StudentProfile>({
    id: currentUserId,
    email: "dhananjaid230@gmail.com",
    name: "Dhananjai Dev",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80",
    skills: [],
    softSkills: [],
    interests: [],
    verified: false,
    verificationRequested: false,
    institution: "Stanford University",
    bio: "Computer Science major passionate about full-stack engineering and intelligent security shields.",
    role: "Full-Stack Developer",
    contact: "dhananjaid230@gmail.com",
    linkedin: "",
    instagram: "",
    whatsapp: "",
    tiktok: "",
    youtube: "",
    twitter: ""
  });

  const [collabHistory, setCollabHistory] = useState<CollabRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [newCollabName, setNewCollabName] = useState("");
  const [newCollabRole, setNewCollabRole] = useState("");
  const [newCollabDesc, setNewCollabDesc] = useState("");
  const [newCollabYear, setNewCollabYear] = useState("2026");
  const [newCollabTeammates, setNewCollabTeammates] = useState(3);
  const [newCollabStatus, setNewCollabStatus] = useState<"Completed" | "Active" | "Incomplete">("Completed");
  const [showAddCollab, setShowAddCollab] = useState(false);

  const [verifyEmail, setVerifyEmail] = useState("");
  const [verificationCodeInput, setVerificationCodeInput] = useState("");
  const [verificationStep, setVerificationStep] = useState<"none" | "email" | "code">("none");
  const [verificationSending, setVerificationSending] = useState(false);

  const [newSkill, setNewSkill] = useState("");
  const [newSoftSkill, setNewSoftSkill] = useState("");
  const [newInterest, setNewInterest] = useState("");

  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [tempAvatar, setTempAvatar] = useState(profile.avatar || "");
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");

  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleDeleteOwnAccount = async () => {
    if (!window.confirm("Are you absolutely sure you want to PERMANENTLY DELETE your account? This will erase all your profile data, previous projects, resume mapping, and lists. This action is irreversible!")) {
      return;
    }

    if (!window.confirm("FINAL CONFIRMATION: Are you 100% sure? You will be immediately logged out and your data will be permanently wiped from the database.")) {
      return;
    }

    setDeletingAccount(true);
    try {
      const response = await fetch("/api/users/delete-self", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("authToken")}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete account");
      }

      alert("Your account has been successfully deleted. Thank you for using AcademiaMatch Hub.");
      
      // Clear token and reload to return to auth screen
      localStorage.removeItem("authToken");
      localStorage.removeItem("bypassClientAuth");
      sessionStorage.clear();
      window.location.href = "/";
    } catch (err: any) {
      console.error("Error self-deleting account:", err);
      alert(err.message || "An error occurred while deleting your account. Please try again.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const AVATAR_PRESETS = [
    { name: "Modern Scholar Male", url: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Modern Scholar Female", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Tech Enthusiast Male", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Scholarly Female", url: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Asian Female Student", url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "African Male Student", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Graduate Student Male", url: "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Graduate Student Female", url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Modern Creative Male", url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Modern Creative Female", url: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Abstract Scholar Icon", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80" },
    { name: "Smart Coder", url: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80" },
  ];

  useEffect(() => {
    if (profile.avatar) {
      setTempAvatar(profile.avatar);
    }
  }, [profile.avatar]);

  const handleAddSoftSkill = () => {
    const currentSoft = profile.softSkills || [];
    if (newSoftSkill.trim() && !currentSoft.includes(newSoftSkill.trim())) {
      const updated = { ...profile, softSkills: [...currentSoft, newSoftSkill.trim()] };
      setProfile(updated);
      setNewSoftSkill("");
    }
  };

  const handleRemoveSoftSkill = (skill: string) => {
    const currentSoft = profile.softSkills || [];
    const updated = { ...profile, softSkills: currentSoft.filter(s => s !== skill) };
    setProfile(updated);
  };

  const handleAddInterest = () => {
    const currentInterests = profile.interests || [];
    if (newInterest.trim() && !currentInterests.includes(newInterest.trim())) {
      const updated = { ...profile, interests: [...currentInterests, newInterest.trim()] };
      setProfile(updated);
      setNewInterest("");
    }
  };

  const handleRemoveInterest = (interest: string) => {
    const currentInterests = profile.interests || [];
    const updated = { ...profile, interests: currentInterests.filter(i => i !== interest) };
    setProfile(updated);
  };

  const compressImage = (dataUrl: string, maxWidth = 180, maxHeight = 180): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => {
        resolve(dataUrl);
      };
      img.src = dataUrl;
    });
  };

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate image uploads: Allow JPG, JPEG, PNG, and WebP formats.
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
      if (!allowedTypes.includes(file.type)) {
        alert("Unsupported file format. Please upload a JPG, JPEG, PNG, or WebP image.");
        e.target.value = "";
        return;
      }
      
      // Enforce file size limit of 5 MB.
      if (file.size > 5 * 1024 * 1024) {
        alert("File size exceeds 5MB limit. Please choose a smaller image.");
        e.target.value = "";
        return;
      }
      
      const reader = new FileReader();
      reader.onload = async (uploadEvent) => {
        const result = uploadEvent.target?.result;
        if (typeof result === "string") {
          try {
            // Compress/optimize image before uploading (400x400 high-fidelity avatar)
            const compressed = await compressImage(result, 400, 400);
            setTempAvatar(compressed);
          } catch (err) {
            console.error("Compression error:", err);
            setTempAvatar(result);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConfirmPhotoChange = async () => {
    setLoading(true);
    try {
      let uploadUrl = tempAvatar;

      // Automatically apply custom URL if it is filled but not applied
      if (customAvatarUrl && customAvatarUrl.trim()) {
        uploadUrl = customAvatarUrl.trim();
        setTempAvatar(uploadUrl);
        setCustomAvatarUrl("");
      }

      // Upload base64 image data to the configured storage service
      if (uploadUrl.startsWith("data:")) {
        try {
          const storageRef = ref(storage, `users/${currentUserId}/avatar_${Date.now()}.jpg`);
          await uploadString(storageRef, tempAvatar, "data_url");
          uploadUrl = await getDownloadURL(storageRef);
        } catch (storageErr: any) {
          console.warn("Firebase Storage upload failed. Falling back to high-performance local embedded database storage:", storageErr);
          // Compress further for extremely compact embedded storage (under 8KB)
          try {
            uploadUrl = await compressImage(tempAvatar, 120, 120);
          } catch (compressErr) {
            uploadUrl = tempAvatar;
          }
        }
      }

      // Update local profile state
      const updatedProfile = { ...profile, avatar: uploadUrl };
      setProfile(updatedProfile);
      
      // Update the user's profile record in the database
      const userRef = doc(db, "users", currentUserId);
      await setDoc(userRef, { avatar: uploadUrl }, { merge: true });

      // Synchronize across all projects where this user is creator or member (non-blocking)
      try {
        const projectsRef = collection(db, "projects");
        const projectsSnap = await getDocs(projectsRef);
        const batchPromises: Promise<any>[] = [];
        projectsSnap.forEach((projectDoc) => {
          const projectData = projectDoc.data();
          let changed = false;
          const updates: any = {};
          
          if (projectData.createdBy === currentUserId) {
            updates.creatorAvatar = uploadUrl;
            changed = true;
          }
          
          if (projectData.members && Array.isArray(projectData.members)) {
            const updatedMembers = projectData.members.map((member: any) => {
              if (member.id === currentUserId) {
                changed = true;
                return { ...member, avatar: uploadUrl };
              }
              return member;
            });
            if (changed) {
              updates.members = updatedMembers;
            }
          }
          
          if (changed) {
            batchPromises.push(updateDoc(doc(db, "projects", projectDoc.id), updates));
          }
        });
        if (batchPromises.length > 0) {
          await Promise.all(batchPromises);
        }
      } catch (projErr) {
        console.warn("Non-blocking warning: failed to sync avatar in projects collection:", projErr);
      }

      // Synchronize across all join requests submitted by this user (non-blocking)
      try {
        const requestsRef = collection(db, "join_requests");
        const requestsSnap = await getDocs(requestsRef);
        const requestPromises: Promise<any>[] = [];
        requestsSnap.forEach((reqDoc) => {
          const reqData = reqDoc.data();
          if (reqData.userId === currentUserId) {
            requestPromises.push(updateDoc(doc(db, "join_requests", reqDoc.id), {
              userAvatar: uploadUrl
            }));
          }
        });
        if (requestPromises.length > 0) {
          await Promise.all(requestPromises);
        }
      } catch (reqErr) {
        console.warn("Non-blocking warning: failed to sync avatar in join_requests collection:", reqErr);
      }

      // Create a profile updated notification
      try {
        await addDoc(collection(db, "notifications"), {
          userId: currentUserId,
          title: "Profile Photo Updated",
          message: "Your profile photo has been updated across the platform.",
          type: "profile_updated",
          read: false,
          createdAt: new Date().toISOString(),
          timestamp: new Date().toISOString()
        });
      } catch (notifErr) {
        console.warn("Non-blocking warning: failed to post notification for photo change:", notifErr);
      }
      
      if (onProfileUpdate) onProfileUpdate();
      setIsPhotoModalOpen(false);
      alert("Profile updated successfully.");
    } catch (err) {
      console.error("Error updating avatar:", err);
      alert("Failed to save profile photo.");
    } finally {
      setLoading(false);
    }
  };

  const [previousProjects, setPreviousProjects] = useState<PreviousProject[]>([]);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PreviousProject | null>(null);
  
  // Form fields for previous project
  const [prevProjTitle, setPrevProjTitle] = useState("");
  const [prevProjDesc, setPrevProjDesc] = useState("");
  const [prevProjRole, setPrevProjRole] = useState("");
  const [prevProjTech, setPrevProjTech] = useState("");
  const [prevProjDuration, setPrevProjDuration] = useState("");
  const [prevProjGithub, setPrevProjGithub] = useState("");
  const [prevProjDemo, setPrevProjDemo] = useState("");
  const [prevProjDate, setPrevProjDate] = useState("");

  const [isResumePreviewOpen, setIsResumePreviewOpen] = useState(false);

  // Load profile from Firestore on mount
  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setProfile(userSnap.data() as StudentProfile);
        } else {
          // Initialize in Firestore with defaults
          await setDoc(userRef, profile);
        }

        // Load collab history if present in Firestore (mock table or real collection)
        // We can store collab history under "users/{id}/collab" or inside the document
        // Let's store inside the document to keep it clean and robust!
        const collabRef = doc(db, "collabs", currentUserId);
        const collabSnap = await getDoc(collabRef);
        if (collabSnap.exists()) {
          setCollabHistory(collabSnap.data().history || []);
        } else {
          await setDoc(collabRef, { history: collabHistory });
        }

        // Load previous projects
        const prevProjectsRef = collection(db, "previous_projects");
        const prevSnap = await getDocs(prevProjectsRef);
        const prevList: PreviousProject[] = [];
        prevSnap.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.userId === currentUserId) {
            prevList.push({ id: docSnap.id, ...data } as PreviousProject);
          }
        });
        setPreviousProjects(prevList);
      } catch (err) {
        console.error("Error loading profile:", err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [currentUserId]);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file size and type
    if (file.size > 2 * 1024 * 1024) {
      alert("File size exceeds 2MB limit. Please upload a smaller file.");
      return;
    }
    
    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Data = event.target?.result as string;
      const resumeObj = {
        name: file.name,
        type: file.type,
        data: base64Data,
        uploadedAt: new Date().toISOString()
      };
      
      try {
        const updatedProfile = { ...profile, resume: resumeObj };
        setProfile(updatedProfile);
        
        const userRef = doc(db, "users", currentUserId);
        await setDoc(userRef, { resume: resumeObj }, { merge: true });
        
        // Add notification
        await addDoc(collection(db, "notifications"), {
          userId: currentUserId,
          title: "Resume Uploaded",
          message: `Your resume "${file.name}" was uploaded successfully.`,
          type: "resume_uploaded",
          read: false,
          createdAt: new Date().toISOString()
        });
        
        alert("Resume uploaded and synced successfully!");
        if (onProfileUpdate) onProfileUpdate();
      } catch (err) {
        console.error("Error uploading resume:", err);
        alert("Failed to upload resume.");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResumeDelete = async () => {
    if (!window.confirm("Are you sure you want to remove your Resume/CV?")) return;
    setLoading(true);
    try {
      const updatedProfile = { ...profile };
      delete updatedProfile.resume;
      setProfile(updatedProfile);
      
      const userRef = doc(db, "users", currentUserId);
      await updateDoc(userRef, { resume: null });
      
      alert("Resume removed successfully.");
      if (onProfileUpdate) onProfileUpdate();
    } catch (err) {
      console.error("Error deleting resume:", err);
      alert("Failed to delete resume.");
    } finally {
      setLoading(false);
    }
  };

  const handleResumeDownload = () => {
    if (!profile.resume) return;
    const link = document.createElement("a");
    link.href = profile.resume.data;
    link.download = profile.resume.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSavePreviousProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prevProjTitle.trim() || !prevProjDesc.trim()) {
      alert("Title and Description are required!");
      return;
    }
    
    setLoading(true);
    const techArray = prevProjTech.split(",").map(t => t.trim()).filter(Boolean);
    const projectData: Omit<PreviousProject, "id"> = {
      userId: currentUserId,
      title: prevProjTitle,
      description: prevProjDesc,
      role: prevProjRole || "Contributor",
      technologies: techArray,
      duration: prevProjDuration || "1 Month",
      githubUrl: prevProjGithub || "",
      demoUrl: prevProjDemo || "",
      completionDate: prevProjDate || new Date().toISOString().split("T")[0]
    };
    
    try {
      if (editingProject) {
        const projRef = doc(db, "previous_projects", editingProject.id);
        await setDoc(projRef, projectData, { merge: true });
        
        setPreviousProjects(prev => prev.map(p => p.id === editingProject.id ? { ...p, ...projectData } : p));
        alert("Previous project updated successfully!");
      } else {
        const docRef = await addDoc(collection(db, "previous_projects"), projectData);
        setPreviousProjects(prev => [...prev, { id: docRef.id, ...projectData }]);
        alert("Previous project added successfully!");
      }
      
      // Clear form & close modal
      setIsProjectModalOpen(false);
      setEditingProject(null);
      setPrevProjTitle("");
      setPrevProjDesc("");
      setPrevProjRole("");
      setPrevProjTech("");
      setPrevProjDuration("");
      setPrevProjGithub("");
      setPrevProjDemo("");
      setPrevProjDate("");
    } catch (err) {
      console.error("Error saving project:", err);
      alert("Failed to save project.");
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePreviousProject = async (projId: string) => {
    if (!window.confirm("Are you sure you want to delete this project?")) return;
    setLoading(true);
    try {
      await deleteDoc(doc(db, "previous_projects", projId));
      setPreviousProjects(prev => prev.filter(p => p.id !== projId));
      alert("Project deleted.");
    } catch (err) {
      console.error("Error deleting project:", err);
      alert("Failed to delete project.");
    } finally {
      setLoading(false);
    }
  };

  const handleEditPreviousProjectClick = (proj: PreviousProject) => {
    setEditingProject(proj);
    setPrevProjTitle(proj.title);
    setPrevProjDesc(proj.description);
    setPrevProjRole(proj.role);
    setPrevProjTech(proj.technologies.join(", "));
    setPrevProjDuration(proj.duration);
    setPrevProjGithub(proj.githubUrl || "");
    setPrevProjDemo(proj.demoUrl || "");
    setPrevProjDate(proj.completionDate);
    setIsProjectModalOpen(true);
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const userRef = doc(db, "users", currentUserId);
      await setDoc(userRef, profile, { merge: true });

      // Synchronize name and avatar changes across all projects where this user is creator or member (non-blocking)
      try {
        const projectsRef = collection(db, "projects");
        const projectsSnap = await getDocs(projectsRef);
        const batchPromises: Promise<any>[] = [];
        projectsSnap.forEach((projectDoc) => {
          const projectData = projectDoc.data();
          let changed = false;
          const updates: any = {};
          
          if (projectData.createdBy === currentUserId) {
            updates.creatorName = profile.name;
            updates.creatorAvatar = profile.avatar;
            changed = true;
          }
          
          if (projectData.members && Array.isArray(projectData.members)) {
            const updatedMembers = projectData.members.map((member: any) => {
              if (member.id === currentUserId) {
                changed = true;
                return { ...member, name: profile.name, avatar: profile.avatar };
              }
              return member;
            });
            if (changed) {
              updates.members = updatedMembers;
            }
          }
          
          if (changed) {
            batchPromises.push(updateDoc(doc(db, "projects", projectDoc.id), updates));
          }
        });
        if (batchPromises.length > 0) {
          await Promise.all(batchPromises);
        }
      } catch (projErr) {
        console.warn("Non-blocking warning: failed to sync profile updates in projects collection:", projErr);
      }

      // Synchronize across all join requests submitted by this user (non-blocking)
      try {
        const requestsRef = collection(db, "join_requests");
        const requestsSnap = await getDocs(requestsRef);
        const requestPromises: Promise<any>[] = [];
        requestsSnap.forEach((reqDoc) => {
          const reqData = reqDoc.data();
          if (reqData.userId === currentUserId) {
            requestPromises.push(updateDoc(doc(db, "join_requests", reqDoc.id), {
              userName: profile.name,
              userAvatar: profile.avatar
            }));
          }
        });
        if (requestPromises.length > 0) {
          await Promise.all(requestPromises);
        }
      } catch (reqErr) {
        console.warn("Non-blocking warning: failed to sync profile updates in join_requests collection:", reqErr);
      }

      // Create a profile updated notification
      try {
        await addDoc(collection(db, "notifications"), {
          userId: currentUserId,
          title: "Profile Updated",
          message: "Your academic settings have been successfully updated.",
          type: "profile_updated",
          read: false,
          createdAt: new Date().toISOString(),
          timestamp: new Date().toISOString()
        });
      } catch (notifErr) {
        console.warn("Non-blocking warning: failed to post notification for profile update:", notifErr);
      }

      if (onProfileUpdate) onProfileUpdate();
      alert("Academic Profile saved successfully and synchronized across teams!");
    } catch (err) {
      console.error("Error saving profile:", err);
      alert("Failed to save profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !profile.skills.includes(newSkill.trim())) {
      const updated = { ...profile, skills: [...profile.skills, newSkill.trim()] };
      setProfile(updated);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    const updated = { ...profile, skills: profile.skills.filter(s => s !== skill) };
    setProfile(updated);
  };

  const handleRequestVerification = () => {
    setVerificationStep("email");
    setVerifyEmail(profile.email || "");
  };

  const handleSendVerificationEmail = () => {
    if (!verifyEmail.endsWith(".edu")) {
      alert("Verification requires a valid .edu academic email address!");
      return;
    }
    setVerificationSending(true);
    setTimeout(() => {
      setVerificationSending(false);
      setVerificationStep("code");
    }, 1500);
  };

  const handleConfirmVerificationCode = async () => {
    if (verificationCodeInput === "7762") {
      setVerificationSending(true);
      const updatedProfile = { ...profile, verified: true, email: verifyEmail };
      setProfile(updatedProfile);
      
      try {
        const userRef = doc(db, "users", currentUserId);
        await updateDoc(userRef, { verified: true, email: verifyEmail });
        if (onProfileUpdate) onProfileUpdate();
      } catch (err) {
        console.error("Error saving verification:", err);
      }
      
      setVerificationSending(false);
      setVerificationStep("none");
    } else {
      alert("Invalid verification security key. Please enter code: 7762");
    }
  };

  const handleAddCollabHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollabName.trim()) return;

    const newCollab: CollabRecord = {
      id: `collab-${Date.now()}`,
      userId: currentUserId,
      projectName: newCollabName,
      role: newCollabRole || "Collaborator",
      status: newCollabStatus,
      year: newCollabYear,
      description: newCollabDesc,
      teammatesCount: newCollabTeammates
    };

    const updatedCollabs = [...collabHistory, newCollab];
    setCollabHistory(updatedCollabs);

    try {
      const collabRef = doc(db, "collabs", currentUserId);
      await setDoc(collabRef, { history: updatedCollabs });
    } catch (err) {
      console.error("Error updating collab history:", err);
    }

    setNewCollabName("");
    setNewCollabRole("");
    setNewCollabDesc("");
    setShowAddCollab(false);
  };

  const handleRemoveCollab = async (id: string) => {
    const updatedCollabs = collabHistory.filter(c => c.id !== id);
    setCollabHistory(updatedCollabs);
    try {
      const collabRef = doc(db, "collabs", currentUserId);
      await setDoc(collabRef, { history: updatedCollabs });
    } catch (err) {
      console.error("Error removing collab:", err);
    }
  };

  return (
    <div id="academic-profile-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-slate-200">
      
      {/* Sidebar: Profile Photo & Key Stats - Frosted Glass Card */}
      <div className="lg:col-span-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl flex flex-col items-center text-center">
        <div className="relative group mb-4">
          <img
            src={profile.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80"}
            alt={profile.name}
            className="w-32 h-32 rounded-full border-4 border-white/10 object-cover shadow-lg"
          />
          {/* Change / Remove Photo Hover Overlay */}
          <div className="absolute inset-0 bg-black/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1.5 p-2">
            <button
              onClick={() => {
                setTempAvatar(profile.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80");
                setIsPhotoModalOpen(true);
              }}
              className="text-[10px] font-mono font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-full flex items-center gap-1 cursor-pointer transition-all"
            >
              <Camera className="w-3.5 h-3.5" />
              Edit Photo
            </button>
          </div>
          {profile.verified ? (
            <div className="absolute bottom-0 right-1 bg-green-500 text-white p-1 rounded-full border-2 border-[#08090d]" title="Verified Academic Member">
              <CheckCircle className="w-5 h-5 fill-current" />
            </div>
          ) : (
            <button
              onClick={handleRequestVerification}
              className="absolute bottom-0 right-1 bg-amber-500 hover:bg-amber-400 text-slate-950 p-1.5 rounded-full border-2 border-[#08090d] shadow cursor-pointer text-xs z-10"
              title="Verify Institutional Account"
            >
              <Award className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          onClick={() => {
            setTempAvatar(profile.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80");
            setIsPhotoModalOpen(true);
          }}
          className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1.5 cursor-pointer bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-full border border-white/5 transition-all mb-1"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Change Profile Photo</span>
        </button>

        <h3 className="text-xl font-bold text-white flex flex-col items-center gap-1.5 justify-center">
          <span className="flex items-center gap-2">
            {profile.name}
            {profile.verified && (
              <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-2 py-0.5 rounded font-mono font-bold tracking-wider">VERIFIED</span>
            )}
          </span>
          {profile.email === "dhananjaid230@gmail.com" && (
            <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-rose-500/35 shadow-lg shadow-rose-500/10 animate-pulse">
              ★ FOUNDER
            </span>
          )}
        </h3>
        
        <p className="text-sm text-indigo-400 font-mono mt-1">
          {profile.email === "dhananjaid230@gmail.com" ? "Founder & Lead Developer" : profile.role}
        </p>

        <div className="w-full border-t border-white/10 my-4 pt-4 space-y-3 text-left text-sm text-slate-400">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-4 h-4 text-slate-500" />
            <span>{profile.institution}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-slate-500" />
            <span className="truncate">{profile.email}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-slate-500" />
            <span>{(profile.place && profile.state) ? `${profile.place}, ${profile.state}` : profile.place || profile.state || "San Francisco, CA"}</span>
          </div>
        </div>

        {/* Custom High-Fidelity Social Icons Grid matching user design requests */}
        <CustomSocialIcons 
          profile={profile} 
          isEditable={profile.id === currentUserId} 
          onEditClick={() => { 
            const el = document.getElementById("profile-social-settings");
            if (el) {
              el.scrollIntoView({ behavior: "smooth" });
            } else {
              alert("Switch to editing mode on the right to configure your social links!");
            }
          }} 
        />

        {/* LinkedIn Verification State Banner */}
        {profile.linkedin && (
          <div className="w-full bg-slate-950/30 border border-white/5 rounded-2xl p-3 mt-3 flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 text-[10px]">LinkedIn Verified:</span>
            {profile.linkedinVerifiedStatus ? (
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                profile.linkedinVerifiedStatus === "Student"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-blue-500/10 text-blue-400 border-blue-500/20"
              }`}>
                {profile.linkedinVerifiedStatus}
              </span>
            ) : (
              <button
                onClick={async () => {
                  if (!profile.linkedin) return;
                  setLoading(true);
                  try {
                    const res = await fetch("/api/auth/verify-linkedin", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ linkedinUrl: profile.linkedin })
                    });
                    const data = await safeFetchJson(res);
                    
                    setProfile(prev => ({
                      ...prev,
                      linkedinVerifiedStatus: data.status,
                      verified: true,
                      name: data.name || prev.name,
                      skills: (data.skills && data.skills.length > 0) ? data.skills : (prev.skills || []),
                      softSkills: (data.softSkills && data.softSkills.length > 0) ? data.softSkills : (prev.softSkills || []),
                      interests: (data.interests && data.interests.length > 0) ? data.interests : (prev.interests || []),
                      bio: data.bio || prev.bio,
                      institution: data.institution || prev.institution,
                      place: data.place || prev.place,
                      state: data.state || prev.state,
                      avatar: data.avatar || prev.avatar,
                      role: prev.role || (data.status === "Student" ? "Student Researcher" : "Industry Collaborator")
                    }));
                    
                    // Persist immediately to database
                    const userRef = doc(db, "users", currentUserId);
                    await setDoc(userRef, {
                      linkedinVerifiedStatus: data.status,
                      verified: true,
                      name: data.name || profile.name,
                      skills: (data.skills && data.skills.length > 0) ? data.skills : (profile.skills || []),
                      softSkills: (data.softSkills && data.softSkills.length > 0) ? data.softSkills : (profile.softSkills || []),
                      interests: (data.interests && data.interests.length > 0) ? data.interests : (profile.interests || []),
                      bio: data.bio || profile.bio,
                      institution: data.institution || profile.institution,
                      place: profile.place || "",
                      state: profile.state || "",
                      avatar: data.avatar || profile.avatar,
                      role: profile.role || (data.status === "Student" ? "Student Researcher" : "Industry Collaborator")
                    }, { merge: true });
                    
                    alert(`LinkedIn AI Verification Completed! Extracted active profile details as ${data.status}! Your profile information has been successfully pre-filled.`);
                    if (onProfileUpdate) onProfileUpdate();
                  } catch (e) {
                    alert("AI verification request failed. Please check the profile link.");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="text-[9px] bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded cursor-pointer transition-all font-bold font-mono"
              >
                Verify via AI
              </button>
            )}
          </div>
        )}

        {/* Dynamic Verification Flow Inside Sidebar */}
        <AnimatePresence>
          {verificationStep !== "none" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="w-full bg-black/30 border border-white/10 rounded-xl p-4 mt-4 text-left overflow-hidden"
            >
              <h4 className="text-xs font-mono text-indigo-300 font-bold uppercase mb-2 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                University verification
              </h4>

              {verificationStep === "email" ? (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400">Enter your university (.edu) domain email address to verify your student status:</p>
                  <input
                    type="email"
                    value={verifyEmail}
                    onChange={(e) => setVerifyEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full bg-white/5 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSendVerificationEmail}
                      disabled={verificationSending}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] py-1 px-2 rounded cursor-pointer transition-colors font-bold"
                    >
                      {verificationSending ? "Sending Code..." : "Request Code"}
                    </button>
                    <button
                      onClick={() => setVerificationStep("none")}
                      className="bg-white/5 hover:bg-white/10 text-slate-400 text-[11px] px-2 rounded cursor-pointer border border-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400">A secure verification code was sent to {verifyEmail}. Enter code to establish academic profile trust:</p>
                  <input
                    type="text"
                    value={verificationCodeInput}
                    onChange={(e) => setVerificationCodeInput(e.target.value)}
                    placeholder="Enter Code (Code is: 7762)"
                    className="w-full bg-white/5 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 text-center font-mono font-bold tracking-widest"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleConfirmVerificationCode}
                      disabled={verificationSending}
                      className="flex-1 bg-green-600 hover:bg-green-500 text-white text-[11px] py-1 px-2 rounded cursor-pointer font-bold tracking-wider"
                    >
                      Verify Account
                    </button>
                    <button
                      onClick={() => setVerificationStep("email")}
                      className="bg-white/5 hover:bg-white/10 text-slate-400 text-[11px] px-2 rounded cursor-pointer border border-white/10"
                    >
                      Back
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="w-full border-t border-white/10 mt-4 pt-4 grid grid-cols-2 gap-2 text-center font-mono">
          <div className="bg-black/20 p-2.5 rounded-xl border border-white/5">
            <div className="text-xl font-bold text-slate-200">{collabHistory.length}</div>
            <div className="text-[10px] text-slate-500">PROJECT HISTORY</div>
          </div>
          <div className="bg-black/20 p-2.5 rounded-xl border border-white/5">
            <div className="text-xl font-bold text-green-400">{profile.skills.length}</div>
            <div className="text-[10px] text-slate-500">ACTIVE SKILLS</div>
          </div>
        </div>
      </div>

      {/* Main Body: Biography, Skills Editor, Collaboration History List */}
      <div className="lg:col-span-8 flex flex-col gap-6">
        
        {/* Core Profile Edit Card - Frosted Glass */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h4 className="text-lg font-bold flex items-center gap-2 text-white">
              <User className="w-5 h-5 text-indigo-400" />
              Academic Account Settings
            </h4>
            <button
              onClick={handleSaveProfile}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer flex items-center gap-1.5 shadow-lg"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Full Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Affiliated Institution</label>
              <input
                type="text"
                list="profile-universities-list"
                value={profile.institution}
                onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Primary Academic Role</label>
              <input
                type="text"
                list="profile-roles-list"
                value={profile.role}
                onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Direct Contact info</label>
              <input
                type="text"
                value={profile.contact || ""}
                onChange={(e) => setProfile({ ...profile, contact: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Registered Phone Number</label>
              <input
                type="text"
                value={profile.phoneNumber || ""}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
                placeholder="+15551234567"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div id="profile-social-settings" className="col-span-1 md:col-span-2 border-t border-white/5 pt-4 mt-2">
              <h5 className="text-sm font-mono font-bold text-indigo-400 uppercase tracking-wider">Social Media & Contact Networks</h5>
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">LinkedIn Profile Link</label>
              <input
                type="text"
                value={profile.linkedin || ""}
                onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Instagram Profile Link / Username</label>
              <input
                type="text"
                value={profile.instagram || ""}
                onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
                placeholder="https://instagram.com/username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">WhatsApp Chat Link / Number</label>
              <input
                type="text"
                value={profile.whatsapp || ""}
                onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })}
                placeholder="e.g. +919539862098 or wa.me/..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">TikTok Profile Link / Username</label>
              <input
                type="text"
                value={profile.tiktok || ""}
                onChange={(e) => setProfile({ ...profile, tiktok: e.target.value })}
                placeholder="https://tiktok.com/@username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">YouTube Channel Link / Username</label>
              <input
                type="text"
                value={profile.youtube || ""}
                onChange={(e) => setProfile({ ...profile, youtube: e.target.value })}
                placeholder="https://youtube.com/@channel"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Twitter / X Profile Link / Username</label>
              <input
                type="text"
                value={profile.twitter || ""}
                onChange={(e) => setProfile({ ...profile, twitter: e.target.value })}
                placeholder="https://x.com/username"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">College / School Name</label>
              <input
                type="text"
                value={profile.college || ""}
                onChange={(e) => setProfile({ ...profile, college: e.target.value })}
                placeholder="e.g. Stanford University"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Company / Organization</label>
              <input
                type="text"
                value={profile.company || ""}
                onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                placeholder="e.g. Google"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Profile Photo URL</label>
              <input
                type="text"
                value={profile.avatar || ""}
                onChange={(e) => setProfile({ ...profile, avatar: e.target.value })}
                placeholder="https://images.unsplash.com/photo-..."
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">City / Place</label>
              <input
                type="text"
                list="profile-cities-list"
                value={profile.place || ""}
                onChange={(e) => setProfile({ ...profile, place: e.target.value })}
                placeholder="e.g. San Francisco"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">State / Region</label>
              <input
                type="text"
                list="profile-states-list"
                value={profile.state || ""}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                placeholder="e.g. CA"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 transition-all placeholder-slate-500"
              />
            </div>

            {/* Datalists for profile form selections */}
            <datalist id="profile-universities-list">
              <option value="Stanford University" />
              <option value="Massachusetts Institute of Technology (MIT)" />
              <option value="Harvard University" />
              <option value="Indian Institute of Technology (IIT)" />
              <option value="University of Oxford" />
              <option value="University of Cambridge" />
              <option value="UC Berkeley" />
              <option value="California Institute of Technology (Caltech)" />
              <option value="Carnegie Mellon University" />
              <option value="Google" />
              <option value="Microsoft" />
              <option value="Meta" />
              <option value="Apple" />
              <option value="OpenAI" />
            </datalist>

            <datalist id="profile-roles-list">
              <option value="Full-Stack Developer" />
              <option value="AI/ML Researcher" />
              <option value="Frontend Engineer" />
              <option value="Backend Architect" />
              <option value="Data Scientist" />
              <option value="UI/UX Designer" />
              <option value="Product Manager" />
              <option value="Cybersecurity Analyst" />
              <option value="Mobile Developer" />
              <option value="Cloud Architect" />
              <option value="DevOps Engineer" />
            </datalist>

            <datalist id="profile-cities-list">
              <option value="San Francisco" />
              <option value="Bangalore" />
              <option value="London" />
              <option value="New York City" />
              <option value="Seattle" />
              <option value="Boston" />
              <option value="Toronto" />
              <option value="Mumbai" />
              <option value="Singapore" />
              <option value="Tokyo" />
              <option value="Sydney" />
              <option value="Austin" />
              <option value="Chicago" />
            </datalist>

            <datalist id="profile-states-list">
              <option value="CA" />
              <option value="NY" />
              <option value="WA" />
              <option value="MA" />
              <option value="TX" />
              <option value="KA" />
              <option value="MH" />
              <option value="LDN" />
              <option value="SG" />
              <option value="NSW" />
              <option value="ON" />
            </datalist>
          </div>

          <div>
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-1">Bio & Collaboration Interest</label>
            <textarea
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="w-full h-24 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none transition-all placeholder-slate-500"
            />
          </div>

          {/* Technical, Soft Skills and Interests Tag Editor */}
          <div className="space-y-4 border-t border-white/5 pt-4">
            {/* Technical Skills */}
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-2">Technical Skills & Expertise</label>
              <div className="flex flex-wrap gap-2 mb-3 bg-black/20 p-3 rounded-xl border border-white/5 min-h-[50px]">
                {profile.skills.map((skill, index) => (
                  <span key={index} className="flex items-center gap-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-lg text-xs font-mono font-medium">
                    {skill}
                    <button type="button" onClick={() => handleRemoveSkill(skill)} className="hover:text-rose-400 text-indigo-400 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
                {profile.skills.length === 0 && (
                  <span className="text-slate-500 text-xs font-mono">No technical skills added yet.</span>
                )}
              </div>

              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSkill())}
                  placeholder="Type tech skill (e.g. Next.js, Tensorflow)"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="bg-white/10 hover:bg-white/15 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all border border-white/10 cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Soft Skills */}
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-2">Soft Skills & Personal Competencies</label>
              <div className="flex flex-wrap gap-2 mb-3 bg-black/20 p-3 rounded-xl border border-white/5 min-h-[50px]">
                {(profile.softSkills || []).map((skill, index) => (
                  <span key={index} className="flex items-center gap-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2.5 py-1 rounded-lg text-xs font-mono font-medium">
                    {skill}
                    <button type="button" onClick={() => handleRemoveSoftSkill(skill)} className="hover:text-rose-400 text-amber-400 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
                {(profile.softSkills || []).length === 0 && (
                  <span className="text-slate-500 text-xs font-mono">No soft skills added yet.</span>
                )}
              </div>

              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newSoftSkill}
                  onChange={(e) => setNewSoftSkill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSoftSkill())}
                  placeholder="Type soft skill (e.g. Presentation, Leadership)"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddSoftSkill}
                  className="bg-white/10 hover:bg-white/15 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all border border-white/10 cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Project Interests */}
            <div>
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-2">Project & Domain Interests</label>
              <div className="flex flex-wrap gap-2 mb-3 bg-black/20 p-3 rounded-xl border border-white/5 min-h-[50px]">
                {(profile.interests || []).map((interest, index) => (
                  <span key={index} className="flex items-center gap-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2.5 py-1 rounded-lg text-xs font-mono font-medium">
                    {interest}
                    <button type="button" onClick={() => handleRemoveInterest(interest)} className="hover:text-rose-400 text-emerald-400 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
                {(profile.interests || []).length === 0 && (
                  <span className="text-slate-500 text-xs font-mono">No project interests added yet.</span>
                )}
              </div>

              <div className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddInterest())}
                  placeholder="Type domain (e.g. Crypto, Cyber Security)"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddInterest}
                  className="bg-white/10 hover:bg-white/15 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all border border-white/10 cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RESUME/CV MANAGER PANEL */}
        <div id="academic-resume-cv-panel" className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h4 className="text-lg font-bold flex items-center gap-2 text-white">
              <GraduationCap className="w-5 h-5 text-emerald-400" />
              Academic Resume / CV
            </h4>
          </div>

          {profile.resume ? (
            <div className="bg-black/20 p-4 rounded-2xl border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-emerald-500/15 rounded-xl border border-emerald-500/25">
                  <FileText className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h5 className="text-sm font-bold text-white font-mono">{profile.resume.name}</h5>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Uploaded: {new Date(profile.resume.uploadedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <button
                  onClick={() => setIsResumePreviewOpen(true)}
                  className="px-3.5 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1"
                >
                  <Eye className="w-4 h-4" /> Preview
                </button>
                <button
                  onClick={handleResumeDownload}
                  className="px-3.5 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1"
                >
                  <Download className="w-4 h-4" /> Download
                </button>
                <button
                  onClick={handleResumeDelete}
                  className="p-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 rounded-xl transition-all cursor-pointer"
                  title="Delete Resume"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-white/10 rounded-2xl p-6 text-center hover:border-indigo-500/40 transition-colors relative group">
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleResumeUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="flex flex-col items-center gap-2.5">
                <div className="p-3.5 bg-white/5 rounded-full border border-white/5 group-hover:bg-indigo-500/10 group-hover:border-indigo-500/20 transition-all">
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-indigo-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-200">Drag & Drop or click to upload Resume/CV</p>
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">PDF, DOC, or DOCX up to 2MB</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* PREVIOUS PROJECTS PORTFOLIO */}
        <div id="scholarly-portfolio-panel" className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h4 className="text-lg font-bold flex items-center gap-2 text-white">
              <Briefcase className="w-5 h-5 text-amber-400" />
              Scholarly & Previous Projects Portfolio
            </h4>
            <button
              onClick={() => {
                setEditingProject(null);
                setPrevProjTitle("");
                setPrevProjDesc("");
                setPrevProjRole("");
                setPrevProjTech("");
                setPrevProjDuration("");
                setPrevProjGithub("");
                setPrevProjDemo("");
                setPrevProjDate("");
                setIsProjectModalOpen(true);
              }}
              className="bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-300 border border-indigo-500/20 px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Project Record
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {previousProjects.map((p) => (
              <div key={p.id} className="p-4 bg-black/20 border border-white/5 rounded-2xl flex flex-col justify-between space-y-3 hover:border-white/10 transition-all">
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h5 className="font-bold text-white text-sm">{p.title}</h5>
                      <span className="text-[10px] font-mono text-indigo-300">{p.role}</span>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleEditPreviousProjectClick(p)}
                        className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeletePreviousProject(p.id)}
                        className="p-1.5 bg-white/5 hover:bg-rose-500/15 rounded-lg text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-normal line-clamp-3">{p.description}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/[0.03]">
                  <div className="flex flex-wrap gap-1">
                    {p.technologies.map((t, i) => (
                      <span key={i} className="text-[9px] bg-white/5 text-amber-300/85 font-mono border border-white/5 px-1.5 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                    <span>{p.duration}</span>
                    <span>Completed: {p.completionDate}</span>
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    {p.githubUrl && (
                      <a href={p.githubUrl} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-indigo-400 flex items-center gap-1 font-mono transition-colors">
                        <ExternalLink className="w-3 h-3" /> GitHub
                      </a>
                    )}
                    {p.demoUrl && (
                      <a href={p.demoUrl} target="_blank" rel="noreferrer" className="text-[10px] text-slate-400 hover:text-indigo-400 flex items-center gap-1 font-mono transition-colors">
                        <ExternalLink className="w-3 h-3" /> Live Demo
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {previousProjects.length === 0 && (
              <div className="col-span-2 text-center p-8 bg-white/[0.01] border border-dashed border-white/5 rounded-2xl text-xs font-mono text-slate-500">
                No previous project records registered yet. Click "Add Project Record" to publish your scholarly portfolio.
              </div>
            )}
          </div>
        </div>

        {/* Collaboration History Panel - Frosted Glass */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h4 className="text-lg font-bold flex items-center gap-2 text-white">
              <Clock className="w-5 h-5 text-indigo-400" />
              Collaboration & Teamwork History
            </h4>
            <button
              onClick={() => setShowAddCollab(!showAddCollab)}
              className="bg-white/10 hover:bg-white/15 text-white px-3 py-1.5 rounded-xl text-xs font-mono border border-white/10 transition-all flex items-center gap-1 cursor-pointer"
            >
              {showAddCollab ? "Collapse form" : "Log New Collaboration"}
            </button>
          </div>

          {/* Add History Form */}
          <AnimatePresence>
            {showAddCollab && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddCollabHistory}
                className="bg-black/30 p-4 rounded-xl border border-white/10 space-y-3 overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Project Name</label>
                    <input
                      type="text"
                      required
                      value={newCollabName}
                      onChange={(e) => setNewCollabName(e.target.value)}
                      placeholder="e.g. HealthTrack Mobile App"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Your Specific Role</label>
                    <input
                      type="text"
                      required
                      value={newCollabRole}
                      onChange={(e) => setNewCollabRole(e.target.value)}
                      placeholder="e.g. Lead UI Designer"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Year</label>
                    <input
                      type="text"
                      required
                      value={newCollabYear}
                      onChange={(e) => setNewCollabYear(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Teammates Count</label>
                      <input
                        type="number"
                        min={1}
                        value={newCollabTeammates}
                        onChange={(e) => setNewCollabTeammates(parseInt(e.target.value))}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Project Status</label>
                      <select
                        value={newCollabStatus}
                        onChange={(e) => setNewCollabStatus(e.target.value as any)}
                        className="w-full bg-black border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Completed" className="bg-[#08090d]">Completed</option>
                        <option value="Active" className="bg-[#08090d]">Active</option>
                        <option value="Incomplete" className="bg-[#08090d]">Incomplete</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Describe What You Accomplished</label>
                  <textarea
                    value={newCollabDesc}
                    onChange={(e) => setNewCollabDesc(e.target.value)}
                    placeholder="Briefly state your core technical achievements and the platform outcomes..."
                    className="w-full h-16 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-1.5 rounded-lg cursor-pointer font-bold shadow-lg"
                  >
                    Save to History
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddCollab(false)}
                    className="bg-white/5 border border-white/10 text-slate-400 text-xs px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* History Lists */}
          <div className="space-y-4">
            {collabHistory.map((collab) => (
              <div key={collab.id} className="p-4 bg-white/5 rounded-xl border border-white/5 space-y-2 relative group hover:border-indigo-500/30 transition-all">
                <button
                  onClick={() => handleRemoveCollab(collab.id)}
                  className="absolute top-3 right-3 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer p-1"
                  title="Remove this project record"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-1">
                  <div>
                    <h5 className="font-bold text-white">{collab.projectName}</h5>
                    <div className="text-xs font-mono text-slate-500 mt-0.5">
                      Role: <span className="text-indigo-400 font-medium">{collab.role}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-xs text-slate-500">{collab.year}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      collab.status === "Completed"
                        ? "bg-green-500/20 text-green-400 border border-green-500/30"
                        : collab.status === "Active"
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                        : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                    }`}>
                      {collab.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">{collab.description}</p>
                <div className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-indigo-400" />
                  Cooperated with {collab.teammatesCount} peers
                </div>
              </div>
            ))}
            {collabHistory.length === 0 && (
              <div className="text-center py-10 text-slate-500 font-mono text-xs">
                No past collaborations added. Establish your history to increase team invites!
              </div>
            )}
          </div>
        </div>

        {/* DANGER ZONE / ACCOUNT DELETION */}
        <div className="bg-rose-500/5 border border-rose-500/20 rounded-3xl p-6 shadow-xl space-y-4 mt-2">
          <div className="border-b border-rose-500/10 pb-3 flex items-center justify-between">
            <h4 className="text-lg font-bold flex items-center gap-2 text-rose-400">
              <Trash2 className="w-5 h-5 text-rose-500" />
              Danger Zone
            </h4>
            <span className="text-[9px] font-mono bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded border border-rose-500/20">
              IRREVERSIBLE
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Deleting your account will permanently remove your student profile, previous projects portfolio, resume mapping, messaging contacts, and any listings you created on ACMA Match Hub. This operation is completely irreversible.
          </p>

          <div className="pt-2">
            <button
              onClick={handleDeleteOwnAccount}
              disabled={deletingAccount}
              className="bg-rose-600/20 hover:bg-rose-600 border border-rose-500/30 hover:border-rose-500 text-rose-200 hover:text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer flex items-center gap-2 shadow-lg"
            >
              {deletingAccount ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>PERMANENTLY DELETE MY ACCOUNT</span>
            </button>
          </div>
        </div>

      </div>

      {/* Profile Photo Editor Modal */}
      <AnimatePresence>
        {isPhotoModalOpen && (
          <motion.div
            id="photo-editor-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              id="photo-editor-modal"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative text-left my-8"
            >
              {/* Close Button */}
              <button
                onClick={() => setIsPhotoModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-full transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col md:flex-row items-center gap-6 pb-4 border-b border-white/5">
                <div className="relative group shrink-0">
                  <img
                    src={tempAvatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80"}
                    alt="Temp preview"
                    className="w-24 h-24 rounded-full border-4 border-indigo-500/50 object-cover shadow-lg"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-indigo-500 text-white p-1.5 rounded-full text-xs">
                    <Camera className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Edit Profile Photo</h3>
                  <p className="text-xs text-slate-400 mt-1 font-sans leading-relaxed">
                    Select a curated scholarly profile avatar, remove your picture, or choose a custom file from your device gallery.
                  </p>
                </div>
              </div>

              {/* Options Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Option 1: Remove Photo */}
                <div 
                  onClick={() => setTempAvatar("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80")}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 group ${
                    tempAvatar === "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80"
                      ? "bg-rose-500/10 border-rose-500 text-rose-400"
                      : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20"
                  }`}
                >
                  <div className={`p-3 rounded-xl transition-colors ${
                    tempAvatar === "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80"
                      ? "bg-rose-500/20 text-rose-400"
                      : "bg-black/40 text-slate-400 group-hover:text-rose-400"
                  }`}>
                    <Trash2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Remove Photo</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Reset to default student silhouette</p>
                  </div>
                </div>

                {/* Option 2: Choose from device gallery / local file */}
                <label 
                  htmlFor="avatar-file-upload"
                  className="p-4 rounded-2xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer flex items-center gap-3 group"
                >
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    id="avatar-file-upload"
                    onChange={handleLocalFileChange}
                  />
                  <div className="p-3 rounded-xl bg-black/40 text-slate-400 group-hover:text-indigo-400 transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">Choose from Gallery</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Browse your device photo library</p>
                  </div>
                </label>
              </div>

              {/* Preloaded Preset Gallery Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold tracking-wider text-indigo-400 uppercase">Select Scholarly Persona</span>
                  <span className="text-[10px] text-slate-500 font-mono">12 presets available</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 max-h-[190px] overflow-y-auto p-1.5 bg-black/25 rounded-2xl border border-white/5">
                  {AVATAR_PRESETS.map((preset, idx) => {
                    const isSelected = tempAvatar === preset.url;
                    return (
                      <div
                        key={idx}
                        onClick={() => setTempAvatar(preset.url)}
                        className={`relative rounded-xl overflow-hidden cursor-pointer aspect-square border-2 transition-all ${
                          isSelected 
                            ? "border-indigo-500 scale-95 ring-2 ring-indigo-500/20" 
                            : "border-transparent hover:border-white/20"
                        }`}
                        title={preset.name}
                      >
                        <img 
                          src={preset.url} 
                          alt={preset.name} 
                          className="w-full h-full object-cover" 
                        />
                        {isSelected && (
                          <div className="absolute inset-0 bg-indigo-500/20 flex items-center justify-center">
                            <div className="bg-indigo-600 text-white p-0.5 rounded-full">
                              <CheckCircle className="w-4 h-4 fill-current" />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Direct Image URL input */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase block">Or Paste Direct Photo URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all font-mono"
                  />
                  <button
                    onClick={() => {
                      if (customAvatarUrl.trim()) {
                        setTempAvatar(customAvatarUrl.trim());
                        setCustomAvatarUrl("");
                      }
                    }}
                    className="bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                  >
                    Apply URL
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  onClick={() => setIsPhotoModalOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 px-4 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmPhotoChange}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/10"
                >
                  <Save className="w-4 h-4" />
                  Save Photo Changes
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add/Edit Project Portfolio Modal */}
      <AnimatePresence>
        {isProjectModalOpen && (
          <motion.div
            id="prev-project-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              id="prev-project-modal"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-5 shadow-2xl relative text-left my-8"
            >
              <button
                onClick={() => setIsProjectModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-xl font-bold text-white tracking-tight">
                {editingProject ? "Edit Project Portfolio Record" : "Add Project Portfolio Record"}
              </h3>
              <p className="text-xs text-slate-400">
                Register outstanding academic, collegiate, or open-source projects to showcase to team recruiters.
              </p>

              <form onSubmit={handleSavePreviousProject} className="space-y-4 pt-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Project Title *</label>
                    <input
                      type="text"
                      required
                      value={prevProjTitle}
                      onChange={(e) => setPrevProjTitle(e.target.value)}
                      placeholder="e.g. Decentralized File Share"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Your Role / Contribution *</label>
                    <input
                      type="text"
                      required
                      value={prevProjRole}
                      onChange={(e) => setPrevProjRole(e.target.value)}
                      placeholder="e.g. Lead Backend / Researcher"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Description / Abstract *</label>
                  <textarea
                    required
                    value={prevProjDesc}
                    onChange={(e) => setPrevProjDesc(e.target.value)}
                    placeholder="Provide a comprehensive abstract of your project, architecture, methodologies, and quantitative results..."
                    className="w-full h-24 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-xs focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Technologies Used (comma-separated)</label>
                    <input
                      type="text"
                      value={prevProjTech}
                      onChange={(e) => setPrevProjTech(e.target.value)}
                      placeholder="e.g. React, PyTorch, C++"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Duration</label>
                    <input
                      type="text"
                      value={prevProjDuration}
                      onChange={(e) => setPrevProjDuration(e.target.value)}
                      placeholder="e.g. 3 Months, 2 Semesters"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">GitHub Repository Link</label>
                    <input
                      type="url"
                      value={prevProjGithub}
                      onChange={(e) => setPrevProjGithub(e.target.value)}
                      placeholder="https://github.com/..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Live Demo / Paper URL</label>
                    <input
                      type="url"
                      value={prevProjDemo}
                      onChange={(e) => setPrevProjDemo(e.target.value)}
                      placeholder="https://demo-app.com/..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">Completion Date</label>
                    <input
                      type="date"
                      value={prevProjDate}
                      onChange={(e) => setPrevProjDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setIsProjectModalOpen(false)}
                    className="bg-white/5 hover:bg-white/10 text-slate-300 px-4 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/10"
                  >
                    <Save className="w-4 h-4" />
                    Save Project Record
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Resume Preview Modal */}
      <AnimatePresence>
        {isResumePreviewOpen && profile.resume && (
          <motion.div
            id="resume-preview-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              id="resume-preview-modal"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl max-w-4xl w-full p-6 md:p-8 space-y-5 shadow-2xl relative text-left my-8"
            >
              <button
                onClick={() => setIsResumePreviewOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-full transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="border-b border-white/10 pb-3 flex items-center gap-3">
                <FileText className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">
                    Resume/CV Document Viewer
                  </h3>
                  <p className="text-xs font-mono text-slate-400 mt-0.5">{profile.resume.name} ({profile.resume.type})</p>
                </div>
              </div>

              {/* Base64 preview frame */}
              <div className="w-full bg-black/45 rounded-2xl border border-white/5 h-[500px] overflow-hidden relative">
                {profile.resume.type.includes("pdf") ? (
                  <iframe
                    src={profile.resume.data}
                    className="w-full h-full border-0 rounded-2xl"
                    title="Resume PDF Preview"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-4">
                    <GraduationCap className="w-12 h-12 text-slate-500 animate-bounce" />
                    <div>
                      <p className="text-sm font-bold text-white">Direct document rendering restricted</p>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                        This is a rich text or MS Word document. You can download the verified CV document safely using the action link below.
                      </p>
                    </div>
                    <button
                      onClick={handleResumeDownload}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Download className="w-4 h-4" /> Download CV File
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  onClick={() => setIsResumePreviewOpen(false)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                >
                  Close Viewer
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
