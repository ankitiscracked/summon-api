import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

let credential;
if (process.env.NODE_ENV === "development") {
  const serviceAccountConfigFile =
    "/home/ankit/ailinks_backend/config/fiveyears-39601-firebase-adminsdk-21ljx-dd07991017.json";
  credential = cert(serviceAccountConfigFile);
} else if (process.env.NODE_ENV === "production") {
  credential = cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    // replace `\` and `n` character pairs w/ single `\n` character
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  });
}

initializeApp({
  credential: credential,
});

export const db = getFirestore();
