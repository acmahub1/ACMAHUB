import React, { useState, useEffect } from "react";
import { Search, Users, Plus, Star, Tag, PlusCircle, Check, MapPin, Code, HelpCircle, GraduationCap, RefreshCw, Sparkles, MessageSquare, AlertCircle, Trash2, Edit, FileText, Eye, Download, Clock, ExternalLink, Briefcase, X, ArrowLeft, Mail, Upload } from "lucide-react";
import { collection, query, getDocs, addDoc, doc, updateDoc, onSnapshot, deleteDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { ProjectListing, StudentProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface FinderProps {
  currentUserId: string;
  onNavigateToChat?: (contactId: string) => void;
}

export default function TeammateFinder({ currentUserId, onNavigateToChat }: FinderProps) {
  const [projects, setProjects] = useState<ProjectListing[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<StudentProfile | null>(null);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [loading, setLoading] = useState(false);

  // Layout and Tab states
  const [activeTab, setActiveTab] = useState<"board" | "leader">("board");

  // Join Requests states
  const [myJoinRequests, setMyJoinRequests] = useState<any[]>([]);
  const [leaderJoinRequests, setLeaderJoinRequests] = useState<any[]>([]);
  const [selectedProjectForJoin, setSelectedProjectForJoin] = useState<ProjectListing | null>(null);
  const [joinMessage, setJoinMessage] = useState("");
  const [submittingJoinRequest, setSubmittingJoinRequest] = useState(false);

  // Applicant Profile viewer states
  const [selectedApplicantProfile, setSelectedApplicantProfile] = useState<any | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  // Teammate Profile Modal viewer states
  const [viewingTeammateProfile, setViewingTeammateProfile] = useState<any | null>(null);
  const [viewingTeammatePrevProjects, setViewingTeammatePrevProjects] = useState<any[]>([]);
  const [viewingTeammateResume, setViewingTeammateResume] = useState<any | null>(null);

  // Project Post Form state
  const [showAddProject, setShowAddProject] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState<"Hackathon" | "Research" | "Course Project">("Hackathon");
  const [newMaxSize, setNewMaxSize] = useState(4);
  const [newRole, setNewRole] = useState("Lead Developer");
  const [newDeadlineDate, setNewDeadlineDate] = useState("2026-07-15");
  const [newAttachmentUrl, setNewAttachmentUrl] = useState("");
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  // Dynamic Skill entries with importance ratings
  const [currentSkillInput, setCurrentSkillInput] = useState("");
  const [tempSkillsList, setTempSkillsList] = useState<string[]>([]);
  const [tempSkillsImportance, setTempSkillsImportance] = useState<Record<string, "High" | "Medium" | "Low">>({});

  // Matchmaking suggestions states
  const [refreshMatches, setRefreshMatches] = useState(0);

  // classmate skill search and team invites states
  const [skillsSearchQuery, setSkillsSearchQuery] = useState("");
  const [invitingStudent, setInvitingStudent] = useState<StudentProfile | null>(null);
  const [inviteMessage, setInviteMessage] = useState("");
  const [selectedProjectForInvite, setSelectedProjectForInvite] = useState<ProjectListing | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);

  // Fetch logged in user profile and all campus students
  useEffect(() => {
    async function fetchMeAndAll() {
      try {
        const snap = await getDocs(query(collection(db, "users")));
        const students: StudentProfile[] = [];
        snap.forEach((d) => {
          const profile = d.data() as StudentProfile;
          if (profile.id === currentUserId) {
            setCurrentUserProfile(profile);
            students.push(profile);
          } else if (profile.verified === true) {
            students.push(profile);
          }
        });
        setAllStudents(students);
      } catch (err) {
        console.error("Error fetching students and me:", err);
      }
    }
    fetchMeAndAll();
  }, [currentUserId, refreshMatches]);

  // Load projects in real-time from Firestore (fresh empty slate support!)
  useEffect(() => {
    setLoading(true);
    const q = collection(db, "projects");
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: ProjectListing[] = [];
      snapshot.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() } as ProjectListing);
      });
      // Sort projects by newest first
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setProjects(list);
      setLoading(false);
    }, (error) => {
      console.error("Error subscribing to projects:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Join Requests subscription
  useEffect(() => {
    if (!currentUserId) return;

    const q = collection(db, "join_requests");
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const myReqs: any[] = [];
      const leaderReqs: any[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const req = { id: docSnap.id, ...data };
        if (data.userId === currentUserId) {
          myReqs.push(req);
        }
        if (data.leaderId === currentUserId) {
          leaderReqs.push(req);
        }
      });
      setMyJoinRequests(myReqs);
      setLeaderJoinRequests(leaderReqs);
    });

    return () => unsubscribe();
  }, [currentUserId]);

  // Request to join handlers
  const handleOpenJoinModal = (project: ProjectListing) => {
    if (project.createdBy === currentUserId) {
      alert("You are the Team Leader of this project!");
      return;
    }
    const alreadySent = myJoinRequests.some(r => r.projectId === project.id && r.status === "Pending");
    if (alreadySent) {
      alert("You have already sent a pending join request to the Team Leader of this project!");
      return;
    }
    const alreadyAccepted = project.members.some(m => m.id === currentUserId);
    if (alreadyAccepted) {
      alert("You are already on this team!");
      return;
    }
    setSelectedProjectForJoin(project);
    setJoinMessage("");
  };

  const handleSubmitJoinRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectForJoin || !currentUserId) return;

    setSubmittingJoinRequest(true);
    try {
      let applicantResume = null;
      let applicantPrevProjects: any[] = [];

      // Fetch latest profile state directly from db
      const userSnap = await getDocs(collection(db, "users"));
      let userProfileData: any = currentUserProfile;
      userSnap.forEach((d) => {
        if (d.id === currentUserId) {
          userProfileData = d.data();
        }
      });

      // Get resume
      const resumeSnap = await getDocs(collection(db, "resumes"));
      resumeSnap.forEach((d) => {
        const data = d.data();
        if (data.userId === currentUserId) {
          applicantResume = data;
        }
      });

      // Get previous projects
      const prevProjSnap = await getDocs(collection(db, "previous_projects"));
      prevProjSnap.forEach((d) => {
        const data = d.data();
        if (data.userId === currentUserId) {
          applicantPrevProjects.push({ id: d.id, ...data });
        }
      });

      const requestPayload = {
        projectId: selectedProjectForJoin.id,
        projectTitle: selectedProjectForJoin.title,
        leaderId: selectedProjectForJoin.createdBy,
        userId: currentUserId,
        userName: userProfileData?.name || "Collaborator",
        userEmail: userProfileData?.email || "",
        userDepartment: userProfileData?.department || userProfileData?.major || "Unspecified",
        userSkills: userProfileData?.skills || [],
        userAvatar: userProfileData?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        userCollege: userProfileData?.college || userProfileData?.institution || "Unspecified",
        userResume: applicantResume,
        userPreviousProjects: applicantPrevProjects,
        message: joinMessage.trim(),
        status: "Pending",
        timestamp: new Date().toISOString()
      };

      await addDoc(collection(db, "join_requests"), requestPayload);

      // Log notification for the team leader
      await addDoc(collection(db, "notifications"), {
        userId: selectedProjectForJoin.createdBy,
        title: "New Team Join Request",
        message: `${userProfileData?.name || "A user"} requested to join your project: "${selectedProjectForJoin.title}".`,
        type: "request",
        read: false,
        timestamp: new Date().toISOString()
      });

      // Post audit log
      await addDoc(collection(db, "collab_logs"), {
        projectId: selectedProjectForJoin.id,
        text: `submitted a team join request to the Team Leader`,
        type: "system",
        userName: userProfileData?.name || "Collaborator",
        timestamp: new Date().toISOString()
      });

      setSelectedProjectForJoin(null);
      setJoinMessage("");
      alert("Success! Your team join request has been transmitted securely. The project's Team Leader has been notified.");
    } catch (err) {
      console.error("Error submitting join request:", err);
      alert("Failed to submit request. Please try again.");
    } finally {
      setSubmittingJoinRequest(false);
    }
  };

  const handleSendInvite = async () => {
    if (!invitingStudent || !selectedProjectForInvite) {
      alert("Please select a student and a project to invite them to.");
      return;
    }

    setSendingInvite(true);
    try {
      const requestPayload = {
        projectId: selectedProjectForInvite.id,
        projectTitle: selectedProjectForInvite.title,
        leaderId: currentUserId,
        leaderName: currentUserProfile?.name || "Team Leader",
        userId: invitingStudent.id,
        userName: invitingStudent.name || "Collaborator",
        userEmail: invitingStudent.email || "",
        userDepartment: invitingStudent.department || invitingStudent.major || "Unspecified",
        userSkills: invitingStudent.skills || [],
        userAvatar: invitingStudent.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        userCollege: invitingStudent.college || invitingStudent.institution || "Unspecified",
        message: inviteMessage.trim() || `Hi ${invitingStudent.name}, I would love for you to join our project team: ${selectedProjectForInvite.title}!`,
        status: "Pending",
        type: "invitation",
        timestamp: new Date().toISOString()
      };

      await addDoc(collection(db, "join_requests"), requestPayload);

      // Log notification for the student
      await addDoc(collection(db, "notifications"), {
        userId: invitingStudent.id,
        title: "New Team Invitation! 🚀",
        message: `Team Leader ${currentUserProfile?.name || "Academic Leader"} invited you to join: "${selectedProjectForInvite.title}".`,
        type: "invitation",
        read: false,
        timestamp: new Date().toISOString()
      });

      // Post audit log
      await addDoc(collection(db, "collab_logs"), {
        projectId: selectedProjectForInvite.id,
        text: `Invited ${invitingStudent.name} to join the team`,
        type: "system",
        userName: currentUserProfile?.name || "Team Leader",
        timestamp: new Date().toISOString()
      });

      alert(`Success! Team invitation sent to ${invitingStudent.name} securely.`);
      setInvitingStudent(null);
      setInviteMessage("");
      setSelectedProjectForInvite(null);
    } catch (err: any) {
      console.error("Error sending team invitation:", err);
      alert(`Failed to send team invitation: ${err.message || "Please try again."}`);
    } finally {
      setSendingInvite(false);
    }
  };

  const handleProcessRequest = async (request: any, status: "Accepted" | "Rejected") => {
    if (processingRequestId) return;
    setProcessingRequestId(request.id);

    try {
      // 1. Update request status
      await updateDoc(doc(db, "join_requests", request.id), {
        status: status,
        feedback: feedbackMessage.trim(),
        processedAt: new Date().toISOString()
      });

      // 2. If accepted, append member list
      if (status === "Accepted") {
        const projRef = doc(db, "projects", request.projectId);
        let targetProject: any = null;
        const projSnap = await getDocs(collection(db, "projects"));
        projSnap.forEach((d) => {
          if (d.id === request.projectId) {
            targetProject = { id: d.id, ...d.data() };
          }
        });

        if (targetProject) {
          const alreadyMember = targetProject.members.some((m: any) => m.id === request.userId);
          if (!alreadyMember) {
            const updatedMembers = [
              ...targetProject.members,
              {
                id: request.userId,
                name: request.userName,
                role: "Team Collaborator",
                avatar: request.userAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
                verified: false
              }
            ];

            await updateDoc(projRef, {
              members: updatedMembers,
              teamSize: updatedMembers.length,
              status: updatedMembers.length >= (targetProject.maxTeamSize || 4) ? "Full" : "Open"
            });
          }
        }
      }

      // 3. Dispatch notification to student
      await addDoc(collection(db, "notifications"), {
        userId: request.userId,
        title: status === "Accepted" ? "Join Request Accepted! 🎉" : "Join Request Response",
        message: status === "Accepted" 
          ? `Congratulations! Your request to join "${request.projectTitle}" was approved by the Team Leader.`
          : `Your request to join "${request.projectTitle}" was processed. Feedback: ${feedbackMessage.trim() || "No feedback message provided."}`,
        type: status === "Accepted" ? "approval" : "rejection",
        read: false,
        timestamp: new Date().toISOString()
      });

      // 4. Log to project logs
      if (status === "Accepted") {
        await addDoc(collection(db, "collab_logs"), {
          projectId: request.projectId,
          text: `was welcomed to the team roster by the Team Leader`,
          type: "system",
          userName: request.userName,
          timestamp: new Date().toISOString()
        });
      }

      setFeedbackMessage("");
      setSelectedApplicantProfile(null);
      alert(`Successfully ${status.toLowerCase()} the candidate request.`);
    } catch (err) {
      console.error("Error processing request:", err);
      alert("An error occurred while processing. Please retry.");
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleOpenTeammateProfile = async (memberId: string) => {
    try {
      let matchedProfile: any = null;
      const snap = await getDocs(collection(db, "users"));
      snap.forEach((d) => {
        const data = d.data();
        if (data.id === memberId) {
          matchedProfile = { id: d.id, ...data };
        }
      });

      if (!matchedProfile) {
        alert("Requested profile document was not found.");
        return;
      }

      let cvDoc: any = null;
      const resumeSnap = await getDocs(collection(db, "resumes"));
      resumeSnap.forEach((d) => {
        const data = d.data();
        if (data.userId === memberId) {
          cvDoc = data;
        }
      });

      const prevProjSnap = await getDocs(collection(db, "previous_projects"));
      const prevProjs: any[] = [];
      prevProjSnap.forEach((d) => {
        const data = d.data();
        if (data.userId === memberId) {
          prevProjs.push({ id: d.id, ...data });
        }
      });

      setViewingTeammateProfile(matchedProfile);
      setViewingTeammateResume(cvDoc);
      setViewingTeammatePrevProjects(prevProjs);
    } catch (err) {
      console.error("Error loading teammate profile:", err);
      alert("Failed to load profile.");
    }
  };

  // Form skill additions helper
  const handleAddTempSkill = () => {
    if (!currentSkillInput.trim()) return;
    const cleanSkill = currentSkillInput.trim();
    if (!tempSkillsList.includes(cleanSkill)) {
      setTempSkillsList([...tempSkillsList, cleanSkill]);
      setTempSkillsImportance({ ...tempSkillsImportance, [cleanSkill]: "Medium" });
    }
    setCurrentSkillInput("");
  };

  const handleRemoveTempSkill = (skillName: string) => {
    setTempSkillsList(tempSkillsList.filter(s => s !== skillName));
    const nextImportance = { ...tempSkillsImportance };
    delete nextImportance[skillName];
    setTempSkillsImportance(nextImportance);
  };

  // Submit and save new project
  const handlePostProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;

    const skills = tempSkillsList.length > 0 ? tempSkillsList : ["General Coding"];
    const importanceMap = tempSkillsList.length > 0 ? tempSkillsImportance : { "General Coding": "Medium" as const };

    setLoading(true);
    try {
      if (editingProjectId) {
        await updateDoc(doc(db, "projects", editingProjectId), {
          title: newTitle.trim(),
          description: newDesc.trim(),
          skillsNeeded: skills,
          skillsImportance: importanceMap,
          category: newCategory,
          maxTeamSize: newMaxSize,
          deadlineDate: newDeadlineDate,
          attachmentUrl: newAttachmentUrl
        });

        // Post an interaction log
        await addDoc(collection(db, "collab_logs"), {
          projectId: editingProjectId,
          text: `updated the project details for "${newTitle.trim()}"`,
          type: "system",
          userName: currentUserProfile?.name || "Collaborator",
          timestamp: new Date().toISOString()
        });

        // Reset Form State
        setEditingProjectId(null);
      } else {
        const newProject: Omit<ProjectListing, "id"> & { deadlineDate?: string } = {
          title: newTitle.trim(),
          description: newDesc.trim(),
          skillsNeeded: skills,
          skillsImportance: importanceMap,
          category: newCategory,
          createdBy: currentUserId,
          creatorName: currentUserProfile?.name || "Collaborator",
          creatorAvatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
          teamSize: 1,
          maxTeamSize: newMaxSize,
          status: "Open",
          members: [
            {
              id: currentUserId,
              name: currentUserProfile?.name || "Collaborator",
              role: newRole || "Project Founder",
              avatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
              verified: currentUserProfile?.verified || false
            }
          ],
          createdAt: new Date().toISOString(),
          deadlineDate: newDeadlineDate,
          attachmentUrl: newAttachmentUrl
        };

        await addDoc(collection(db, "projects"), newProject);
        
        // Post an interaction log
        await addDoc(collection(db, "collab_logs"), {
          projectId: "global",
          text: `launched a new collaborative project: "${newTitle.trim()}"`,
          type: "system",
          userName: currentUserProfile?.name || "Collaborator",
          timestamp: new Date().toISOString()
        });
      }

      // Reset Form State
      setNewTitle("");
      setNewDesc("");
      setTempSkillsList([]);
      setTempSkillsImportance({});
      setNewRole("Lead Developer");
      setNewDeadlineDate("2026-07-15");
      setNewAttachmentUrl("");
      setShowAddProject(false);
      setRefreshMatches(p => p + 1);
    } catch (err) {
      console.error("Error saving project:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartEditProject = (project: ProjectListing) => {
    setEditingProjectId(project.id);
    setNewTitle(project.title);
    setNewDesc(project.description);
    setNewCategory(project.category);
    setNewMaxSize(project.maxTeamSize);
    setNewRole(project.members.find(m => m.id === currentUserId)?.role || "Lead Developer");
    setNewDeadlineDate((project as any).deadlineDate || "2026-07-15");
    setNewAttachmentUrl(project.attachmentUrl || "");
    setTempSkillsList(project.skillsNeeded || []);
    setTempSkillsImportance(project.skillsImportance || {});
    setShowAddProject(true);
    setTimeout(() => {
      document.getElementById("project-form-container")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // Request to join team
  const handleApplyToJoin = async (project: ProjectListing) => {
    if (project.members.some(m => m.id === currentUserId)) {
      alert("You are already a registered member of this project team!");
      return;
    }

    if (project.teamSize >= project.maxTeamSize) {
      alert("This project team is already full!");
      return;
    }

    const updatedMembers = [
      ...project.members,
      {
        id: currentUserId,
        name: currentUserProfile?.name || "Collaborator",
        role: "Team Collaborator",
        avatar: currentUserProfile?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80",
        verified: currentUserProfile?.verified || false
      }
    ];

    try {
      await updateDoc(doc(db, "projects", project.id), {
        members: updatedMembers,
        teamSize: updatedMembers.length,
        status: updatedMembers.length >= project.maxTeamSize ? "Full" : "Open"
      });

      // Post audit log
      await addDoc(collection(db, "collab_logs"), {
        projectId: project.id,
        text: `joined the team roster`,
        type: "system",
        userName: currentUserProfile?.name || "Collaborator",
        timestamp: new Date().toISOString()
      });

      setRefreshMatches(p => p + 1);
    } catch (err) {
      console.error("Error applying to join project:", err);
    }
  };

  // Delete a project listing
  const handleDeleteProject = async (projectId: string) => {
    const targetProject = projects.find(p => p.id === projectId);
    const isOwner = targetProject && targetProject.createdBy === currentUserId;
    const isFounder = currentUserProfile?.email === "dhananjaid230@gmail.com";
    if (!isFounder && !isOwner) {
      alert("Permission denied. Deletion of project listings is restricted to the team leader who created the project or the founder admin.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this project listing? This action cannot be undone.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, "projects", projectId));
      
      // Post an interaction log
      await addDoc(collection(db, "collab_logs"), {
        projectId: "global",
        text: `removed a project listing`,
        type: "system",
        userName: currentUserProfile?.name || "Collaborator",
        timestamp: new Date().toISOString()
      });
      
      setRefreshMatches(p => p + 1);
    } catch (err) {
      console.error("Error deleting project:", err);
      alert("Failed to delete the project. Please try again.");
    }
  };

  // BI-DIRECTIONAL SKILL-MATCHING COMPATIBILITY ALGORITHM
  // 1. Teammates recommendations for a project owned by current user
  const calculateTeammateCompatibilities = () => {
    const userOwnedProjects = projects.filter(p => p.createdBy === currentUserId);
    if (userOwnedProjects.length === 0) return [];

    const activeProj = userOwnedProjects[0]; // Primary project owned
    const reqSkills = activeProj.skillsNeeded;
    const skillsImportance = activeProj.skillsImportance || {};

    const compatibleTeammates = allStudents
      .filter(student => student.id !== currentUserId)
      .map(student => {
        let maxPoints = 0;
        let earnedPoints = 0;
        const matchedSkills: string[] = [];

        reqSkills.forEach(skill => {
          const importance = skillsImportance[skill] || "Medium";
          const weight = importance === "High" ? 3 : importance === "Medium" ? 2 : 1;
          maxPoints += weight;

          // Technical match (Full points)
          if (student.skills?.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase())) {
            earnedPoints += weight;
            matchedSkills.push(skill);
          }
          // Soft match (Partial points)
          else if (student.softSkills?.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase()) || 
                   student.interests?.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase())) {
            earnedPoints += (weight * 0.5);
            matchedSkills.push(`${skill} (Soft/Interest)`);
          }
        });

        const score = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;

        return {
          student,
          score,
          matchedSkills,
          projectTitle: activeProj.title
        };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return compatibleTeammates.slice(0, 5);
  };

  // 2. Project recommendations for the logged-in student (if they do not own a project)
  const calculateProjectCompatibilities = () => {
    if (!currentUserProfile) return [];

    const myTechSkills = currentUserProfile.skills || [];
    const mySoftSkills = currentUserProfile.softSkills || [];
    const myInterests = currentUserProfile.interests || [];

    const compatibleProjects = projects
      .filter(p => p.createdBy !== currentUserId && !p.members.some(m => m.id === currentUserId))
      .map(proj => {
        let maxPoints = 0;
        let earnedPoints = 0;
        const matchedSkills: string[] = [];

        proj.skillsNeeded.forEach(skill => {
          const importance = proj.skillsImportance?.[skill] || "Medium";
          const weight = importance === "High" ? 3 : importance === "Medium" ? 2 : 1;
          maxPoints += weight;

          // My technical skill match
          if (myTechSkills.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase())) {
            earnedPoints += weight;
            matchedSkills.push(skill);
          }
          // My soft skill or interest match
          else if (mySoftSkills.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase()) ||
                   myInterests.some(s => s && String(s).toLowerCase() === String(skill || "").toLowerCase())) {
            earnedPoints += (weight * 0.5);
            matchedSkills.push(skill);
          }
        });

        const score = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;

        return {
          project: proj,
          score,
          matchedSkills
        };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score);

    return compatibleProjects.slice(0, 5);
  };

  const teammateMatches = calculateTeammateCompatibilities();
  const projectRecommendations = calculateProjectCompatibilities();
  const ownsProject = projects.some(p => p.createdBy === currentUserId);

  // Filter projects by Search keyword and selected Category
  const filteredProjects = projects.filter(p => {
    // Automatically disappear / filter out project if team is full before the deadline
    if (p.teamSize >= p.maxTeamSize || p.status === "Full") {
      return false;
    }
    const categoryMatches = selectedCategory === "All" || p.category === selectedCategory;
    const searchMatches = String(p.title || "").toLowerCase().includes(String(search || "").toLowerCase()) ||
                          String(p.description || "").toLowerCase().includes(String(search || "").toLowerCase()) ||
                          (p.skillsNeeded || []).some(s => s && String(s).toLowerCase().includes(String(search || "").toLowerCase()));
    return categoryMatches && searchMatches;
  });

  const reqStateButton = (req: any) => {
    if (req.status === "Pending") {
      return (
        <span className="px-4 py-2 bg-amber-500/15 border border-amber-500/25 text-amber-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5" title="Request Sent. Waiting for Team Leader Approval.">
          <Clock className="w-3.5 h-3.5 animate-spin" /> Waiting Approval
        </span>
      );
    }
    if (req.status === "Accepted") {
      return (
        <span className="px-4 py-2 bg-green-500/15 border border-green-500/25 text-green-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5" /> Joined Team
        </span>
      );
    }
    return (
      <span className="px-4 py-2 bg-rose-500/15 border border-rose-500/25 text-rose-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5" title={`Feedback: ${req.feedback || 'None'}`}>
        Request Rejected
      </span>
    );
  };

  return (
    <div id="teammate-finder-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-slate-200">
      
      {/* Search Bar & Project Listing board */}
      <div className="lg:col-span-8 space-y-6">
        
        {/* Main Workspace Navigation Tab - High-contrast frosty glass */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-1 shadow-xl flex font-mono text-xs">
          <button
            onClick={() => setActiveTab("board")}
            className={`flex-1 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "board"
                ? "bg-indigo-600/25 text-indigo-300 border border-indigo-500/35 shadow-lg shadow-indigo-500/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Users className="w-4 h-4" /> Academic Teammate Board
          </button>
          <button
            onClick={() => setActiveTab("leader")}
            className={`flex-1 py-3 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer relative ${
              activeTab === "leader"
                ? "bg-indigo-600/25 text-indigo-300 border border-indigo-500/35 shadow-lg shadow-indigo-500/5"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <GraduationCap className="w-4 h-4" /> Team Leader Dashboard
            {leaderJoinRequests.filter(r => r.status === "Pending").length > 0 && (
              <span className="absolute top-2 right-4 bg-rose-500 text-white text-[9px] font-mono font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#08090d] animate-pulse">
                {leaderJoinRequests.filter(r => r.status === "Pending").length}
              </span>
            )}
          </button>
        </div>

        {activeTab === "leader" ? (
          <div className="space-y-6 text-left">
            {/* Header Card */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl">
              <h3 className="font-bold text-lg text-white font-mono flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-400" />
                Join Requests Dashboard
              </h3>
              <p className="text-xs text-slate-400 font-sans mt-1">
                Manage candidate admission workflows, review scholarly CV portfolios, and accept or reject candidates for your cooperative spaces.
              </p>
            </div>

            {/* List of Requests */}
            <div className="space-y-4">
              {leaderJoinRequests.map((req) => (
                <div key={req.id} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-md space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-white/5 pb-3">
                    <div>
                      <span className="text-[9px] font-mono text-indigo-300 font-bold uppercase tracking-wider bg-indigo-500/20 px-2 py-0.5 rounded border border-indigo-500/30">
                        {req.projectTitle}
                      </span>
                      <h4 className="font-bold text-white text-base mt-1.5 flex items-center gap-2">
                        {req.userName}
                        {req.userEmail === "dhananjaid230@gmail.com" && (
                          <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/30 animate-pulse">
                            ★ FOUNDER
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-400 font-mono mt-1">{req.userDepartment} • {req.userCollege}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] text-slate-500 font-mono">{new Date(req.timestamp).toLocaleString()}</span>
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                        req.status === "Pending"
                          ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                          : req.status === "Accepted"
                          ? "bg-green-500/20 text-green-400 border border-green-500/30"
                          : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      }`}>
                        {req.status.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Candidate Message:</span>
                    <p className="text-xs text-slate-300 bg-black/20 p-3 rounded-xl border border-white/5 italic">
                      "{req.message || "No application message provided."}"
                    </p>
                  </div>

                  {/* Skills Tag block */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Candidate Skills:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {req.userSkills && req.userSkills.map((sk: string, idx: number) => (
                        <span key={idx} className="text-[9px] bg-indigo-500/10 text-indigo-300 font-mono border border-indigo-500/20 px-2 py-0.5 rounded">
                          {sk}
                        </span>
                      ))}
                      {(!req.userSkills || req.userSkills.length === 0) && (
                        <span className="text-xs text-slate-500 font-mono">No skills listed.</span>
                      )}
                    </div>
                  </div>

                  {/* Portfolio & Documents Preview banner */}
                  <div className="bg-white/[0.02] border border-white/5 p-3 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-400" />
                      <span className="font-mono text-slate-300">
                        {req.userResume ? `Attached: ${req.userResume.name}` : "No Resume/CV attached"}
                      </span>
                      <span className="text-[10px] text-slate-500">•</span>
                      <Briefcase className="w-4 h-4 text-amber-400" />
                      <span className="font-mono text-slate-300">
                        {req.userPreviousProjects ? `${req.userPreviousProjects.length} Portfolio Projects` : "0 Portfolio Projects"}
                      </span>
                    </div>

                    <button
                      onClick={() => setSelectedApplicantProfile(req)}
                      className="px-3.5 py-1.5 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Scholar Record
                    </button>
                  </div>

                  {req.status === "Pending" && (
                    <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Optional: Provide helpful feedback message or next instructions..."
                          value={feedbackMessage}
                          onChange={(e) => setFeedbackMessage(e.target.value)}
                          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          onClick={() => handleProcessRequest(req, "Accepted")}
                          className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer shadow shadow-green-600/10"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => handleProcessRequest(req, "Rejected")}
                          className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer shadow shadow-rose-600/10"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {req.status !== "Pending" && req.feedback && (
                    <div className="text-[11px] font-mono text-slate-500 border-t border-white/5 pt-2">
                      <span className="font-bold text-slate-400">Your Feedback:</span> "{req.feedback}"
                    </div>
                  )}
                </div>
              ))}

              {leaderJoinRequests.length === 0 && (
                <div className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl text-slate-500 font-mono text-xs">
                  You have not received any team join requests for your collaborative project spaces.
                </div>
              )}
            </div>

            {/* Recruit & Invite Campus Peers Section */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4 mt-6">
              <h3 className="font-bold text-lg text-white font-mono flex items-center gap-2">
                <Search className="w-5 h-5 text-indigo-400" />
                Recruit & Invite Campus Peers
              </h3>
              <p className="text-xs text-slate-400 font-sans">
                Search all verified campus scholars by skills, name, or school. Send secure team join invitations directly to recruit talent.
              </p>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={skillsSearchQuery}
                  onChange={(e) => setSkillsSearchQuery(e.target.value)}
                  placeholder="Filter classmate roster by specific skills (e.g. React, Python, ML)..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {allStudents
                  .filter(student => student.id !== currentUserId)
                  .filter(student => {
                    if (!skillsSearchQuery.trim()) return true;
                    const q = skillsSearchQuery.toLowerCase();
                    const name = (student.name || "").toLowerCase();
                    const role = (student.role || "").toLowerCase();
                    const inst = (student.institution || "").toLowerCase();
                    const skills = (student.skills || []).join(" ").toLowerCase();
                    return name.includes(q) || role.includes(q) || inst.includes(q) || skills.includes(q);
                  })
                  .slice(0, 8)
                  .map(student => (
                    <div key={student.id} className="bg-black/30 border border-white/5 rounded-2xl p-4 flex flex-col justify-between space-y-3 hover:border-indigo-500/35 transition-all">
                      <div className="flex items-start gap-3">
                        <img
                          src={student.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80"}
                          alt={student.name}
                          className="w-10 h-10 rounded-full object-cover border border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-xs text-white truncate flex items-center gap-1.5">
                            {student.name}
                            {student.verified && (
                              <span className="text-[7px] bg-green-500/20 text-green-400 border border-green-500/30 px-1 py-0.2 rounded font-mono font-bold uppercase tracking-wider">VERIFIED</span>
                            )}
                          </h4>
                          <p className="text-[10px] text-[#c5a059] font-mono truncate">{student.role}</p>
                          <p className="text-[9px] text-slate-500 font-mono truncate">{student.institution}</p>
                        </div>
                      </div>

                      {student.bio && (
                        <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                          "{student.bio}"
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {(student.skills || []).slice(0, 4).map((sk, idx) => (
                          <span key={idx} className="text-[8px] bg-white/5 text-slate-400 font-mono px-1.5 py-0.5 rounded border border-white/5">
                            {sk}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-white/5 flex justify-end">
                        <button
                          onClick={() => {
                            setInvitingStudent(student);
                            // Auto pre-select first project if they have one
                            const leadProjs = projects.filter(p => p.createdBy === currentUserId);
                            if (leadProjs.length > 0) {
                              setSelectedProjectForInvite(leadProjs[0]);
                            }
                          }}
                          className="bg-indigo-600/15 hover:bg-indigo-600 hover:text-white text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <Mail className="w-3 h-3" /> Invite to Team
                        </button>
                      </div>
                    </div>
                  ))}

                {allStudents.filter(student => student.id !== currentUserId).length === 0 && (
                  <div className="col-span-2 text-center py-12 text-slate-500 font-mono text-xs">
                    No other classmate accounts are registered on the platform currently.
                  </div>
                )}
              </div>
            </div>

          </div>
        ) : (
          <>
            {/* Pending Team Invitations Section */}
            {myJoinRequests.filter(r => r.userId === currentUserId && r.type === "invitation" && r.status === "Pending").length > 0 && (
              <div className="bg-gradient-to-r from-indigo-950/45 to-purple-950/45 border border-[#c5a059]/40 rounded-3xl p-6 shadow-2xl relative overflow-hidden mb-6 text-left">
                <div className="absolute top-[-20%] left-[-20%] w-[50%] h-[50%] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />
                <h4 className="font-bold text-sm text-[#c5a059] font-mono tracking-wider uppercase mb-3 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#c5a059] animate-bounce" />
                  📬 Pending Team Invitations ({myJoinRequests.filter(r => r.userId === currentUserId && r.type === "invitation" && r.status === "Pending").length})
                </h4>
                <p className="text-xs text-slate-300 mb-4 font-sans">
                  Academic team leaders have selected your skills profile and sent team join invitations. Review and accept/decline to join their workspace:
                </p>
                <div className="space-y-4">
                  {myJoinRequests.filter(r => r.userId === currentUserId && r.type === "invitation" && r.status === "Pending").map((req) => (
                    <div key={req.id} className="bg-black/40 border border-white/10 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 backdrop-blur-xl">
                      <div className="space-y-1">
                        <h5 className="font-bold text-sm text-white flex items-center gap-1.5">
                          {req.projectTitle}
                        </h5>
                        <p className="text-xs text-slate-400">
                          Invited by <span className="text-indigo-400 font-semibold">{req.leaderName || "Team Leader"}</span> &bull; {new Date(req.timestamp).toLocaleDateString()}
                        </p>
                        {req.message && (
                          <div className="bg-white/5 border-l-2 border-[#c5a059] px-3 py-1.5 rounded-r-xl mt-2 text-xs text-slate-300 italic font-sans">
                            "{req.message}"
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => handleProcessRequest(req, "Rejected")}
                          disabled={!!processingRequestId}
                          className="bg-white/5 hover:bg-rose-500/10 text-rose-400 hover:text-rose-300 border border-white/10 hover:border-rose-500/30 px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => handleProcessRequest(req, "Accepted")}
                          disabled={!!processingRequestId}
                          className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer shadow-lg shadow-indigo-600/10 flex items-center gap-1"
                        >
                          {processingRequestId === req.id ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          Accept Invite
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Controls Card - Frosted Glass */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-lg text-white font-mono">Academic Teammate Board</h3>
                  <p className="text-xs text-slate-400 font-sans">Find matched students, rate required skills, and explore teams.</p>
                </div>
                
                <button
                  onClick={() => {
                    setTempSkillsList([]);
                    setTempSkillsImportance({});
                    setShowAddProject(!showAddProject);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-xs font-mono font-bold transition-all duration-200 shadow-lg flex items-center gap-2 cursor-pointer shrink-0 border border-indigo-500/25"
                >
                  <PlusCircle className="w-4 h-4" />
                  Post New Project
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects or technical skills (e.g., Python, C++)..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-11 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-medium transition-all"
                  />
                </div>

                {/* Category tabs */}
                <div className="flex bg-black/20 p-1 rounded-xl border border-white/5 font-mono text-xs">
                  {["All", "Hackathon", "Research", "Course Project"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                        selectedCategory === cat
                          ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      {cat === "All" ? "All" : cat === "Course Project" ? "Course" : cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Dynamic Project Post form with Skills Importance Rater */}
            <AnimatePresence>
              {showAddProject && (
                <motion.form
                  id="project-form-container"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handlePostProject}
                  className="bg-[#12131a] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 overflow-hidden text-left"
                >
                  <h4 className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wider border-b border-white/10 pb-2">
                    {editingProjectId ? "UPDATE COLLABORATIVE PROJECT" : "LAUNCH COOPERATIVE SPACE"}
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Project/Hackathon Title</label>
                      <input
                        type="text"
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. LLM Multi-Agent System"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Category</label>
                        <select
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value as any)}
                          className="w-full bg-black border border-white/10 rounded-xl px-2.5 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Hackathon">Hackathon</option>
                          <option value="Research">Research Study</option>
                          <option value="Course Project">Course Assignment</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Max Roster Size</label>
                        <input
                          type="number"
                          min={2}
                          max={8}
                          value={newMaxSize}
                          onChange={(e) => setNewMaxSize(parseInt(e.target.value))}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Project Deadline</label>
                        <input
                          type="date"
                          required
                          value={newDeadlineDate}
                          onChange={(e) => setNewDeadlineDate(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-400 uppercase block">Required Skills & Rated Importance</label>
                    
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={currentSkillInput}
                        onChange={(e) => setCurrentSkillInput(e.target.value)}
                        placeholder="e.g. React, Python, NLP"
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-xs focus:outline-none font-mono"
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddTempSkill(); } }}
                      />
                      <button
                        type="button"
                        onClick={handleAddTempSkill}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 text-white px-4 py-2 rounded-xl text-xs font-mono"
                      >
                        Add
                      </button>
                    </div>

                    {/* Entered Skills with individual importance selector */}
                    {tempSkillsList.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-black/30 p-3.5 rounded-2xl border border-white/5 mt-1.5">
                        {tempSkillsList.map((sk) => (
                          <div key={sk} className="flex items-center justify-between p-2 bg-white/5 border border-white/5 rounded-xl text-xs">
                            <span className="font-mono text-slate-300">{sk}</span>
                            <div className="flex items-center gap-1.5">
                              <select
                                value={tempSkillsImportance[sk] || "Medium"}
                                onChange={(e) => setTempSkillsImportance({ ...tempSkillsImportance, [sk]: e.target.value as any })}
                                className="bg-black border border-white/10 rounded px-1.5 py-0.5 text-[10px] font-mono text-indigo-300"
                              >
                                <option value="High">High</option>
                                <option value="Medium">Med</option>
                                <option value="Low">Low</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleRemoveTempSkill(sk)}
                                className="text-slate-500 hover:text-rose-400 p-0.5 text-xs font-bold font-mono"
                              >
                                &times;
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Your Proposed Roster Role</label>
                    <input
                      type="text"
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                      placeholder="e.g. Project Lead Developer"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Details & Core Objectives</label>
                    <textarea
                      required
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Outline the goals, tools, and technical vision..."
                      className="w-full h-24 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 resize-none"
                    />
                  </div>

                  <div className="space-y-2 bg-white/[0.02] border border-white/5 p-4 rounded-2xl">
                    <label className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Project Image / Flyer Attachment (Optional)</label>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <label className="bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 text-slate-350 px-4 py-2.5 rounded-xl text-xs font-mono font-bold cursor-pointer transition-all flex items-center justify-center gap-2 group shrink-0">
                        <Upload className="w-4 h-4 text-slate-400 group-hover:text-indigo-400" />
                        <span>Upload Custom Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              if (file.size > 5 * 1024 * 1024) {
                                alert("Image exceeds 5MB. Please choose a smaller file.");
                                return;
                              }
                              setIsUploadingAttachment(true);
                              const reader = new FileReader();
                              reader.onload = async (uploadEvent) => {
                                const result = uploadEvent.target?.result;
                                if (typeof result === "string") {
                                  try {
                                    const img = new Image();
                                    img.onload = () => {
                                      const canvas = document.createElement("canvas");
                                      let w = img.width;
                                      let h = img.height;
                                      const maxW = 600;
                                      const maxH = 400;
                                      if (w > h) {
                                        if (w > maxW) {
                                          h = Math.round((h * maxW) / w);
                                          w = maxW;
                                        }
                                      } else {
                                        if (h > maxH) {
                                          w = Math.round((w * maxH) / h);
                                          h = maxH;
                                        }
                                      }
                                      canvas.width = w;
                                      canvas.height = h;
                                      const ctx = canvas.getContext("2d");
                                      if (ctx) {
                                        ctx.drawImage(img, 0, 0, w, h);
                                        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.75);
                                        setNewAttachmentUrl(compressedBase64);
                                      } else {
                                        setNewAttachmentUrl(result);
                                      }
                                      setIsUploadingAttachment(false);
                                    };
                                    img.src = result;
                                  } catch (err) {
                                    console.error("Compression error:", err);
                                    setNewAttachmentUrl(result);
                                    setIsUploadingAttachment(false);
                                  }
                                } else {
                                  setIsUploadingAttachment(false);
                                }
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={newAttachmentUrl}
                          onChange={(e) => setNewAttachmentUrl(e.target.value)}
                          placeholder="Or paste direct image URL (https://...)"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </div>
                      {newAttachmentUrl && (
                        <button
                          type="button"
                          onClick={() => setNewAttachmentUrl("")}
                          className="bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/25 text-rose-400 px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all shrink-0 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {isUploadingAttachment && (
                      <p className="text-[10px] font-mono text-indigo-400 animate-pulse mt-1">Processing image attachment...</p>
                    )}
                    {newAttachmentUrl && (
                      <div className="mt-2.5 relative w-full max-w-[200px] aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/40 shadow-inner group">
                        <img
                          src={newAttachmentUrl}
                          alt="Attachment preview"
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setNewAttachmentUrl("")}
                            className="bg-rose-600 text-white p-1.5 rounded-full hover:bg-rose-500 text-xs cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 justify-end pt-2 border-t border-white/5">
                    <button
                      type="submit"
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2 rounded-xl cursor-pointer font-bold tracking-wider font-mono shadow-lg"
                    >
                      {editingProjectId ? "Update Posting Details" : "Publish Posting"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProjectId(null);
                        setShowAddProject(false);
                      }}
                      className="bg-white/5 border border-white/10 text-slate-400 text-xs px-3 py-2 rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Project Lists */}
            <div className="space-y-4">
              {filteredProjects.map((project) => {
                const alreadyMember = project.members.some(m => m.id === currentUserId);
                const myProject = project.createdBy === currentUserId;
                const requestForProject = myJoinRequests.find(r => r.projectId === project.id);
                
                return (
                  <div key={project.id} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-md space-y-4 text-left transition-all hover:border-white/20">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-white/5 pb-3">
                      <div>
                        <h4 className="font-bold text-white text-sm md:text-base leading-snug">{project.title}</h4>
                        <span className="text-[9px] font-mono text-indigo-300 font-bold uppercase tracking-wider bg-indigo-500/20 px-2.5 py-1 rounded border border-indigo-500/30 inline-block mt-1">
                          {project.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <Users className="w-4 h-4 text-slate-500" />
                        <span className="text-slate-350">{project.teamSize} / {project.maxTeamSize} Members</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          project.status === "Open"
                            ? "bg-emerald-500/20 text-green-400 border border-green-500/30"
                            : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        }`}>
                          {project.status}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed font-sans">{project.description}</p>

                    {project.attachmentUrl && (
                      <div className="my-4 relative overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-xl max-w-2xl aspect-[16/10] sm:aspect-video group">
                        <img 
                          src={project.attachmentUrl} 
                          alt={`Attachment image for ${project.title}`} 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-102"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    {/* Skills needed with rating indicators */}
                    <div>
                      <h5 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Required Skills & Rated Importance</h5>
                      <div className="flex flex-wrap gap-2">
                        {project.skillsNeeded.map((skill, index) => {
                          const importance = project.skillsImportance?.[skill] || "Medium";
                          const importanceColor = importance === "High" ? "border-rose-500/30 bg-rose-500/10 text-rose-300" : importance === "Medium" ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-slate-500/20 bg-slate-500/5 text-slate-400";
                          return (
                            <span key={index} className={`text-[10px] border px-2.5 py-1 rounded-lg font-mono flex items-center gap-1.5 ${importanceColor}`}>
                              <span>{skill}</span>
                              <span className="text-[8px] opacity-75 font-bold font-sans">({importance.toUpperCase()})</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Roster / Team Members section with Privacy Shielding */}
                    <div className="border-t border-white/5 pt-3">
                      <h5 className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Project Team Roster</h5>
                      <div className="flex flex-wrap gap-2.5">
                        {/* Team Leader Badge */}
                        <div className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-2.5 py-1 text-xs">
                          <img
                            src={project.creatorAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"}
                            alt={project.creatorName}
                            className="w-5 h-5 rounded-full object-cover border border-white/10"
                          />
                          <div>
                            <span className="text-[9px] font-bold text-indigo-300 font-mono leading-none block">TEAM LEADER</span>
                            <span className="text-[11px] text-white font-sans">{project.creatorName}</span>
                          </div>
                        </div>

                        {/* Roster members - Clickable ONLY for mutual teammates */}
                        {project.members && project.members.filter((m: any) => m.id !== project.createdBy).map((member: any) => {
                          const isTeammate = project.members.some((m: any) => m.id === currentUserId) || project.createdBy === currentUserId;
                          return (
                            <div
                              key={member.id}
                              onClick={() => {
                                if (isTeammate) {
                                  handleOpenTeammateProfile(member.id);
                                } else {
                                  alert("Privacy Shield: Only registered project team members can view full peer profile documentation.");
                                }
                              }}
                              className={`flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-2.5 py-1 text-xs transition-all ${
                                isTeammate ? "hover:bg-white/10 hover:border-indigo-500/40 cursor-pointer" : "opacity-75 cursor-not-allowed"
                              }`}
                              title={isTeammate ? "View profile details" : "Privacy Restricted"}
                            >
                              <img
                                src={member.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"}
                                alt={member.name}
                                className="w-5 h-5 rounded-full object-cover border border-white/10"
                              />
                              <div>
                                <span className="text-[8px] font-bold text-slate-400 font-mono leading-none block uppercase">COLLABORATOR</span>
                                <span className="text-[11px] text-white font-sans">{member.name}</span>
                              </div>
                            </div>
                          );
                        })}

                        {(!project.members || project.members.length <= 1) && (
                          <span className="text-slate-500 font-mono text-[10px] self-center">Roster is empty. Apply to join this squad!</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-white/[0.03]">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={project.creatorAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"}
                          alt={project.creatorName}
                          className="w-8 h-8 rounded-full object-cover border border-white/10"
                        />
                        <div>
                          <div className="text-[10px] text-slate-500 leading-none font-mono">LAUNCHED BY</div>
                          <div className="text-xs font-bold text-slate-300 mt-1 flex items-center gap-1.5">
                            <span>{project.creatorName}</span>
                            {myProject && <span className="text-slate-500 font-normal">(You)</span>}
                            {project.creatorName?.includes("Dhananjai") && (
                              <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1 rounded border border-rose-500/30 animate-pulse">
                                ★ FOUNDER
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {myProject && (
                          <button
                            onClick={() => handleStartEditProject(project)}
                            className="bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 hover:border-amber-500/40 text-amber-400 p-2 rounded-xl cursor-pointer transition-colors"
                            title="Edit Project Listing"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {(currentUserProfile?.email === "dhananjaid230@gmail.com" || project.createdBy === currentUserId) && (
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 p-2 rounded-xl cursor-pointer transition-colors"
                            title="Delete Project Listing"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}

                        {/* Roster Request admission states button */}
                        {myProject ? (
                          <div className="flex gap-2">
                            {onNavigateToChat && (
                              <button
                                onClick={() => onNavigateToChat("group_" + project.id)}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shadow transition-colors"
                                title="Launch Team Group Chat"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> Chat
                              </button>
                            )}
                            <span className="px-4 py-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-xl text-xs font-mono font-bold flex items-center gap-1">
                              Project Leader (You)
                            </span>
                          </div>
                        ) : alreadyMember ? (
                          <div className="flex gap-2">
                            {onNavigateToChat && (
                              <button
                                onClick={() => onNavigateToChat("group_" + project.id)}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shadow transition-colors"
                                title="Launch Team Group Chat"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> Chat
                              </button>
                            )}
                            <span className="px-4 py-2 bg-green-500/10 border border-green-500/20 text-green-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Joined Team
                            </span>
                          </div>
                        ) : requestForProject ? (
                          reqStateButton(requestForProject)
                        ) : (
                          <button
                            onClick={() => handleOpenJoinModal(project)}
                            disabled={project.status !== "Open"}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-mono font-bold shadow-lg transition-all cursor-pointer"
                          >
                            {project.status === "Open" ? "Apply to Join" : "Roster Full"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {filteredProjects.length === 0 && !loading && (
                <div className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl text-slate-500 font-mono text-xs">
                  No matching scholastic team projects exist. Post the first project above to begin!
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* COMPATIBILITY MATCHMAKING ENGINE SIDEBAR - Frosted Glass */}
      <div className="lg:col-span-4 space-y-6 text-left">
        
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400" /> AI MATCHMAKING PANEL
            </h4>
            <button
              onClick={() => setRefreshMatches(m => m + 1)}
              className="text-slate-500 hover:text-white transition-colors p-1 rounded"
              title="Recalculate matrices"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4">
            
            {/* Case A: User has created a project - recommend peers */}
            {ownsProject ? (
              <>
                <div className="space-y-1">
                  <h5 className="text-[11px] font-bold text-slate-200">Suggested Team Members</h5>
                  <p className="text-[10px] text-slate-400">Campus students whose profile technical and soft skills match your project's needs.</p>
                </div>

                <div className="space-y-3.5">
                  {teammateMatches.map((match, index) => (
                    <div key={index} className="p-3 bg-black/30 border border-white/5 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img src={match.student.avatar} alt="" className="w-7 h-7 rounded-full object-cover border border-white/10" />
                          <div>
                            <span className="text-[11px] font-bold text-white leading-none block flex items-center gap-1">
                              {match.student.name}
                              {match.student.email === "dhananjaid230@gmail.com" && (
                                <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1 rounded border border-rose-500/30 animate-pulse">
                                  ★ FOUNDER
                                </span>
                              )}
                            </span>
                            <span className="text-[9px] text-slate-500 font-mono">{match.student.institution.split(" ")[0]}</span>
                          </div>
                        </div>

                        {/* Match Percent Badge */}
                        <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                          {match.score}% MATCH
                        </span>
                      </div>

                      {/* Matched skills breakdown */}
                      <div className="space-y-1">
                        <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block">Compatibility Strengths:</span>
                        <div className="flex flex-wrap gap-1">
                          {match.matchedSkills.map((sk, idx) => (
                            <span key={idx} className="text-[8px] bg-white/5 text-indigo-300 font-mono border border-white/5 px-1.5 py-0.5 rounded">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="text-[9px] text-slate-400 italic bg-white/[0.02] p-1.5 rounded border border-white/5 leading-normal">
                        "{match.student.bio.substring(0, 70)}..."
                      </div>

                      {onNavigateToChat && (
                        <button
                          onClick={() => onNavigateToChat(match.student.id)}
                          className="w-full bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold py-1.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1 hover:scale-102"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Chat with Scholar</span>
                        </button>
                      )}
                    </div>
                  ))}

                  {teammateMatches.length === 0 && (
                    <div className="text-center p-6 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl text-[10px] font-mono text-slate-500">
                      No matching students have registered skills for your requirements yet.
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Case B: User has no projects - suggest other projects */
              <>
                <div className="space-y-1">
                  <h5 className="text-[11px] font-bold text-slate-200">Recommended Project Teams</h5>
                  <p className="text-[10px] text-slate-400">Collaborations launched by peers that match your listed profile skill sets.</p>
                </div>

                <div className="space-y-3.5">
                  {projectRecommendations.map((rec, index) => (
                    <div key={index} className="p-3 bg-black/30 border border-white/5 rounded-2xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h6 className="text-[11px] font-bold text-white leading-tight truncate max-w-[150px]">{rec.project.title}</h6>
                          <span className="text-[8px] font-mono text-indigo-400 bg-indigo-500/15 border border-indigo-500/20 px-1.5 py-0.2 rounded mt-1 inline-block">
                            {rec.project.category}
                          </span>
                        </div>

                        <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2 py-0.5 rounded-full shrink-0">
                          {rec.score}% MATCH
                        </span>
                      </div>

                      {/* Matching Skills */}
                      <div className="space-y-1">
                        <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block">Matching Skill Sets:</span>
                        <div className="flex flex-wrap gap-1">
                          {rec.matchedSkills.map((sk, idx) => (
                            <span key={idx} className="text-[8px] bg-white/5 text-slate-300 font-mono border border-white/5 px-1.5 py-0.5 rounded">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenJoinModal(rec.project)}
                        className="w-full bg-indigo-600/20 hover:bg-[#1f2130] text-indigo-300 text-[10px] font-mono font-bold py-1.5 rounded-lg border border-indigo-500/30 transition-colors"
                      >
                        Join Team Instantly
                      </button>
                    </div>
                  ))}

                  {projectRecommendations.length === 0 && (
                    <div className="p-4 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl space-y-2 text-center text-slate-500 text-[10px] font-mono">
                      <AlertCircle className="w-5 h-5 mx-auto text-indigo-400/60" />
                      <p>List your technical skills, soft skills, and project interests in your academic profile to unlock compatibility tracking!</p>
                    </div>
                  )}
                </div>
              </>
            )}

          </div>
        </div>

      </div>

      {/* 1. APPLY TO JOIN MODAL */}
      <AnimatePresence>
        {selectedProjectForJoin && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProjectForJoin(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl w-full max-w-lg p-6 relative z-10 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <h4 className="text-xs font-mono text-indigo-400 uppercase tracking-wider font-bold">Apply to Join Team</h4>
                  <h3 className="font-bold text-white text-base mt-0.5">{selectedProjectForJoin.title}</h3>
                </div>
                <button
                  onClick={() => setSelectedProjectForJoin(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-full bg-white/5 border border-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitJoinRequest} className="space-y-4">
                <div className="bg-white/[0.02] border border-white/5 p-3 rounded-2xl text-xs space-y-2">
                  <span className="text-[10px] font-mono text-slate-500 uppercase block font-bold">What is shared with the Team Leader:</span>
                  <div className="grid grid-cols-2 gap-2 text-slate-300 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Complete CV / Resume
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Portfolio Projects ({currentUserProfile?.previousProjects?.length || 0})
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Skill Sets ({currentUserProfile?.skills?.length || 0})
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Academic profile credentials
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-slate-400 uppercase block font-bold">Message to Team Leader (Required)</label>
                  <textarea
                    required
                    value={joinMessage}
                    onChange={(e) => setJoinMessage(e.target.value)}
                    placeholder="Briefly explain your interest, availability, and why you are a great match for this scholastic collaboration..."
                    className="w-full h-32 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 resize-none font-sans"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setSelectedProjectForJoin(null)}
                    className="bg-white/5 border border-white/10 text-slate-400 text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingJoinRequest}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-5 py-2.5 rounded-xl font-mono font-bold tracking-wide shadow-lg cursor-pointer flex items-center gap-1.5"
                  >
                    {submittingJoinRequest ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Submitting...
                      </>
                    ) : (
                      <>Submit Team Application</>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. APPLICANT COMPLETE RECORD VIEWER */}
      <AnimatePresence>
        {selectedApplicantProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedApplicantProfile(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative z-10 shadow-2xl space-y-6 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                    Student Candidate Profile
                  </span>
                  <h3 className="font-bold text-white text-lg mt-1 flex items-center gap-2">
                    {selectedApplicantProfile.userName}
                    {selectedApplicantProfile.userEmail === "dhananjaid230@gmail.com" && (
                      <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/30 animate-pulse">
                        ★ FOUNDER
                      </span>
                    )}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedApplicantProfile(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-full bg-white/5 border border-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile card view */}
              <div className="flex items-start gap-4">
                <img
                  src={selectedApplicantProfile.userAvatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80"}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover border-2 border-white/10 shrink-0"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">{selectedApplicantProfile.userName}</h4>
                  <p className="text-xs text-slate-400 font-mono">{selectedApplicantProfile.userEmail}</p>
                  <p className="text-xs text-slate-500 font-sans">{selectedApplicantProfile.userDepartment} • {selectedApplicantProfile.userCollege}</p>
                </div>
              </div>

              {/* Cover Letter message */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Application message:</span>
                <p className="text-xs text-slate-300 bg-black/30 border border-white/5 p-3.5 rounded-2xl italic leading-relaxed font-sans">
                  "{selectedApplicantProfile.message || "No message provided."}"
                </p>
              </div>

              {/* CV / Resume Preview */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Candidate Curriculum Vitae (CV):</span>
                {selectedApplicantProfile.userResume ? (
                  <div className="bg-[#12131a] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-500/10 text-indigo-300 rounded-xl border border-indigo-500/20">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-200">{selectedApplicantProfile.userResume.name}</h5>
                        <p className="text-[10px] text-slate-500 font-mono">Uploaded: {new Date(selectedApplicantProfile.userResume.uploadedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <a
                      href={selectedApplicantProfile.userResume.data}
                      download={selectedApplicantProfile.userResume.name}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-mono font-bold tracking-wider flex items-center gap-1 cursor-pointer shadow transition-all"
                    >
                      <Download className="w-3.5 h-3.5" /> Download PDF
                    </a>
                  </div>
                ) : (
                  <div className="text-center p-6 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl text-xs font-mono text-slate-500">
                    No curriculum vitae document is currently registered.
                  </div>
                )}
              </div>

              {/* Portfolio section */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Scholastic Portfolio & Projects:</span>
                <div className="grid grid-cols-1 gap-3">
                  {selectedApplicantProfile.userPreviousProjects && selectedApplicantProfile.userPreviousProjects.map((p: any) => (
                    <div key={p.id} className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="text-xs font-bold text-white flex items-center gap-2 font-mono">
                            {p.title}
                            <span className="text-[9px] bg-indigo-500/10 text-indigo-300 font-mono px-2 py-0.5 rounded border border-indigo-500/25">
                              {p.role}
                            </span>
                          </h5>
                          <p className="text-[10px] text-slate-500 font-mono mt-1">Completion: {p.completionDate} • Duration: {p.duration}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 font-sans leading-relaxed">{p.description}</p>
                      
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {p.technologies && p.technologies.map((t: string, idx: number) => (
                          <span key={idx} className="text-[9px] bg-white/5 text-slate-400 font-mono px-2 py-0.5 rounded border border-white/5">
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="flex gap-3 pt-1 border-t border-white/[0.03] text-xs">
                        {p.githubUrl && (
                          <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> GitHub
                          </a>
                        )}
                        {p.demoUrl && (
                          <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Live Demo
                          </a>
                        )}
                        {p.paperUrl && (
                          <a href={p.paperUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Research Paper
                          </a>
                        )}
                      </div>
                    </div>
                  ))}

                  {(!selectedApplicantProfile.userPreviousProjects || selectedApplicantProfile.userPreviousProjects.length === 0) && (
                    <div className="text-center p-6 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl text-xs font-mono text-slate-500">
                      No previous portfolio projects are currently registered in this candidate's student profile.
                    </div>
                  )}
                </div>
              </div>

              {selectedApplicantProfile.status === "Pending" && (
                <div className="flex justify-end gap-2 pt-4 border-t border-white/5">
                  <button
                    onClick={() => handleProcessRequest(selectedApplicantProfile, "Rejected")}
                    className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-mono font-bold px-4 py-2 rounded-xl cursor-pointer shadow"
                  >
                    Reject Applicant
                  </button>
                  <button
                    onClick={() => handleProcessRequest(selectedApplicantProfile, "Accepted")}
                    className="bg-green-600 hover:bg-green-500 text-white text-xs font-mono font-bold px-4 py-2 rounded-xl cursor-pointer shadow"
                  >
                    Accept Applicant
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. TEAMMATE COMPREHENSIVE VIEW MODAL */}
      <AnimatePresence>
        {viewingTeammateProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingTeammateProfile(null)}
              className="absolute inset-0 bg-black/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.95, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 20, opacity: 0 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative z-10 shadow-2xl space-y-6 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                    Teammate Dossier
                  </span>
                  <h3 className="font-bold text-white text-lg mt-1 flex items-center gap-2">
                    {viewingTeammateProfile.name}
                    {viewingTeammateProfile.email === "dhananjaid230@gmail.com" && (
                      <span className="inline-flex items-center bg-rose-500/25 text-rose-300 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded border border-rose-500/30 animate-pulse">
                        ★ FOUNDER
                      </span>
                    )}
                  </h3>
                </div>
                <button
                  onClick={() => setViewingTeammateProfile(null)}
                  className="text-slate-400 hover:text-white p-1 rounded-full bg-white/5 border border-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Header */}
              <div className="flex items-start gap-4">
                <img
                  src={viewingTeammateProfile.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80"}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover border-2 border-white/10 shrink-0"
                />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-200">{viewingTeammateProfile.name}</h4>
                  {(currentUserProfile?.email === "dhananjaid230@gmail.com" || viewingTeammateProfile.id === currentUserId) ? (
                    <p className="text-xs text-slate-400 font-mono">{viewingTeammateProfile.email}</p>
                  ) : (
                    <p className="text-xs text-slate-500 font-mono italic">Email Encrypted & Protected</p>
                  )}
                  <p className="text-xs text-slate-500 font-sans">{viewingTeammateProfile.department || viewingTeammateProfile.major || "Scholar"} • {viewingTeammateProfile.college || viewingTeammateProfile.institution}</p>
                </div>
              </div>

              {/* Bio description */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Bio / Summary:</span>
                <p className="text-xs text-slate-300 bg-black/30 border border-white/5 p-3.5 rounded-2xl leading-relaxed">
                  "{viewingTeammateProfile.bio || "No summary written."}"
                </p>
              </div>

              {/* Skills Tags */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Technical Expertise:</span>
                <div className="flex flex-wrap gap-1.5">
                  {viewingTeammateProfile.skills && viewingTeammateProfile.skills.map((sk: string, idx: number) => (
                    <span key={idx} className="text-[9px] bg-indigo-500/10 text-indigo-300 font-mono border border-indigo-500/20 px-2 py-0.5 rounded">
                      {sk}
                    </span>
                  ))}
                  {(!viewingTeammateProfile.skills || viewingTeammateProfile.skills.length === 0) && (
                    <span className="text-xs text-slate-500 font-mono">No skill sets registered.</span>
                  )}
                </div>
              </div>

              {/* CV / Resume preview */}
              <div className="space-y-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Academic CV / Resume:</span>
                {viewingTeammateResume ? (
                  <div className="bg-[#12131a] border border-white/5 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-500/10 text-indigo-300 rounded-xl border border-indigo-500/20">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-slate-200">{viewingTeammateResume.name}</h5>
                        <p className="text-[10px] text-slate-500 font-mono">Uploaded: {new Date(viewingTeammateResume.uploadedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <a
                      href={viewingTeammateResume.data}
                      download={viewingTeammateResume.name}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-mono font-bold tracking-wider flex items-center gap-1 cursor-pointer shadow transition-all"
                    >
                      <Download className="w-3.5 h-3.5" /> Download PDF
                    </a>
                  </div>
                ) : (
                  <div className="text-center p-6 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl text-xs font-mono text-slate-500">
                    No Curriculum Vitae file is currently shared.
                  </div>
                )}
              </div>

              {/* Projects list */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Scholastic Portfolio & Projects:</span>
                <div className="grid grid-cols-1 gap-3">
                  {viewingTeammatePrevProjects && viewingTeammatePrevProjects.map((p: any) => (
                    <div key={p.id} className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl space-y-3 font-mono">
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="text-xs font-bold text-white flex items-center gap-2 font-mono">
                            {p.title}
                            <span className="text-[9px] bg-indigo-500/10 text-indigo-300 font-mono px-2 py-0.5 rounded border border-indigo-500/25">
                              {p.role}
                            </span>
                          </h5>
                          <p className="text-[10px] text-slate-500 font-mono mt-1">Completion: {p.completionDate} • Duration: {p.duration}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 font-sans leading-relaxed">{p.description}</p>
                      
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {p.technologies && p.technologies.map((t: string, idx: number) => (
                          <span key={idx} className="text-[9px] bg-white/5 text-slate-400 font-mono px-2 py-0.5 rounded border border-white/5">
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="flex gap-3 pt-1 border-t border-white/[0.03] text-xs">
                        {p.githubUrl && (
                          <a href={p.githubUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> GitHub
                          </a>
                        )}
                        {p.demoUrl && (
                          <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Live Demo
                          </a>
                        )}
                        {p.paperUrl && (
                          <a href={p.paperUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 font-mono flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Research Paper
                          </a>
                        )}
                      </div>
                    </div>
                  ))}

                  {(!viewingTeammatePrevProjects || viewingTeammatePrevProjects.length === 0) && (
                    <div className="text-center p-6 bg-white/[0.02] border border-dashed border-white/5 rounded-2xl text-xs font-mono text-slate-500">
                      No previous portfolio projects are currently registered in this teammate's profile.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Team Invitation Modal */}
      <AnimatePresence>
        {invitingStudent && (
          <div
            id="team-invite-modal-overlay"
            className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              id="team-invite-modal"
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-[#0b0c10] border border-white/10 rounded-3xl max-w-lg w-full p-6 md:p-8 space-y-6 shadow-2xl relative text-left"
            >
              {/* Close Button */}
              <button
                onClick={() => setInvitingStudent(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-full transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-4 pb-4 border-b border-white/5">
                <img
                  src={invitingStudent.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80"}
                  alt={invitingStudent.name}
                  className="w-12 h-12 rounded-full border-2 border-[#c5a059] object-cover"
                />
                <div>
                  <h3 className="text-lg font-bold text-white">Invite {invitingStudent.name}</h3>
                  <p className="text-xs text-[#c5a059] font-mono">{invitingStudent.role} &bull; {invitingStudent.institution}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase block mb-1.5">Select Project Team:</label>
                  <select
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-200 text-xs focus:outline-none focus:border-indigo-500 transition-colors"
                    value={selectedProjectForInvite?.id || ""}
                    onChange={(e) => {
                      const proj = projects.find(p => p.id === e.target.value);
                      setSelectedProjectForInvite(proj || null);
                    }}
                  >
                    <option value="" className="bg-[#0b0c10] text-slate-400">-- Choose one of your project spaces --</option>
                    {projects.filter(p => p.createdBy === currentUserId).map((p) => (
                      <option key={p.id} value={p.id} className="bg-[#0b0c10] text-slate-200">{p.title}</option>
                    ))}
                  </select>
                  {projects.filter(p => p.createdBy === currentUserId).length === 0 && (
                    <p className="text-[10px] text-rose-400 mt-1.5 font-mono">
                      ⚠️ You must post a project listing first as a Team Leader to send invitations.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase block mb-1.5">Personal Recruitment Invitation Message:</label>
                  <textarea
                    rows={4}
                    value={inviteMessage}
                    onChange={(e) => setInviteMessage(e.target.value)}
                    placeholder={`Hi ${invitingStudent.name}! I saw your impressive skills and would love to invite you to join our project team. Let's build something epic together!`}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-slate-200 text-xs focus:outline-none focus:border-indigo-500 transition-colors placeholder-slate-600 resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <button
                  onClick={() => setInvitingStudent(null)}
                  className="bg-white/5 hover:bg-white/10 text-slate-300 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendInvite}
                  disabled={sendingInvite || !selectedProjectForInvite}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/15 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {sendingInvite ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  Send Secure Invitation
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
