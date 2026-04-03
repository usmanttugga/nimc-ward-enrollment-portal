import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  // When running on Render (or locally), use GOOGLE_APPLICATION_CREDENTIALS env var
  // pointing to a service account JSON file, OR use the FIREBASE_SERVICE_ACCOUNT
  // env var containing the JSON string directly.
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } else {
    // Falls back to Application Default Credentials (works inside Firebase/GCP)
    admin.initializeApp();
  }
}

export const db = admin.firestore();
export default admin;
