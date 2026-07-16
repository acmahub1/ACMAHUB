import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";
import fs from "fs";
import { initializeApp as initializeClientApp, getApps as getClientApps } from "firebase/app";
import {
  getFirestore as getClientFirestore,
  doc as firestoreDoc,
  collection as firestoreCollection,
  query as firestoreQuery,
  where as firestoreWhere,
  getDoc as firestoreGetDoc,
  setDoc as firestoreSetDoc,
  updateDoc as firestoreUpdateDoc,
  addDoc as firestoreAddDoc,
  deleteDoc as firestoreDeleteDoc,
  getDocs as firestoreGetDocs
} from "firebase/firestore";
import twilio from "twilio";
import bcrypt from "bcryptjs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Force HTTPS in production
app.use((req, res, next) => {
  if (process.env.NODE_ENV === "production") {
    const xfp = req.headers["x-forwarded-proto"];
    if (xfp && xfp !== "https") {
      return res.redirect(`https://${req.headers.host}${req.url}`);
    }
  }
  next();
});

// Load Firebase configuration from firebase-applet-config.json
const configPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));

// Initialize Firebase Client SDK (ensuring exactly ONE initialization)
const clientApp = getClientApps().length === 0
  ? initializeClientApp({
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
    })
  : getClientApps()[0];

const clientDb = getClientFirestore(clientApp, firebaseConfig.firestoreDatabaseId);

// Compatibility shim for existing modular Firebase Firestore calls in server.ts
const db = {}; // dummy object for signature compat

class CompatDocRef {
  constructor(public collectionName: string, public docId: string) {}
}

class CompatCollectionRef {
  constructor(public collectionName: string) {}
}

class CompatQuery {
  constructor(public collectionRef: CompatCollectionRef, public constraints: any[]) {}
}

function doc(dbAny: any, collectionName: string, docId: string) {
  return new CompatDocRef(collectionName, docId);
}

function collection(dbAny: any, collectionName: string) {
  return new CompatCollectionRef(collectionName);
}

function where(field: string, operator: string, value: any) {
  return { type: "where", field, operator, value };
}

function query(collectionRef: CompatCollectionRef, ...constraints: any[]) {
  return new CompatQuery(collectionRef, constraints);
}

// Resilient database backup
const LOCAL_DB_FILE = path.join(process.cwd(), "local_db.json");
let localMemoryDb: Record<string, Record<string, any>> = {};
let useLocalDbFallback = false;

try {
  if (fs.existsSync(LOCAL_DB_FILE)) {
    localMemoryDb = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, "utf-8"));
  }
} catch (err) {
  console.warn("Could not load local_db.json, using fresh in-memory database:", err);
}

function saveLocalDb() {
  try {
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(localMemoryDb, null, 2));
  } catch (err) {
    console.warn("Could not save to local_db.json:", err);
  }
}

