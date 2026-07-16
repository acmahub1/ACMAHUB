export interface StudentProfile {
  id: string;
  email: string;
  phoneNumber?: string;
  name: string;
  avatar: string;
  skills: string[]; // Technical skills
  softSkills?: string[]; // Soft skills
  interests?: string[]; // Project interests
  state?: string;
  place?: string;
  linkedin?: string;
  instagram?: string;
  whatsapp?: string;
  tiktok?: string;
  youtube?: string;
  twitter?: string;
  college?: string;
  company?: string;
  linkedinVerifiedStatus?: "Student" | "Employee" | null;
  previousProjects?: string[];
  verified: boolean;
  verificationRequested: boolean;
  institution: string;
  bio: string;
  role: string;
  contact?: string;
  createdAt?: any;
  online?: boolean;
  lastActive?: any;
  banned?: boolean;
  googleUid?: string;
  resume?: {
    name: string;
    type: string;
    data: string; // base64 representation of the PDF or DOC file
    uploadedAt: string;
  };
}

export interface ProjectListing {
  id: string;
  title: string;
  description: string;
  skillsNeeded: string[];
  skillsImportance?: Record<string, "High" | "Medium" | "Low">; // Rated importance of skills
  category: "Hackathon" | "Research" | "Course Project";
  createdBy: string;
  creatorName: string;
  creatorAvatar?: string;
  teamSize: number;
  maxTeamSize: number;
  status: "Open" | "Full" | "Completed";
  members: Array<{
    id: string;
    name: string;
    role: string;
    avatar: string;
    verified: boolean;
  }>;
  createdAt: any;
  attachmentUrl?: string;
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  receiverId: string;
  content: string;
  createdAt: any;
  chatId?: string;
  status?: "sent" | "delivered" | "read";
}

export interface PaperBookmark {
  id: string;
  userId: string;
  paperId: string;
  title: string;
  authors: string;
  summary: string;
  url: string;
  savedAt: string;
}

export interface DeadlineEvent {
  id: string;
  projectId: string;
  projectTitle: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  completed: boolean;
  userId: string;
}

export interface CollabRecord {
  id: string;
  userId: string;
  projectName: string;
  role: string;
  status: "Completed" | "Active" | "Incomplete";
  year: string;
  description: string;
  teammatesCount: number;
}

export interface ThreatLog {
  id: string;
  timestamp: string;
  payload: string;
  vulnerabilityType: string;
  riskScore: number;
  threatClassification: string;
  payloadAnalysis: string;
  howWeDefend: string;
  remediationRecommendation: string;
  mitigationStatus: "BLOCKED" | "INTERCEPTED" | "QUARANTINED";
}

export interface ProjectTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: "Todo" | "InProgress" | "Review" | "Done";
  assignedToId?: string;
  assignedToName?: string;
  assignedToAvatar?: string;
  dueDate?: string;
  createdAt: any;
}

export interface SharedFile {
  id: string;
  projectId: string;
  name: string;
  size: string;
  uploadedBy: string;
  uploaderName: string;
  uploadedAt: any;
  checksum?: string;
}

export interface ProjectActivityLog {
  id: string;
  projectId: string;
  text: string;
  timestamp: any;
  type: "milestone" | "task" | "file" | "system";
  userName?: string;
}

export interface JoinRequest {
  id: string;
  userId: string;
  projectId: string;
  projectTitle: string;
  leaderId: string;
  name: string;
  email: string;
  department: string;
  skills: string[];
  resumeUrl?: string; // or reference
  resume?: {
    name: string;
    type: string;
    data: string;
    uploadedAt: string;
  };
  previousProjects: PreviousProject[];
  message: string;
  createdAt: string;
  status: "Pending" | "Accepted" | "Rejected";
  responseMessage?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "request_sent" | "request_accepted" | "request_rejected" | "resume_uploaded" | "profile_updated" | "member_joined" | "system";
  read: boolean;
  createdAt: string;
  projectId?: string;
}

export interface PreviousProject {
  id: string;
  userId: string;
  title: string;
  description: string;
  role: string;
  technologies: string[];
  duration: string;
  githubUrl?: string;
  demoUrl?: string;
  paperUrl?: string;
  imageUrl?: string;
  completionDate: string;
}

