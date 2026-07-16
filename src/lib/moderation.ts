// Academic Safety & Content Moderation Shield for ACMA Hub
import { StudentProfile } from "../types";

const PROHIBITED_WORDS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "crap",
  "idiot",
  "nude",
  "porn",
  "scam",
  "exploit",
  "hack",
  "phish",
  "vulgar",
  "ass"
];

export function containsInappropriateLanguage(text: string): boolean {
  if (!text) return false;
  const normalizedText = text.toLowerCase().replace(/[^a-z0-9\s]/g, "");
  const words = normalizedText.split(/\s+/);
  return words.some(word => PROHIBITED_WORDS.includes(word));
}

export async function processViolation(
  user: StudentProfile | null,
  offendingText: string,
  contentType: string,
  onBanTrigger: () => void
) {
  if (!user) return;
  
  console.warn(`[SAFETY INFRINGEMENT] Inappropriate language flagged in "${contentType}": "${offendingText}"`);
  
  try {
    // Call server ban endpoint
    const response = await fetch("/api/moderation/ban-user", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId: user.id,
        email: user.email,
        offendingContent: offendingText,
        contentType: contentType
      })
    });

    if (response.ok) {
      // Broadcast ban event globally and sign out
      onBanTrigger();
    }
  } catch (err) {
    console.error("Error reporting safety infraction:", err);
    onBanTrigger();
  }
}