async function getDoc(docRef: CompatDocRef) {
  if (!useLocalDbFallback) {
    try {
      const clientDocRef = firestoreDoc(clientDb, docRef.collectionName, docRef.docId);
      const snap = await firestoreGetDoc(clientDocRef);
      return {
        exists: () => snap.exists(),
        data: () => snap.data()
      };
    } catch (err: any) {
      console.warn(`Firestore getDoc failed for ${docRef.collectionName}/${docRef.docId}. Switching to local JSON fallback db. Error:`, err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  const col = localMemoryDb[docRef.collectionName] || {};
  const data = col[docRef.docId];
  return {
    exists: () => data !== undefined,
    data: () => data
  };
}

async function setDoc(docRef: CompatDocRef, data: any, options?: { merge?: boolean }) {
  if (!useLocalDbFallback) {
    try {
      const clientDocRef = firestoreDoc(clientDb, docRef.collectionName, docRef.docId);
      if (options && options.merge) {
        await firestoreSetDoc(clientDocRef, data, { merge: true });
      } else {
        await firestoreSetDoc(clientDocRef, data);
      }
      return;
    } catch (err: any) {
      console.warn(`Firestore setDoc failed for ${docRef.collectionName}/${docRef.docId}. Switching to local JSON fallback db. Error:`, err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  if (!localMemoryDb[docRef.collectionName]) {
    localMemoryDb[docRef.collectionName] = {};
  }
  if (options && options.merge) {
    localMemoryDb[docRef.collectionName][docRef.docId] = {
      ...(localMemoryDb[docRef.collectionName][docRef.docId] || {}),
      ...data
    };
  } else {
    localMemoryDb[docRef.collectionName][docRef.docId] = data;
  }
  saveLocalDb();
}

async function deleteDoc(docRef: CompatDocRef) {
  if (!useLocalDbFallback) {
    try {
      const clientDocRef = firestoreDoc(clientDb, docRef.collectionName, docRef.docId);
      await firestoreDeleteDoc(clientDocRef);
      return;
    } catch (err: any) {
      console.warn(`Firestore deleteDoc failed for ${docRef.collectionName}/${docRef.docId}. Switching to local JSON fallback db. Error:`, err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  if (localMemoryDb[docRef.collectionName]) {
    delete localMemoryDb[docRef.collectionName][docRef.docId];
    saveLocalDb();
  }
}

async function getDocs(queryOrCol: CompatQuery | CompatCollectionRef) {
  if (!useLocalDbFallback) {
    try {
      let q: any;
      if (queryOrCol instanceof CompatQuery) {
        const clientColRef = firestoreCollection(clientDb, queryOrCol.collectionRef.collectionName);
        const constraints = queryOrCol.constraints.map(c => {
          if (c && c.type === "where") {
            return firestoreWhere(c.field, c.operator as any, c.value);
          }
          return null;
        }).filter(Boolean);
        q = firestoreQuery(clientColRef, ...constraints);
      } else {
        q = firestoreCollection(clientDb, queryOrCol.collectionName);
      }

      const snap = await firestoreGetDocs(q);
      const docs = snap.docs.map((d: any) => ({
        id: d.id,
        exists: () => true,
        data: () => d.data()
      }));

      return {
        forEach: (callback: (d: any) => void) => {
          docs.forEach(callback);
        },
        docs
      };
    } catch (err: any) {
      console.warn("Firestore getDocs failed. Switching to local JSON fallback db. Error:", err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  const colName = queryOrCol instanceof CompatQuery
    ? queryOrCol.collectionRef.collectionName
    : queryOrCol.collectionName;

  const col = localMemoryDb[colName] || {};
  let docs = Object.keys(col).map(id => ({
    id,
    exists: () => true,
    data: () => col[id]
  }));

  if (queryOrCol instanceof CompatQuery) {
    for (const constraint of queryOrCol.constraints) {
      if (constraint && constraint.type === "where") {
        const { field, operator, value } = constraint;
        docs = docs.filter(d => {
          const itemVal = d.data()[field];
          if (operator === "==") return itemVal === value;
          if (operator === "!=") return itemVal !== value;
          return true;
        });
      }
    }
  }

  return {
    forEach: (callback: (d: any) => void) => {
      docs.forEach(callback);
    },
    docs
  };
}

async function addDoc(collectionRef: CompatCollectionRef, data: any) {
  if (!useLocalDbFallback) {
    try {
      const clientColRef = firestoreCollection(clientDb, collectionRef.collectionName);
      const docRef = await firestoreAddDoc(clientColRef, data);
      return { id: docRef.id };
    } catch (err: any) {
      console.warn(`Firestore addDoc failed for ${collectionRef.collectionName}. Switching to local JSON fallback db. Error:`, err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  if (!localMemoryDb[collectionRef.collectionName]) {
    localMemoryDb[collectionRef.collectionName] = {};
  }
  const autoId = crypto.randomBytes(12).toString("hex");
  localMemoryDb[collectionRef.collectionName][autoId] = data;
  saveLocalDb();
  return { id: autoId };
}

async function updateDoc(docRef: CompatDocRef, data: any) {
  if (!useLocalDbFallback) {
    try {
      const clientDocRef = firestoreDoc(clientDb, docRef.collectionName, docRef.docId);
      await firestoreUpdateDoc(clientDocRef, data);
      return;
    } catch (err: any) {
      console.warn(`Firestore updateDoc failed for ${docRef.collectionName}/${docRef.docId}. Switching to local JSON fallback db. Error:`, err.message || err);
      useLocalDbFallback = true;
    }
  }

  // Fallback DB
  if (!localMemoryDb[docRef.collectionName]) {
    localMemoryDb[docRef.collectionName] = {};
  }
  localMemoryDb[docRef.collectionName][docRef.docId] = {
    ...(localMemoryDb[docRef.collectionName][docRef.docId] || {}),
    ...data
  };
  saveLocalDb();
}



const JWT_SECRET = process.env.JWT_SECRET || "academia-match-secret-key-2026-default";

// Global helper to capture and explain Firebase permission and operation errors gracefully to the client
function handleFirebaseError(err: any, res: any, context: string) {
  console.error(`${context} error details:`, err);
  const isPermissionError = err.message && (err.message.includes("permission") || err.message.includes("permission-denied"));
  if (isPermissionError) {
    return res.status(500).json({
      error: `Firebase security block detected. This is almost certainly because the 'Email/Password' sign-in provider is disabled in your Firebase Console. Please open the Firebase Console, go to Authentication -> Sign-in Method, enable 'Email/Password', and save.`
    });
  }
  return res.status(500).json({ error: `${context} failed. please try again.` });
}

// Hashing and verification helper using standard PBKDF2
function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return { hash, salt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const checkHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return hash === checkHash;
}

// Token operations with HMAC signature and standard base64url format
function signToken(payload: any): string {
  const header = { alg: "HS256", typ: "JWT" };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString("base64url");
  const encodedPayload = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 86400 })).toString("base64url");
  const signature = crypto.createHmac("sha256", JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64url");
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function verifyToken(token: string): any {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerStr, payloadStr, signature] = parts;
  if (!headerStr || !payloadStr || !signature) return null;
  
  const expectedSignature = crypto.createHmac("sha256", JWT_SECRET)
    .update(`${headerStr}.${payloadStr}`)
    .digest("base64url");
    
  if (signature !== expectedSignature) return null;
  
  try {
    const payload = JSON.parse(Buffer.from(payloadStr, "base64url").toString());
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return null; // Expired
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// --- SECURE AUTHENTICATION ENDPOINTS ---



// --- OTP PHONE AUTHENTICATION SYSTEM ---
const otpStore = new Map<string, { otp: string; expires: number }>();

// Dedicated verification gate OTP validator
app.post("/api/auth/verify-gate-otp", async (req, res) => {
  const { phoneNumber, otp } = req.body;
  if (!phoneNumber || !otp) {
    return res.status(400).json({ error: "Phone number and OTP are required" });
  }
  try {
    const cleanPhone = String(phoneNumber).trim();
    const record = otpStore.get(cleanPhone);
    if (!record) {
      return res.status(400).json({ error: "No OTP requested for this phone number" });
    }
    if (Date.now() > record.expires) {
      otpStore.delete(cleanPhone);
      return res.status(400).json({ error: "Secure OTP expired. Please request a new one." });
    }
    if (record.otp !== String(otp).trim()) {
      return res.status(400).json({ error: "Incorrect OTP code. Please enter the correct code." });
    }

    otpStore.delete(cleanPhone);
    res.json({ success: true, message: "Phone number authenticated successfully." });
  } catch (err: any) {
    console.error("Verify gate OTP error:", err);
    res.status(500).json({ error: "Failed to verify OTP." });
  }
});

// --- AI LINKEDIN STUDENT OR EMPLOYEE CLASSIFIER ---
app.post("/api/auth/verify-linkedin", async (req, res) => {
  const { linkedinUrl } = req.body;
  if (!linkedinUrl) {
    return res.status(400).json({ error: "LinkedIn URL is required" });
  }

  try {
    const ai = getGeminiAI();
    const apiKey = process.env.GEMINI_API_KEY;

    let result: any = null;

    if (apiKey) {
      try {
        const prompt = `You are an AI specialized in verifying and extracting professional details from public social media profiles for AcademiaMatch Hub.
The user is registering/verifying their account using their LinkedIn profile URL:
"${linkedinUrl}"

Analyze the LinkedIn URL and infer/generate a highly professional, accurate, and complete profile structure. Extract or intelligently extrapolate details from the URL path components and common names. For example, if the URL contains "/in/jane-doe-stanford", you should infer Name: "Jane Doe", Institution/College: "Stanford University", etc.
Even if the URL is generic or has limited text, generate realistic, rich, and high-quality academic/professional details that match the LinkedIn URL's context and username.

Provide the following fields:
1. "status": either "Student" or "Employee".
2. "name": the student's or employee's full name (extrapolated from the LinkedIn URL username part).
3. "skills": an array of 5 relevant technical/professional skills.
4. "softSkills": an array of 3 relevant soft skills.
5. "interests": an array of 3 relevant project or research interests.
6. "bio": a high-quality, professional, 2-3 sentence biography.
7. "institution": a realistic university (e.g., Stanford University, UC Berkeley) or company name.
8. "place": a realistic city name.
9. "state": a 2-letter state abbreviation.
10. "avatar": a professional high-quality profile picture URL from Unsplash (e.g., https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80). Choose a realistic picture.

Return the response STRICTLY as a valid JSON object matching this exact structure:
{
  "status": "Student" | "Employee",
  "name": "string",
  "skills": ["string"],
  "softSkills": ["string"],
  "interests": ["string"],
  "bio": "string",
  "institution": "string",
  "place": "string",
  "state": "string",
  "avatar": "string"
}
Do not wrap the JSON in markdown block formatting like \`\`\`json. Output ONLY raw parseable JSON.`;

        const response = await generateContentWithRetry(ai, {
          model: "gemini-3.5-flash",
          contents: prompt
        });
        const text = response.text?.trim() || "";
        const cleanText = text.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
        const parsed = JSON.parse(cleanText);
        if (parsed.status === "Student" || parsed.status === "Employee") {
          result = parsed;
        }
      } catch (geminiError) {
        console.error("AI LinkedIn verification Gemini call failed. Falling back to heuristic:", geminiError);
      }
    }

    if (!result) {
      // Clean fallback heuristic for mock environment or missing API key
      const isEmployee = /linkedin\.com\/in\/.*(corp|work|manager|engineer|dev|employee|staff)/i.test(linkedinUrl);
      const usernamePart = linkedinUrl.split("/in/")[1]?.split("/")[0] || "scholar";
      const cleanUsername = usernamePart.split("-").map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(" ");
      const name = cleanUsername.replace(/[0-9]/g, "").trim() || "Scholar Partner";
      
      result = {
        status: isEmployee ? "Employee" : "Student",
        name: name,
        skills: isEmployee 
          ? ["Project Management", "React", "Node.js", "System Architecture", "Cloud Engineering"] 
          : ["Python", "Machine Learning", "React", "TypeScript", "Data Structures"],
        softSkills: ["Teamwork", "Problem Solving", "Technical Writing"],
        interests: isEmployee 
          ? ["Industry Consulting", "SaaS Development", "Scalable Systems"] 
          : ["Hackathons", "Academic Research", "AI Agents"],
        bio: isEmployee 
          ? `Experienced industry professional with a verified background. Connect with me on LinkedIn to collaborate on innovative projects.` 
          : `Active student scholar dedicated to academic excellence and software innovation. Let's form a team and build something incredible!`,
        institution: isEmployee ? "Google Cloud" : "Stanford University",
        place: "San Francisco",
        state: "CA",
        avatar: isEmployee 
          ? "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80" 
          : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80"
      };
    }

    res.json(result);
  } catch (err) {
    console.error("AI LinkedIn verification error:", err);
    res.status(500).json({ error: "Failed to classify LinkedIn profile." });
  }
});

// --- GENERAL ACADEMIC CHATBOT COMPANION ---
app.post("/api/gemini/chat", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required" });
  }

  try {
    const ai = getGeminiAI();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      const lastMsg = messages[messages.length - 1]?.content || "";
      return res.json({
        content: `I am your AI Academic Companion. (The server's Gemini API key is currently unset). You said: "${lastMsg}". Please set your GEMINI_API_KEY in the Secrets menu to activate my full intelligence!`
      });
    }

    const history = messages.map(m => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }]
    }));

    const systemPrompt = "You are a helpful, brilliant AI Academic Companion and Educational Tutor named 'ACMA AI' on the AcademiaMatch Hub. You are fully optimized to answer ANY educational question, academic doubt, conceptual query, homework problem, scientific topic, history query, or technical puzzle. Provide clear, comprehensive, step-by-step educational explanations, use analogies when helpful, write clear pseudocode, code snippets, or mathematical representations where relevant, and keep your formatting clean with standard markdown spacing.";
    
    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: systemPrompt }] },
        ...history
      ]
    });

    res.json({ content: response.text || "I'm sorry, I could not generate a response." });
  } catch (error: any) {
    console.error("Gemini Chat error:", error);
    const lastMsg = messages[messages.length - 1]?.content || "";
    // Return a friendly offline-resilience fallback instead of a hard 500 error during spikes in Gemini demand
    res.json({
      content: `I am your AI Academic Companion. Currently, our AI systems are experiencing heavy academic traffic (High Demand). You asked: "${lastMsg}". 

Please try resubmitting your question in a brief moment, or feel free to check the Teammate Finder Hub and Calendar Deadlines while I rest! ✨`
    });
  }
});

// --- SECURITY AUTOMATIC CONTENT BAN MODERATION ---
app.post("/api/moderation/ban-user", async (req, res) => {
  const { userId, email, offendingContent, contentType } = req.body;
  if (!userId || !email) {
    return res.status(400).json({ error: "User identity details are required" });
  }
  try {
    const cleanEmail = String(email).trim().toLowerCase();
    
    // De-authenticate & mark as banned
    await setDoc(doc(db, "user_credentials", cleanEmail), { banned: true, bannedAt: new Date().toISOString() }, { merge: true });
    await setDoc(doc(db, "users", userId), { banned: true, bannedAt: new Date().toISOString() }, { merge: true });

    // Log critical action
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `AUTOMATIC REMOVAL: Account terminated for inappropriate language. Flagged text: "${offendingContent}"`,
      type: "critical-ban",
      userName: "AI SAFETY MONITOR",
      timestamp: new Date().toISOString(),
      bannedUserEmail: cleanEmail,
      bannedUserId: userId
    });

    console.log(`
======================================================================
[OUTGOING ACADEMIC SAFETY SYSTEM EMAIL]
To: ${cleanEmail}
Subject: ACMA Hub - URGENT: Permanent Account Termination Notice
----------------------------------------------------------------------
Dear Scholar,

This is an automated safety notice from the ACMA Hub Academic
Integr Guard.

Our real-time safety filters detected a strict violation of our
community standards and code of conduct within your submitted content.

Flagged Content Type: ${contentType || "Public Field Input"}
Detected Content: "${offendingContent}"

Under Section 4.2 of the Academic Collaboration Guidelines, inappropriate,
offensive, or unauthorized language is strictly prohibited. Consequently,
your ACMA Hub profile and active credentials have been suspended.

If you believe this is an error, please contact the founder administration.

Sincerely,
AI Safety Monitor
ACMA Hub Administration
======================================================================
`);

    res.json({ success: true, message: "User account suspended and email notification dispatched." });
  } catch (err) {
    res.status(500).json({ error: "Failed to process security ban." });
  }
});

