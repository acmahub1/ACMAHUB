const fs = require('fs');
const path = require('path');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const configPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));

const adminApp = getApps().length === 0
  ? initializeApp({ projectId: firebaseConfig.projectId })
  : getApps()[0];

const adminAuth = getAuth(adminApp);

async function main() {
  console.log("Testing createCustomToken...");
  try {
    const token = await adminAuth.createCustomToken("test-user-id");
    console.log("Success! Custom token generated:", token);
  } catch (err) {
    console.error("Error generating custom token:", err);
  }
}

main();
