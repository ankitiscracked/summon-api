import { LinkMix, QueryResult } from "../../types";
import { db } from "../database/firebase";
import { LINK_MIX_COLLECTION } from "../utils/constants";

export const getLinkMixes = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const getLinkMix = async (mixId: string) => {
  const result = <QueryResult>{};
  try {
    const doc = await db.collection(LINK_MIX_COLLECTION).doc(mixId).get();
    result.data = doc.data();
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const saveLinkMix = async (payload: LinkMix) => {
  const result = <QueryResult>{};
  try {
    const doc = await db.collection(LINK_MIX_COLLECTION).add(payload);
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};