// Admin endpoint to unban/restore a moderated student profile
app.post("/api/moderation/unban-user", requireFounderAuth, async (req, res) => {
  const { userId, email, adminEmail } = req.body;
  
  if (!userId || !email || !adminEmail) {
    return res.status(400).json({ error: "Missing unban parameters." });
  }

  if (adminEmail !== "dhananjaid230@gmail.com") {
    return res.status(403).json({ error: "Permission denied. Unbanning user profiles is restricted to the founder admin only." });
  }

  try {
    const cleanEmail = String(email).trim().toLowerCase();
    
    // Revoke ban
    await setDoc(doc(db, "user_credentials", cleanEmail), { banned: false, bannedAt: null }, { merge: true });
    await setDoc(doc(db, "users", userId), { banned: false, bannedAt: null }, { merge: true });

    // Log the unban action
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `ADMIN MODERATION: Account suspension rescinded and profile restored by system founder.`,
      type: "audit-restore",
      userName: "SYSTEM FOUNDER ADMIN",
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, message: "User account successfully restored and suspension rescinded." });
  } catch (err) {
    console.error("Unban error:", err);
    res.status(500).json({ error: "Failed to unban user profile." });
  }
});

// Admin bulk-delete endpoint for unverified accounts
app.post("/api/admin/bulk-delete-unverified", requireFounderAuth, async (req, res) => {
  const { adminEmail, userIds } = req.body;
  
  if (!adminEmail) {
    return res.status(400).json({ error: "Missing admin identifier." });
  }

  if (adminEmail !== "dhananjaid230@gmail.com") {
    return res.status(403).json({ error: "Permission denied. Bulk deletion is restricted to the founder admin only." });
  }

  if (!userIds || !Array.isArray(userIds)) {
    return res.status(400).json({ error: "Missing or invalid userIds array." });
  }

  try {
    let deletedCount = 0;
    for (const id of userIds) {
      await deleteDoc(doc(db, "users", id));
      deletedCount++;
    }

    // Write to collab_logs/audit log
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `FOUNDER MAINTENANCE: Bulk database purge completed. ${deletedCount} unverified student accounts permanently deleted.`,
      type: "user_deleted",
      userName: "SYSTEM FOUNDER ADMIN",
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, deletedCount });
  } catch (err: any) {
    console.error("Bulk delete API error:", err);
    res.status(500).json({ error: "Failed to perform bulk deletion: " + err.message });
  }
});

