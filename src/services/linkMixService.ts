import { Timestamp } from "firebase-admin/firestore";
import { LinkMix, LinkMixPayload, QueryResult } from "../../types";
import { db } from "../database/firebase";
import {
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  getTagColors,
} from "../utils/constants";

export const getLinkMixes = async (userId: string) => {
  const result = <QueryResult>{};
  let finalRecent;
  let finalRest;
  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION);
    let recent = await linkMixRef.where("userId", "==", userId).limit(5).get();
    finalRecent = await linkMixesWithLinksData(recent);

    const rest = await linkMixRef.where("userId", "==", userId).offset(5).get();
    finalRest = await linkMixesWithLinksData(rest);
    result.data = {
      recent: finalRecent ?? [],
      rest: finalRest ?? [],
    };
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

export const saveLinkMix = async (payload: LinkMixPayload) => {
  const result = <QueryResult>{};
  try {
    const linkMix: LinkMix = {
      ...payload,
      createdOn: Timestamp.now().toMillis(),
      views: 0,
      hearts: 0,
      bgColor: getTagColors().bg,
      fgColor: getTagColors().fg,
    };
    await db.collection(LINK_MIX_COLLECTION).add(linkMix);
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};
async function linkMixesWithLinksData(
  recent: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>
) {
  const recentLinkIdsList = recent.docs?.map(
    (doc) => (doc.data() as LinkMix).linkIds
  );
  if (recentLinkIdsList) {
    const linkSnapshotList = recentLinkIdsList.map((ids) =>
      ids.map((id) => db.collection(LINK_COLLECTION).doc(id).get())
    );
    const finalPromises = linkSnapshotList.map((list) => Promise.all(list));
    const linkBatches = await Promise.all(finalPromises);
    return recent.docs.map((doc, i) => ({
      id: doc.id,
      ...doc.data(),
      links: linkBatches[i].map((snapshot) => ({
        id: snapshot.id,
        ...snapshot.data(),
      })),
    }));
  }
}
