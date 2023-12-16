import { Timestamp } from "firebase-admin/firestore";

import { db } from "../database/firebase";
import {
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  getTagColors,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import { QueryResult } from "../types/apiTypes";
import {
  LinkMix,
  LinkMixPayload,
  LinkMixUpdataPayload,
} from "../types/linkMixTypes";

export const getLinkMixes = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION);
    const linkMixes = await linkMixRef.where("userId", "==", userId).get();
    const linkMixesWithLinks = await linkMixesWithLinksData(linkMixes);

    result.data = linkMixesWithLinks ?? [];
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const getAllLinkMixes = async (userId: string, query?: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .get();
    result.data = snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as LinkMix))
      .map((linkMix) => ({
        id: linkMix.id,
        label: linkMix.title,
        value: linkMix.title,
      }));
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};

export const getLinkMixesBySections = async (userId: string) => {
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
    const linkIds = (doc.data() as LinkMix).linkIds;

    const linkPromises = linkIds.map((linkId) =>
      db.collection(LINK_COLLECTION).doc(linkId).get()
    );

    const linkSnapshots = await Promise.all(linkPromises);
    const links = linkSnapshots.map((doc) => ({ id: doc.id, ...doc.data() }));

    result.data = { id: doc.id, ...doc.data(), links: links };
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
      itemType: "LINKMIX",
    };
    await db.collection(LINK_MIX_COLLECTION).add(linkMix);
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const updateLinkMix = async (payload: LinkMixUpdataPayload) => {
  const result = <QueryResult>{};
  const updateParams = payload as Partial<LinkMixUpdataPayload>;
  try {
    await db
      .collection(LINK_MIX_COLLECTION)
      .doc(payload.linkMixId!)
      .update(updateParams);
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