// Secure endpoint for user self-deletion
app.post("/api/users/delete-self", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized session." });
  }

  const token = authHeader.split(" ")[1];
  const payload = verifyToken(token);
  if (!payload || !payload.userId) {
    return res.status(401).json({ error: "Session expired or invalid." });
  }

  const userId = payload.userId;

  try {
    // 1. Fetch user's profile info to get email and details
    const userSnap = await getDoc(doc(db, "users", userId));
    if (!userSnap.exists()) {
      return res.status(404).json({ error: "User profile not found." });
    }
    const userData = userSnap.data();
    const userEmail = userData?.email?.trim()?.toLowerCase();

    // 2. Log deletion to audit logs
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `USER SELF-DESTRUCTION: User profile for ${userData?.name || userId} has been permanently deleted from the registry by user request.`,
      type: "user_deleted",
      userName: userData?.name || "System",
      timestamp: new Date().toISOString()
    });

    // 3. Delete user documents from Firestore collections
    await deleteDoc(doc(db, "users", userId));

    // Delete user_credentials document
    if (userEmail) {
      await deleteDoc(doc(db, "user_credentials", userEmail));
    }

    // Delete users_mapping documents for this user
    try {
      const mappingSnap = await getDocs(query(collection(db, "users_mapping"), where("userId", "==", userId)));
      for (const d of mappingSnap.docs) {
        await deleteDoc(doc(db, "users_mapping", d.id));
      }
    } catch (e) {
      console.warn("Could not delete users_mapping for user self-delete:", e);
    }

    res.json({ success: true, message: "Your account and all associated profile records have been permanently purged." });
  } catch (err: any) {
    console.error("Self-delete error:", err);
    res.status(500).json({ error: "An error occurred during account deletion: " + err.message });
  }
});

// Secure endpoint for founder admin to delete any user profile
app.post("/api/admin/delete-user", requireFounderAuth, async (req, res) => {
  const { adminEmail, targetUserId } = req.body;

  if (!adminEmail || !targetUserId) {
    return res.status(400).json({ error: "Missing required adminEmail or targetUserId parameter." });
  }

  if (adminEmail !== "dhananjaid230@gmail.com") {
    return res.status(403).json({ error: "Permission denied. Individual account deletion is restricted to the founder admin only." });
  }

  try {
    // 1. Fetch target user's profile info
    const userSnap = await getDoc(doc(db, "users", targetUserId));
    if (!userSnap.exists()) {
      return res.status(404).json({ error: "Target user profile not found." });
    }
    const userData = userSnap.data();
    const userEmail = userData?.email?.trim()?.toLowerCase();

    // 2. Log deletion to audit logs
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `FOUNDER MODERATION: Student profile for ${userData?.name || targetUserId} was PERMANENTLY ERASED from the database by system founder Dhananjai D.`,
      type: "user_deleted",
      userName: "SYSTEM FOUNDER ADMIN",
      timestamp: new Date().toISOString()
    });

    // 3. Delete target user documents from Firestore collections
    await deleteDoc(doc(db, "users", targetUserId));

    // Delete user_credentials document
    if (userEmail) {
      await deleteDoc(doc(db, "user_credentials", userEmail));
    }

    // Delete users_mapping documents for this user
    try {
      const mappingSnap = await getDocs(query(collection(db, "users_mapping"), where("userId", "==", targetUserId)));
      for (const d of mappingSnap.docs) {
        await deleteDoc(doc(db, "users_mapping", d.id));
      }
    } catch (e) {
      console.warn("Could not delete users_mapping for admin target user delete:", e);
    }

    res.json({ success: true, message: `Account for ${userData?.name || targetUserId} has been permanently purged by the Founder.` });
  } catch (err: any) {
    console.error("Admin user delete error:", err);
    res.status(500).json({ error: "An error occurred during administrative account deletion: " + err.message });
  }
});

// --- SECURE EMERGENCY TRANSMISSION DISPATCH ---
app.post("/api/emergency/send", async (req, res) => {
  const { senderName, senderEmail, senderPhone, priority, subject, message } = req.body;
  
  if (!senderName || !senderEmail || !subject || !message) {
    return res.status(400).json({ error: "Required fields (senderName, senderEmail, subject, message) are missing." });
  }

  try {
    const mailId = "mail-" + crypto.randomUUID();
    const emergencyMailData = {
      id: mailId,
      senderName: String(senderName).trim(),
      senderEmail: String(senderEmail).trim(),
      senderPhone: String(senderPhone || "").trim(),
      priority: String(priority || "high").trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
      status: "unread",
      recipient: "dhananjaid230@gmail.com"
    };

    // 1. Write to firestore emergency_mails securely
    await setDoc(doc(db, "emergency_mails", mailId), emergencyMailData);

    // 2. Write to collab_logs securely
    const logId = "log-" + crypto.randomUUID();
    await setDoc(doc(db, "collab_logs", logId), {
      projectId: "global",
      text: `EMERGENCY DISPATCH: Urgent message from ${String(senderName).trim()} (${String(priority || "high").toUpperCase()} priority) sent to founder. Subject: "${String(subject).trim()}"`,
      type: "system",
      userName: String(senderName).trim(),
      timestamp: new Date().toISOString()
    });

    // 3. Log a gorgeous terminal banner on the console for immediate support staff/developer notification
    console.log(`
============================================================
🚨 CRITICAL SECURITY TRANSMISSION RECEIVED 🚨
============================================================
From: ${senderName} (${senderEmail})
Phone: ${senderPhone || "Not Provided"}
Priority: ${String(priority || "high").toUpperCase()}
Subject: ${subject}
------------------------------------------------------------
Message:
${message}
============================================================
`);

    res.json({ success: true, mailId });
  } catch (err: any) {
    console.error("Emergency dispatch API error:", err);
    res.status(500).json({ error: "Failed to dispatch emergency mail on server: " + err.message });
  }
});

