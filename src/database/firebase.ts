import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import path from "path";

const serviceAccountConfigFile = path.join(
  __dirname,
  "/config/fiveyears-39601-firebase-adminsdk-21ljx-dd07991017.json"
);

initializeApp({
  credential: cert(serviceAccountConfigFile),
});

export const db = getFirestore();
