import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { addNestedCollectionItem, saveItem } from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import {
  LinkMix,
  LinkMixLink,
  LinkMixPayload,
  UpdateLinkMixPayload,
} from "../types/linkMixTypes";
import {
  INTERNAL_SERVER_ERROR,
  LINK,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  getTagColors,
} from "../utils/constants";
import { Link } from "../types/linkTypes";

export const getLinkMixes = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where("userId", "==", userId)
      .orderBy("createdOn", "desc")
      .get();

    const coverImageUrls = getCoverImageUrls(snapshot);

    result.data = createLinkMixResponse(snapshot, coverImageUrls);
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting all streams for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getAllLinkMixeOptions = async (userId: string, query?: string) => {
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

export const getLinkMix = async (linkMixId: string) => {
  const result = <QueryResult>{};
  try {
    const docRef = db.collection(LINK_MIX_COLLECTION).doc(linkMixId);
    const linkMix = (await docRef.get()).data() as LinkMix;

    let finalLinks: Array<Link | LinkMixLink> = [];

    if (linkMix.linkIds) {
      const links = await getLinksFromIds(linkMix.linkIds);
      finalLinks = [...finalLinks, ...links];
    }

    if (linkMix.links) finalLinks = [...finalLinks, ...linkMix.links];

    result.data = { id: docRef.id, ...linkMix, links: finalLinks };
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const saveLinkMix = async (payload: LinkMixPayload) => {
  const result = <QueryResult>{};
  try {
    const linkMix = createLinkMix(payload);
    const docRef = await saveItem(LINK_MIX_COLLECTION, linkMix);
    if (payload.link) {
      await addNestedCollectionItem(
        docRef,
        LINK_COLLECTION,
        createLink(payload)
      );
      await docRef.update({ totalLinks: FieldValue.increment(1) });
    }
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Failed to save link mix", payload);
    result.errorCode = 500;
    console.log(error);
  }
  return result;
};

export const updateLinkMix = async (
  linkMixId: string,
  payload: UpdateLinkMixPayload
) => {
  const result = <QueryResult>{};
  try {
    let incrementCount = 0;
    const docRef = db.collection(LINK_MIX_COLLECTION).doc(linkMixId);
    if (payload.link) {
      await addNestedCollectionItem(
        docRef,
        LINK_COLLECTION,
        createLink(payload)
      );
      incrementCount++;
    }
    delete payload.link;

    const updateParams = payload.linkIds
      ? {
          ...payload,
          linkIds: FieldValue.arrayUnion(payload.linkIds),
          updatedOn: Timestamp.now().toMillis(),
        }
      : { ...payload, updatedOn: Timestamp.now().toMillis() };

    await docRef.update({
      ...updateParams,
      totalLinks: payload.linkIds
        ? FieldValue.increment(incrementCount + payload.linkIds.length)
        : FieldValue.increment(incrementCount),
    });
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

function createLinkMixResponse(
  snapshot: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>,
  coverImageUrls: string[]
): any {
  return snapshot.docs.map((doc, index) => ({
    id: doc.id,
    ...doc.data(),
    itemType: "LINKMIX",
    coverImage: coverImageUrls[index],
  }));
}

async function getLinksFromIds(linkIds: string[]) {
  const promises = linkIds.map((linkId) =>
    db.collection(LINK_COLLECTION).doc(linkId).get()
  );

  const snapshots = await Promise.all(promises);
  return snapshots.map((doc) => ({ id: doc.id, ...doc.data() })) as Link[];
}

function createLinkMix(payload: LinkMixPayload): LinkMix {
  const { fg, bg } = getTagColors();
  const linkMix: LinkMix = {
    title: payload.title,
    description: payload.description,
    released: false,
    createdOn: Timestamp.now().toMillis(),
    views: 0,
    hearts: 0,
    bgColor: bg,
    fgColor: fg,
    itemType: "LINKMIX",
    userId: payload.userId,
  };
  return linkMix;
}

const createLink = (payload: LinkMixPayload | UpdateLinkMixPayload) => {
  const link: LinkMixLink = {
    url: payload.link!.url,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    itemType: "LINKMIXLINK",
  };

  if (payload.link!.title) link.title = payload.link!.title;
  if (payload.link!.note) link.note = payload.link!.note;

  return link;
};

export const getTopLinkMixes = async (userId: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .orderBy("totalLinks", "desc")
      .limit(5)
      .get();

    const coverImageUrls = getCoverImageUrls(snapshot);

    result.data = createLinkMixResponse(snapshot, coverImageUrls);
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting top streams for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};

const getRandomLinkId = (linkIds: string[]) => {
  const randomIndex = Math.floor(Math.random() * linkIds.length);
  return linkIds[randomIndex];
};
function getCoverImageUrls(
  snapshot: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>
) {
  return snapshot.docs.map((doc) => {
    const linkMix = doc.data() as LinkMix;
    const imageUrls = linkMix.links?.map(
      (link) => link.metadata?.image
    ) as string[];

    return getRandomLinkId([
      ...linkMix.linkIds!,
      ...(imageUrls ? imageUrls : []),
    ]);
  });
}