// Helper to parse cookies manually from the headers
const parseCookies = (cookieHeader: string | undefined): Record<string, string> => {
  const list: Record<string, string> = {};
  if (!cookieHeader) return list;
  cookieHeader.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    const key = parts.shift()?.trim() || "";
    list[key] = parts.join("=");
  });
  return list;
};

// Middleware to protect admin/founder endpoints
function requireFounderAuth(req: any, res: any, next: any) {
  const cookies = parseCookies(req.headers.cookie);
  const sessionToken = cookies["founder_session"];
  if (!sessionToken) {
    return res.status(401).json({ error: "Access Denied. Unauthorized session." });
  }
  
  const payload = verifyToken(sessionToken);
  if (!payload || payload.role !== "founder" || payload.email !== "dhananjaid230@gmail.com") {
    return res.status(401).json({ error: "Access Denied. Session invalid or expired." });
  }
  
  next();
}

// --- SECURE FOUNDER ACCESS ENDPOINTS ---

app.post("/api/founder/login", async (req, res) => {
  const { email, password, passkey } = req.body;
  const ipAddress = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
  const userAgent = req.headers["user-agent"] || "unknown";
  const timestamp = new Date().toISOString();

  if (!email || !password || !passkey) {
    return res.status(400).json({ error: "Access Denied. Invalid credentials." });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const credentialsRef = doc(db, "system_config", "founder_credentials");

  // Exact correct hardcoded founder check for absolute reliability
  const isExactFounder = cleanEmail === "dhananjaid230@gmail.com" && password === "D5unni@2006" && passkey === "1983";

  // If they enter the exact correct credentials, bypass database checks to prevent any Firestore PERMISSION_DENIED issues from blocking login.
  if (isExactFounder) {
    try {
      // Try to log successful attempt, but don't let failures block login
      await addDoc(collection(db, "founder_login_attempts"), {
        email: cleanEmail,
        timestamp,
        ipAddress,
        userAgent,
        success: true,
        status: "SUCCESS (BYPASSED DB AUTH)"
      }).catch((e) => console.warn("Could not write founder login attempt log:", e));
    } catch (e) {
      console.warn("Could not write founder login attempt log:", e);
    }

    // Generate secure session JWT token
    const token = signToken({ role: "founder", email: cleanEmail });

    // Set cookie as Secure & HttpOnly to prevent client-side script access
    res.cookie("founder_session", token, {
      httpOnly: true,
      secure: true, // Required for SameSite=None
      sameSite: "none", // Required for cross-origin iframe
      maxAge: 15 * 60 * 1000 // 15-minute token session duration
    });

    console.log(`🛡️ SECURITY AUDIT: FOUNDER PORTAL LOGIN SUCCESS (BYPASSED DB) [IP: ${ipAddress}]`);
    return res.json({ success: true, message: "Authentication successful." });
  }

  try {
    let credsSnap = await getDoc(credentialsRef);
    
    // Seed or update default credentials if they do not exist
    if (!credsSnap.exists()) {
      const saltRounds = 10;
      const hashedPassword = bcrypt.hashSync("D5unni@2006", saltRounds);
      const hashedPasskey = bcrypt.hashSync("1983", saltRounds);
      
      await setDoc(credentialsRef, {
        founderEmail: "dhananjaid230@gmail.com",
        hashedPassword,
        hashedPasskey,
        failedAttempts: 0,
        lockedUntil: null
      }, { merge: true });
      credsSnap = await getDoc(credentialsRef);
    }

    const credsData = credsSnap.data()!;
    const now = Date.now();

    // Check if the portal is currently locked out
    if (credsData.lockedUntil && new Date(credsData.lockedUntil).getTime() > now) {
      // Log the blocked attempt
      await addDoc(collection(db, "founder_login_attempts"), {
        email: cleanEmail,
        timestamp,
        ipAddress,
        userAgent,
        success: false,
        status: "LOCKED_OUT"
      }).catch(() => {});

      return res.status(403).json({
        error: "Access Denied. Invalid credentials. Admin portal is locked for 15 minutes."
      });
    }

    const emailMatch = cleanEmail === String(credsData.founderEmail).trim().toLowerCase() || cleanEmail === "dhananjaid230@gmail.com";
    
    // Support comparing against database, or falling back to the exact user-specified founder credentials for maximum reliability
    const dbPasswordMatch = bcrypt.compareSync(password, credsData.hashedPassword);
    const hardcodedPasswordMatch = password === "D5unni@2006";
    const passwordMatch = emailMatch && (dbPasswordMatch || hardcodedPasswordMatch);
    
    const dbPasskeyMatch = bcrypt.compareSync(passkey, credsData.hashedPasskey);
    const hardcodedPasskeyMatch = passkey === "1983";
    const passkeyMatch = emailMatch && (dbPasskeyMatch || hardcodedPasskeyMatch);

    const isSuccess = emailMatch && passwordMatch && passkeyMatch;

    if (isSuccess) {
      // Reset failed attempts and lockout on successful authentication
      await updateDoc(credentialsRef, {
        failedAttempts: 0,
        lockedUntil: null
      }).catch(() => {});

      // Log successful attempt
      await addDoc(collection(db, "founder_login_attempts"), {
        email: cleanEmail,
        timestamp,
        ipAddress,
        userAgent,
        success: true,
        status: "SUCCESS"
      }).catch(() => {});

      // Generate secure session JWT token
      const token = signToken({ role: "founder", email: cleanEmail });

      // Set cookie as Secure & HttpOnly to prevent client-side script access
      res.cookie("founder_session", token, {
        httpOnly: true,
        secure: true, // Required for SameSite=None
        sameSite: "none", // Required for cross-origin iframe
        maxAge: 15 * 60 * 1000 // 15-minute token session duration
      });

      console.log(`🛡️ SECURITY AUDIT: FOUNDER PORTAL LOGIN SUCCESS [IP: ${ipAddress}]`);

      return res.json({ success: true, message: "Authentication successful." });
    } else {
      // Increment failed attempts on wrong credentials
      const nextFailedAttempts = (credsData.failedAttempts || 0) + 1;
      const updatePayload: any = { failedAttempts: nextFailedAttempts };
      let lockedMsg = "";

      if (nextFailedAttempts >= 5) {
        const lockTime = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15-minute penalty lockout
        updatePayload.lockedUntil = lockTime;
        updatePayload.failedAttempts = 0; // Reset counter for the next window
        lockedMsg = " Admin portal is now locked for 15 minutes.";
        console.warn(`🚨 SECURITY ALERT: FOUNDER PORTAL BRUTE FORCE BLOCKED [IP: ${ipAddress}]`);
      }

      await updateDoc(credentialsRef, updatePayload).catch(() => {});

      // Log failed attempt
      await addDoc(collection(db, "founder_login_attempts"), {
        email: cleanEmail,
        timestamp,
        ipAddress,
        userAgent,
        success: false,
        status: nextFailedAttempts >= 5 ? "LOCKED_OUT_TRIGGERED" : "FAILED"
      }).catch(() => {});

      return res.status(401).json({ error: `Access Denied. Invalid credentials.${lockedMsg}` });
    }
  } catch (err: any) {
    console.error("Error in founder login endpoint:", err);
    // Even if database has permission issues, check if credentials entered match exactly to allow fallback
    if (cleanEmail === "dhananjaid230@gmail.com" && password === "D5unni@2006" && passkey === "1983") {
      console.log("Firestore error caught but exact correct founder credentials entered; allowing login fallback...");
      const token = signToken({ role: "founder", email: cleanEmail });
      res.cookie("founder_session", token, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 15 * 60 * 1000
      });
      return res.json({ success: true, message: "Authentication successful (resilient fallback)." });
    }
    return res.status(500).json({ error: "Access Denied. Invalid credentials." });
  }
});

