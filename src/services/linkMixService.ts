import { FieldValue, Timestamp } from "firebase-admin/firestore";

import _ from "lodash";
import { addNestedCollectionItem, saveItem } from "../database/database";
import { db } from "../database/firebase";
import { linkMixEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { ItemType } from "../types/commonTypes";
import {
  LinkMix,
  LinkMixLink,
  LinkMixPayload,
  UpdateLinkMixPayload,
} from "../types/linkMixTypes";
import { Link } from "../types/linkTypes";
import {
  INTERNAL_SERVER_ERROR,
  LINKMIX_LINK,
  LINKMIX_LINK_SAVED_EVENT,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  getTagColors,
} from "../utils/constants";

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

export const getAllLinkMixOptions = async (userId: string, query?: string) => {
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

    const snapshot = await docRef.collection(LINK_COLLECTION).get();
    const links = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as LinkMixLink[];

    finalLinks = _.orderBy([...finalLinks, ...links], "createdOn", "desc");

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

    if (payload.linkIds) {
      moveExistingLinksToLinkmix(docRef, payload.linkIds);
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
      const savedDocRef = await addNestedCollectionItem(
        docRef,
        LINK_COLLECTION,
        createLink(payload)
      );
      incrementCount++;
      const linkmixLink = {
        id: savedDocRef.id,
        ...(await savedDocRef.get()).data(),
      };
      linkMixEmitter.emit(LINKMIX_LINK_SAVED_EVENT, linkMixId, linkmixLink);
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
    updatedOn: Timestamp.now().toMillis(),
    itemType: LINKMIX_LINK,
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
      ...(linkMix.linkIds ? linkMix.linkIds : []),
      ...(imageUrls ? imageUrls : []),
    ]);
  });
}

export const deleteLinkMixLink = async (
  mixId: string,
  linkId: string,
  itemType: ItemType
) => {
  const result = <QueryResult>{};

  try {
    const docRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
    if (itemType === "LINK") {
      await docRef.update({ linkids: FieldValue.arrayRemove(linkId) });
    } else if (itemType === LINKMIX_LINK) {
      await docRef.collection(LINK_COLLECTION).doc(linkId).delete();
    } else throw new Error("Item type is not supported");
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

async function moveExistingLinksToLinkmix(
  docRef: FirebaseFirestore.DocumentReference<FirebaseFirestore.DocumentData>,
  linkIds: string[]
) {
  try {
    await db.runTransaction(async (t) => {
      const linksRef = db.collection(LINK_COLLECTION);

      const existingLinks = (
        await Promise.all(linkIds.map((id) => linksRef.doc(id).get()))
      ).map((doc) => doc.data()) as Link[];

      const newLinks = existingLinks.map((link) => {
        delete link.topic;
        delete link.tags;
        link.itemType = LINKMIX_LINK;

        return link;
      });

      await Promise.all(
        newLinks.map((link) => docRef.collection(LINK_COLLECTION).add(link))
      );

      await Promise.all(linkIds.map((id) => linksRef.doc(id).delete()));

      //todo: add info log
    });
  } catch (error) {
    console.log("Failed adding existing links to the link mix");
  }
}

export const delelteLinkmixLinks = async (
  linkMixId: string,
  linkIds: string[]
) => {
  const result = <QueryResult>{};
  try {
    const batch = db.batch();
    const nestedLinksRef = db
      .collection(LINK_MIX_COLLECTION)
      .doc(linkMixId)
      .collection(LINK_COLLECTION);

    linkIds.forEach((id) => batch.delete(nestedLinksRef.doc(id)));

    await batch.commit();
    result.successCode = 200;
  } catch (error) {
    console.log("Failed while deleting links from the link mix");
  }
  return result;
};
