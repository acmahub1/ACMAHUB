import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeFirestore, getFirestore, doc, setDoc } from "firebase/firestore";
import {
  getAuth,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  onAuthStateChanged
} from "firebase/auth";
import { getStorage } from "firebase/storage";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase App (ensure exactly ONE initialization on client-side)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with long-polling resilience
let db: any;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true
  }, firebaseConfig.firestoreDatabaseId);
} catch (err) {
  db = getFirestore(app);
}

// Initialize Auth
const auth = getAuth(app);

// Initialize Storage
const storage = getStorage(app);

// Helper to wait until authentication state is fully resolved
async function waitForAuth() {
  return new Promise((resolve) => {
    if (auth.currentUser) {
      resolve(auth.currentUser);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        unsubscribe();
        resolve(user);
      }
    });
  });
}

// Helper to save mapping between Firebase UID and our secure Custom Backend user ID
async function saveUserMapping(
  firebaseUid: string,
  customUserId: string,
  email: string
) {
  try {
    await waitForAuth();

    await setDoc(doc(db, "users_mapping", firebaseUid), {
      userId: customUserId,
      email,
      createdAt: new Date().toISOString()
    });

    console.log("User mapping successfully saved to users_mapping.");
  } catch (err) {
    console.error("Critical error saving users_mapping:", err);
    throw err;
  }
}

// Secure client-side authentication synchronization with automatic fallback to Email/Password or Anonymous Auth when signing is restricted.
async function ensureFirebaseAuthActive(email: string, pass: string, customUserId?: string, firebaseToken?: string) {
  let cred: any = null;

  if (firebaseToken) {
    try {
      console.log("Synchronizing client session with Firebase Auth using secure Custom Token...");
      cred = await signInWithCustomToken(auth, firebaseToken);
    } catch (err: any) {
      console.warn("Custom Token authentication failed, attempting Email/Password fallback...", err.message || err);
    }
  }

  if (!cred && email && pass) {
    console.log(`Attempting fallback direct Firebase authentication for user: ${email}`);
    try {
      cred = await signInWithEmailAndPassword(auth, email, pass);
    } catch (signInErr: any) {
      if (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential" || signInErr.code === "auth/wrong-password") {
        console.log("Direct authentication user record not found or password changed. Attempting to create user record on-demand...");
        try {
          cred = await createUserWithEmailAndPassword(auth, email, pass);
        } catch (createErr: any) {
          console.warn("Failed to create user with email/password in Firebase Auth, falling back to anonymous auth...", createErr);
        }
      } else {
        console.warn("Failed to sign in with email/password in Firebase Auth, falling back to anonymous auth...", signInErr);
      }
    }
  }

  // Gracefully fall back to Anonymous Authentication if Custom Token and Email/Password sign-ins fail/are disabled
  if (!cred) {
    console.log("Handshaking with Firebase Auth anonymously due to project sign-in configuration...");
    try {
      cred = await signInAnonymously(auth);
    } catch (anonErr: any) {
      console.error("Critical failure: Firebase Anonymous Auth is also disabled or failed:", anonErr);
      throw anonErr;
    }
  }

  if (!cred) {
    throw new Error("Authentication handshake cannot proceed: No valid custom token, email/password, or anonymous credential available.");
  }
  
  if (customUserId && cred.user) {
    try {
      await saveUserMapping(cred.user.uid, customUserId, email);
    } catch (mapErr) {
      console.warn("Could not save user mapping in Firestore, continuing session anyway:", mapErr);
    }
  }
  
  console.log("Firebase Auth client handshake completed successfully.");
}

// Map and translate Firebase Auth error codes into professional, user-friendly messages
function getFriendlyAuthErrorMessage(err: any): string {
  if (!err) return "An unexpected error occurred.";
  const code = err.code || String(err);
  
  switch (code) {
    case "auth/user-not-found":
      return "No registered scholar profile found matching these credentials. Please register first.";
    case "auth/wrong-password":
      return "The password you entered is incorrect. Please verify and try again.";
    case "auth/email-already-in-use":
      return "This email address is already associated with another ACMA Hub account.";
    case "auth/invalid-email":
      return "The email format is invalid. Please specify a correct institutional email.";
    case "auth/weak-password":
      return "The specified password is too weak. It should be at least 6 characters long.";
    case "auth/network-request-failed":
      return "Network transmission failed. Please check your internet connectivity and try again.";
    case "auth/too-many-requests":
      return "Security trigger active: Too many failed requests. Please try again after some time.";
    case "auth/popup-closed-by-user":
      return "The Google authentication dialog was closed before completion. Please try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists under this email address with a different sign-in provider.";
    case "auth/credential-already-in-use":
      return "These credentials are already linked to another registered ACMA Hub profile.";
    case "auth/requires-recent-login":
      return "For security reasons, this critical action requires you to log in again recently.";
    case "auth/operation-not-allowed":
      return `This sign-in method is currently not enabled on this ACMA Hub deployment. Please enable 'Google' and 'Email/Password' in your Firebase Authentication console: https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
    case "auth/invalid-verification-code":
      return "The verification code entered is incorrect. Please retype and try again.";
    case "auth/invalid-verification-id":
      return "Invalid SMS verification session. Please request a fresh OTP code.";
    case "auth/code-expired":
      return "Your verification OTP code has expired. Please generate a fresh code.";
    case "auth/session-expired":
      return "Your active security session has expired. Please sign in again.";
    case "auth/invalid-phone-number":
      return "The phone number specified is invalid. Please double check the format.";
    default:
      return err.message || "An unexpected security or database handshake issue occurred.";
  }
}

export { 
  db, 
  app, 
  auth, 
  storage, 
  ensureFirebaseAuthActive, 
  saveUserMapping,
  getFriendlyAuthErrorMessage
};
