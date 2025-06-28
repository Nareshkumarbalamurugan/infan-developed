import dotenv from 'dotenv';
dotenv.config();

// Firebase only
import admin from 'firebase-admin';
let db = null;

export function connectFirebase() {
  if (admin.apps.length === 0) {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  }
  db = admin.firestore();
  console.log('Connected to Firebase Firestore');
}

export { db, admin };
