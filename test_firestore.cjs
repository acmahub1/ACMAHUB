const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, deleteApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const configPath = path.join(process.cwd(), "firebase-applet-config.json");
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));

async function testConfig(name, projectId, databaseId) {
  console.log(`\nTesting Config: ${name} (Project: ${projectId}, DB: ${databaseId})`);
  const appName = `test-${name}`;
  let app;
  try {
    app = initializeApp({ projectId }, appName);
    const db = getFirestore(app, databaseId);
    
    // Attempt a simple write/read to a test collection
    const testDocRef = db.collection("system_config").doc("founder_credentials");
    const snap = await testDocRef.get();
    console.log(`  Success! Read document exists: ${snap.exists}`);
    if (snap.exists) {
      console.log(`  Data keys:`, Object.keys(snap.data() || {}));
    }
    
    // Test write
    const testWriteRef = db.collection("test_connection").doc("ping");
    await testWriteRef.set({ timestamp: new Date().toISOString(), ping: true });
    console.log(`  Success! Write completed.`);
  } catch (err) {
    console.error(`  Failed with error:`, err.message || err);
  } finally {
    if (app) {
      await deleteApp(app).catch(() => {});
    }
  }
}

async function main() {
  console.log("Ambient Environment variables:");
  console.log("GOOGLE_CLOUD_PROJECT:", process.env.GOOGLE_CLOUD_PROJECT);
  console.log("GCP_PROJECT:", process.env.GCP_PROJECT);
  
  const ambientProject = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT;

  // Test 1: Original Config
  await testConfig("Original (config.projectId, config.firestoreDatabaseId)", 
    firebaseConfig.projectId, 
    firebaseConfig.firestoreDatabaseId
  );

  // Test 1b: Main Project, default DB
  await testConfig("Main Project, default DB",
    firebaseConfig.projectId,
    "(default)"
  );

  // Test 2: Project ID from databaseId, DB as (default)
  await testConfig("DB ID as Project ID, default DB", 
    firebaseConfig.firestoreDatabaseId, 
    "(default)"
  );

  // Test 3: Project ID from databaseId, DB as databaseId
  await testConfig("DB ID as both Project ID and DB ID", 
    firebaseConfig.firestoreDatabaseId, 
    firebaseConfig.firestoreDatabaseId
  );

  // Test 4: Ambient Project, default DB
  if (ambientProject) {
    await testConfig("Ambient Project, default DB", 
      ambientProject, 
      "(default)"
    );
    await testConfig("Ambient Project, DB ID as DB", 
      ambientProject, 
      firebaseConfig.firestoreDatabaseId
    );
  }
}

main();