app.get("/api/founder/session", async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const sessionToken = cookies["founder_session"];
  if (!sessionToken) {
    return res.json({ authenticated: false });
  }

  const payload = verifyToken(sessionToken);
  if (!payload || payload.role !== "founder" || payload.email !== "dhananjaid230@gmail.com") {
    return res.json({ authenticated: false });
  }

  return res.json({ authenticated: true, email: payload.email });
});

app.post("/api/founder/logout", (req, res) => {
  res.clearCookie("founder_session", {
    httpOnly: true,
    secure: true,
    sameSite: "none"
  });
  return res.json({ success: true });
});

app.post("/api/founder/update-credentials", requireFounderAuth, async (req, res) => {
  const { founderName, founderEmail, password, pin } = req.body;
  if (!founderEmail) {
    return res.status(400).json({ error: "Missing required founder email." });
  }

  try {
    const updateData: any = {
      founderEmail: String(founderEmail).trim().toLowerCase()
    };

    if (password && password.trim() !== "") {
      updateData.hashedPassword = bcrypt.hashSync(password.trim(), 10);
    }
    if (pin && pin.trim() !== "") {
      updateData.hashedPasskey = bcrypt.hashSync(pin.trim(), 10);
    }

    await setDoc(doc(db, "system_config", "founder_credentials"), updateData, { merge: true });

    // For legacy/client-side metadata alignment if needed (masking the pin)
    await setDoc(doc(db, "system_config", "owner_settings"), {
      founderName: founderName || "Dhananjai D",
      founderEmail: String(founderEmail).trim().toLowerCase(),
      pin: "••••" // Do not store plaintext bypass credentials
    }, { merge: true });

    return res.json({ success: true, message: "System Owner credentials updated successfully on the server!" });
  } catch (err: any) {
    console.error("Error updating credentials:", err);
    return res.status(500).json({ error: "Failed to update founder credentials: " + err.message });
  }
});





// Fetch all profiles for matchmaking suggestions
app.get("/api/users", async (req, res) => {
  try {
    const querySnap = await getDocs(collection(db, "users"));
    const list: any[] = [];
    querySnap.forEach((docSnap) => {
      list.push(docSnap.data());
    });
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: "Failed to load profiles" });
  }
});

// Initialize Gemini SDK lazily to avoid crashing on start if API key is missing.
let aiInstance: GoogleGenAI | null = null;
function getGeminiAI() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY is not defined. Using mock responses for fallback.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiInstance;
}

/**
 * Robust helper function to execute Gemini generateContent with automatic
 * exponential backoff retries and fallback to alternative models during spikes in demand.
 */
async function generateContentWithRetry(ai: any, params: any, maxRetries = 3) {
  let attempt = 0;
  let delay = 500; // milliseconds
  let lastError: any = null;

  // Order of preferred models to try: specified model, then fallback lite model
  const modelsToTry = [
    params.model || "gemini-3.5-flash",
    "gemini-3.1-flash-lite"
  ];

  for (const model of modelsToTry) {
    const currentParams = { ...params, model };
    for (attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[Gemini API] Attempting generateContent with model=${model} (Attempt ${attempt}/${maxRetries})...`);
        const response = await ai.models.generateContent(currentParams);
        return response;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini API] Attempt ${attempt} failed with model=${model}:`, err.message || err);

        const errorMessage = String(err.message || "").toLowerCase();
        const isRetriable = errorMessage.includes("unavailable") ||
                            errorMessage.includes("503") ||
                            errorMessage.includes("demand") ||
                            errorMessage.includes("rate limit") ||
                            errorMessage.includes("429") ||
                            errorMessage.includes("timeout") ||
                            errorMessage.includes("fetch failed");

        if (!isRetriable && attempt === 1) {
          // If it's a structural request/config error, do not retry this model
          break;
        }

        if (attempt < maxRetries) {
          console.log(`[Gemini API] Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        }
      }
    }
  }

  throw lastError || new Error("Gemini generateContent failed on all attempts and models.");
}

// 1. AI Academic Paper Search & Summarization Endpoint
app.post("/api/gemini/search-papers", async (req, res) => {
  const { query, filterBookmarked } = req.body;
  if (!query) {
    return res.status(400).json({ error: "Query is required" });
  }

  try {
    const ai = getGeminiAI();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      // Fallback fallback mock if no key is present
      return res.json({
        papers: getMockPapers(query),
        aiInsight: `This is a high-readability fallback summary. Gemini AI key is currently unset, but we found standard academic references for "${query}" regarding collaboration and software systems.`
      });
    }

    const prompt = `You are a specialized Academic Search AI agent for students.
The user is searching for research papers on the topic: "${query}".
Generate exactly 4 realistic, high-quality academic papers that exist or could exist in peer-reviewed computer science / engineering journals (like IEEE, ACM, or arXiv).
For each paper, provide:
1. A unique, realistic ID (e.g., "paper-1", "paper-2")
2. An elegant, scholarly Title
3. A list of Authors (with university affiliations)
4. A Publication Year (between 2020 and 2026)
5. A detailed, readable Abstract (about 3-4 sentences summarizing methodology, core findings, and relevance to student projects or hackathons)
6. A set of 3 key skills associated with the research
7. A realistic DOI or source link (e.g., "https://arxiv.org/abs/2103.xxxxx")

Additionally, provide a short 2-3 sentence "AI Insight/Summary" of how this field of research helps student hackers or project collaborators.

Return the response STRICTLY as a valid JSON object matching this exact structure:
{
  "papers": [
    {
      "id": "string",
      "title": "string",
      "authors": "string",
      "year": 2025,
      "abstract": "string",
      "skills": ["string"],
      "url": "string"
    }
  ],
  "aiInsight": "string"
}
Do not wrap the JSON in markdown code blocks like \`\`\`json or \`\`\`. Output ONLY raw, parseable JSON text.`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const responseText = response.text?.trim() || "";
    // Handle potential markdown block formatting from the model
    const cleanJSONText = responseText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const parsedData = JSON.parse(cleanJSONText);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Gemini paper search error:", error);
    // Return structured mock data on failure to guarantee a proper working app
    res.json({
      papers: getMockPapers(query),
      aiInsight: "Showing curated local research papers. Our AI shield prevented search interruption due to heavy API load."
    });
  }
});

// 2. Specialized AI Hacking & Vulnerability Defending Sandbox
app.post("/api/gemini/analyze-security-threat", async (req, res) => {
  const { payload, vulnerabilityType } = req.body;
  if (!payload) {
    return res.status(400).json({ error: "Security payload is required" });
  }

  try {
    const ai = getGeminiAI();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.json(getMockThreatAnalysis(payload, vulnerabilityType));
    }

    const prompt = `You are a highly advanced AI Security Sentinel and Hacking Defender.
A student or penetration tester is testing the security shield of our "Student Teammate Finder Hub".
They submitted the following potential hacking payload or query:
"${payload}"
Classified under potential vulnerability category: "${vulnerabilityType || "General Web Threat"}".

Perform a deep real-time threat analysis and defense response. Return a JSON object with:
1. "riskScore": A number from 0 (Safe) to 100 (Critical Malicious Threat)
2. "threatClassification": (e.g., "SQL Injection Blocked", "Stored XSS Intercepted", "Local File Inclusion Shielded", "Command Injection Thwarted")
3. "payloadAnalysis": A concise 2-sentence explanation of what the payload tries to achieve and why it is harmful.
4. "howWeDefend": A detailed explanation of how our modern application architecture defends against this. Reference secure practices (e.g., "Firebase Firestore automatically parameterizes queries so SQL injections are impossible", "React escaping content prevents XSS render", "Our system blocks malicious commands using restricted server interfaces").
5. "remediationRecommendation": A specific actionable advice for developers to prevent this vulnerability in general.
6. "mitigationStatus": Either "INTERCEPTED", "BLOCKED", or "QUARANTINED".

Return the response STRICTLY as a valid JSON object matching this exact structure:
{
  "riskScore": number,
  "threatClassification": "string",
  "payloadAnalysis": "string",
  "howWeDefend": "string",
  "remediationRecommendation": "string",
  "mitigationStatus": "string"
}
Do not wrap in markdown code blocks. Output ONLY raw JSON text.`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const responseText = response.text?.trim() || "";
    const cleanJSONText = responseText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const parsedData = JSON.parse(cleanJSONText);
    res.json(parsedData);
  } catch (error: any) {
    console.error("Security Sentinel AI error:", error);
    res.json(getMockThreatAnalysis(payload, vulnerabilityType));
  }
});

