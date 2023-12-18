import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const credential = cert({
  projectId: process.env.FIREBASE_PROJECT_ID,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  // replace `\` and `n` character pairs w/ single `\n` character
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
});

initializeApp({
  credential: credential,
});

const firestore = getFirestore();
firestore.settings({ ignoreUndefinedProperties: true });
export const db = firestore;