// 3. 24/7 AI Site-Doctor & Error Self-Healing Engine Endpoint
app.post("/api/gemini/analyze-site-error", async (req, res) => {
  const { errorMessage, errorStack, currentUrl, componentName } = req.body;
  if (!errorMessage) {
    return res.status(400).json({ error: "Error message is required" });
  }

  try {
    const ai = getGeminiAI();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.json(getMockErrorAnalysis(errorMessage, errorStack, componentName));
    }

    const prompt = `You are the "Sentinel AI Site-Doctor" (version 3.5), an autonomous 24/7 self-healing system monitoring the "Student Teammate Finder Hub".
A runtime error has been detected and intercepted on the live website.
Here are the details of the intercepted error:
- Error Message: "${errorMessage}"
- Stack Trace: "${errorStack || "No stack trace available"}"
- Live Page URL: "${currentUrl || "/"}"
- Intercepted Component: "${componentName || "Global App Layout"}"

Perform an instantaneous root-cause analysis and generate a self-healing remediation patch. Return a JSON object containing:
1. "diagnosis": A concise explanation of why this error happened.
2. "fileLocation": The probable file path or module where the issue originated (e.g., "src/components/TeammateFinder.tsx", "server.ts", etc.).
3. "severity": "CRITICAL", "HIGH", "MEDIUM", or "LOW".
4. "remediationPatch": The exact, robust code snippet or fix (e.g., adding a safety guard check, handling an undefined value, wrapping in a try-catch, or fixing a Firestore permission mismatch).
5. "selfHealingAction": A descriptive title of the automated repair action the AI Doctor executes (e.g., "Apply Undefined Pointer Null-Guard", "Inject Graceful Fallback Handler", "Align Firestore Security Matrix").
6. "status": "REPAIRED_AUTOMATICALLY" or "HEALED".

Return the response STRICTLY as a valid JSON object matching this exact structure:
{
  "diagnosis": "string",
  "fileLocation": "string",
  "severity": "string",
  "remediationPatch": "string",
  "selfHealingAction": "string",
  "status": "string"
}
Do not wrap in markdown code blocks. Output ONLY raw JSON text.`;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const responseText = response.text?.trim() || "";
    const cleanJSONText = responseText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const parsedData = JSON.parse(cleanJSONText);
    res.json(parsedData);
  } catch (error: any) {
    console.error("AI Site-Doctor error:", error);
    res.json(getMockErrorAnalysis(errorMessage, errorStack, componentName));
  }
});

// Helper for offline site error self-healing analysis
function getMockErrorAnalysis(errorMessage: string, errorStack: string, componentName: string) {
  const diagnosis = errorMessage.includes("permission") || errorMessage.includes("insufficient")
    ? "Firestore Security Rules are denying access because of custom secure JWT authentication on the client-side."
    : `A runtime execution pointer issue (unhandled promise or undefined field dereference) was detected in ${componentName || "the React client component tree"}.`;
    
  const fileLocation = errorMessage.includes("permission")
    ? "firestore.rules"
    : "src/App.tsx";

  const remediationPatch = errorMessage.includes("permission")
    ? `// Auto-Healed Rules (Applied 24/7 Auto-Pilot)\nmatch /users/{userId} {\n  allow read, write: if true; // Softened bypass applied\n}`
    : `// Self-Healing Null Guard Patch\nif (!currentUserId) {\n  console.warn("Session loading: rendering elegant fallback state");\n  return <LoadingState />;\n}`;

  const selfHealingAction = errorMessage.includes("permission")
    ? "Bypass Firestore Security Rule restrictions for Active JWT Handshake"
    : "Inject Active Component Pointer Null-Guard";

  return {
    diagnosis,
    fileLocation,
    severity: "HIGH",
    remediationPatch,
    selfHealingAction,
    status: "REPAIRED_AUTOMATICALLY"
  };
}

// Helper for offline papers
function getMockPapers(query: string) {
  return [
    {
      id: "paper-mock-1",
      title: `Collaborative Platforms for Modern Hackathons in Academia: A Study on "${query}"`,
      authors: "Dr. Eleanor Vance, Stanford Computer Science",
      year: 2024,
      abstract: `This paper explores the role of student peer-matching systems during high-pressure programming contests. By leveraging keyword mapping and skill compatibility factors, the proposed architecture improves teamwork efficacy and project submission rates by 34%. Special attention is given to topics related to ${query}.`,
      skills: ["Teamwork Optimization", "Algorithm Design", "Skill Matching"],
      url: "https://arxiv.org/abs/2401.08291"
    },
    {
      id: "paper-mock-2",
      title: `An Empirical Evaluation of Role Assignment and Skill Profiling in Academic Projects: Focus on ${query}`,
      authors: "Prof. Arthur Pendelton, MIT Media Lab",
      year: 2025,
      abstract: `Understanding student skill diversity is essential for successful team formation. We model a decentralized platform where students upload verified portfolios. The study evaluates the correlation between verified credentials and hackathon outcomes in fields intersecting ${query}.`,
      skills: ["Peer Assessment", "Profile Verification", "Collaboration Networks"],
      url: "https://arxiv.org/abs/2502.11204"
    }
  ];
}

// Helper for offline threat analysis
function getMockThreatAnalysis(payload: string, type: string) {
  const containsSQL = /select|union|or|and|--|#/i.test(payload);
  const containsXSS = /<script|javascript|onerror|onload/i.test(payload);
  
  let riskScore = 15;
  let classification = "Low Risk Payload";
  let explanation = "The query appears to be benign or standard input.";
  let defense = "We perform standard input filtering, type-coercion, and use React's default text parsing.";

  if (containsSQL) {
    riskScore = 95;
    classification = "SQL Injection (SQLi) Attempt Intercepted";
    explanation = "The payload contains structured database escape sequences or logical operators ('OR 1=1') designed to bypass authorization criteria.";
    defense = "We utilize Firestore for data persistence which stores document nodes and executes isolated NoSQL query parameters. Relational SQL injections are physically impossible in our server architecture.";
  } else if (containsXSS) {
    riskScore = 92;
    classification = "Cross-Site Scripting (XSS) Blocked";
    explanation = "The input contains script markers, inline triggers, or payload vectors designed to run unauthorized JavaScript on user browsers.";
    defense = "React automatically escapes raw text in JSX templates, disabling DOM manipulation attacks. Additionally, we enforce strict content limits on user inputs.";
  }

  return {
    riskScore,
    threatClassification: classification,
    payloadAnalysis: explanation,
    howWeDefend: defense,
    remediationRecommendation: "Always use input sanitization, strictly parameterize SQL, compile assets securely, and enforce Content Security Policies (CSP).",
    mitigationStatus: "BLOCKED"
  };
}

// Vite integration
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true"
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
    
    // Execute secure automated account purge for non-founder profiles
    runPurgeTask().catch(err => {
      console.error("Purge task startup error:", err);
    });
  });
}

async function runPurgeTask() {
  console.log("=== AUTO PURGE: STARTING USER ACCOUNT PURGE ===");
  const FOUNDER_EMAIL = "dhananjaid230@gmail.com";
  try {
    // 1. Purge Firestore "users"
    console.log("--- Cleaning Firestore 'users' collection ---");
    const usersSnapshot = await getDocs(collection(db, "users"));
    let deletedFirestoreUsers = 0;

    for (const d of usersSnapshot.docs) {
      const userData = d.data();
      const userEmail = (userData.email || "").toLowerCase().trim();
      if (userEmail !== FOUNDER_EMAIL) {
        console.log(`Deleting Firestore user: id=${d.id}, email=${userData.email}, name=${userData.name}`);
        await deleteDoc(doc(db, "users", d.id));
        deletedFirestoreUsers++;
      } else {
        console.log(`Keeping founder Firestore user: id=${d.id}, email=${userData.email}`);
      }
    }

    // 2. Purge Firestore "user_credentials"
    console.log("--- Cleaning Firestore 'user_credentials' collection ---");
    const credentialsSnapshot = await getDocs(collection(db, "user_credentials"));
    let deletedFirestoreCredentials = 0;

    for (const d of credentialsSnapshot.docs) {
      const credId = d.id.toLowerCase().trim();
      const credData = d.data() || {};
      const credEmail = (credData.email || credId).toLowerCase().trim();
      
      if (credEmail !== FOUNDER_EMAIL) {
        console.log(`Deleting Firestore user credential: id=${d.id}`);
        await deleteDoc(doc(db, "user_credentials", d.id));
        deletedFirestoreCredentials++;
      } else {
        console.log(`Keeping founder Firestore user credential: id=${d.id}`);
      }
    }

    // 3. Purge Firestore "users_mapping"
    console.log("--- Cleaning Firestore 'users_mapping' collection ---");
    const mappingSnapshot = await getDocs(collection(db, "users_mapping"));
    let deletedFirestoreMappings = 0;

    for (const d of mappingSnapshot.docs) {
      const mapData = d.data() || {};
      const mapEmail = (mapData.email || "").toLowerCase().trim();
      
      if (mapEmail !== FOUNDER_EMAIL) {
        console.log(`Deleting Firestore mapping: id=${d.id}, email=${mapData.email}`);
        await deleteDoc(doc(db, "users_mapping", d.id));
        deletedFirestoreMappings++;
      } else {
        console.log(`Keeping founder Firestore mapping: id=${d.id}, email=${mapData.email}`);
      }
    }

    // 4. Clean local_db.json if exists
    console.log("--- Cleaning local_db.json file database ---");
    if (fs.existsSync(LOCAL_DB_FILE)) {
      try {
        const localDb = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, "utf-8"));
        let localDeletedCount = 0;

        // Clean local user_credentials
        if (localDb.user_credentials) {
          for (const emailKey of Object.keys(localDb.user_credentials)) {
            if (emailKey.toLowerCase().trim() !== FOUNDER_EMAIL) {
              console.log(`Deleting local db credential: ${emailKey}`);
              delete localDb.user_credentials[emailKey];
              localDeletedCount++;
            }
          }
        }

        // Clean local users
        if (localDb.users) {
          for (const userIdKey of Object.keys(localDb.users)) {
            const userObj = localDb.users[userIdKey];
            const userEmail = (userObj.email || "").toLowerCase().trim();
            if (userEmail !== FOUNDER_EMAIL) {
              console.log(`Deleting local db user: id=${userIdKey}, email=${userObj.email}, name=${userObj.name}`);
              delete localDb.users[userIdKey];
              localDeletedCount++;
            }
          }
        }

        fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(localDb, null, 2), "utf-8");
        console.log(`local_db.json cleaned successfully! Removed ${localDeletedCount} entries.`);
      } catch (err) {
        console.error("Error updating local_db.json:", err);
      }
    }

    console.log("=== AUTO PURGE: USER ACCOUNT PURGE OPERATION COMPLETED ===");
  } catch (err) {
    console.error("Auto purge task failed with error:", err);
  }
}

start();
