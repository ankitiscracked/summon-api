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
  SaveLinkMixPayload,
  MigrateLinksPayload,
  UpdateLinkMixPayload,
} from "../types/linkMixTypes";
import { Link } from "../types/linkTypes";
import {
  SummonError,
  addStandloneLinksToCollection,
  logAndRethrowError,
  validateIfDocExists,
} from "../utils/appUtils";
import {
  CREATED_ON,
  INTERNAL_SERVER_ERROR,
  LINKMIX_LINK,
  LINKMIX_LINK_SAVED_EVENT,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  PUBLISHED_LINKMIXS_COLLECTION,
  getTagColors,
} from "../utils/constants";
import { v4 as uuidv4 } from "uuid";

export const getLinkMixes = async (
  userId: string,
  limit?: number,
  offset: number = 0
) => {
  const result = <QueryResult>{};
  try {
    const query = db
      .collection(LINK_MIX_COLLECTION)
      .where("userId", "==", userId)
      .offset(offset)
      .orderBy("createdOn", "desc");

    if (limit) query.limit(limit);
    const snapshot = await query.get();

    result.data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: "LINKMIX",
    }));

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
      .where("userId", "==", userId)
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

    const snapshot = await docRef.collection(LINK_COLLECTION).get();
    const links = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as LinkMixLink[];

    const sorted = _.orderBy([links], "createdOn", "desc");

    result.data = { id: docRef.id, ...linkMix, links: sorted };
    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const getPagedMixLinks = async (
  mixId: string,
  pageNumber = 0,
  userId?: string
) => {
  const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
  const mix = await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);

  try {
    const limit = 5;
    const offset = (pageNumber - 1) * limit;
    const totalLinks = (
      await mixRef.collection(LINK_COLLECTION).count().get()
    ).data().count;

    const snapshot = await mixRef
      .collection(LINK_COLLECTION)
      .limit(limit)
      .offset(offset)
      .orderBy(CREATED_ON)
      .get();

    const links = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as LinkMixLink[];

    const sorted = _.orderBy(links, "createdOn", "desc");

    let nextPage: any;
    if (snapshot.size < limit) nextPage = null;
    else if (offset + snapshot.size === totalLinks) nextPage = null;
    else nextPage = pageNumber + 1;

    return { ...mix, id: mixRef.id, links: sorted, nextPage: nextPage };
  } catch (error) {
    console.log(error);
    throw new SummonError(
      `Failed while link mix items. Page number:${pageNumber} `,
      500
    );
  }
};

export const getPublishedPageMixLinks = async (
  uuid: string,
  pageNumber = 0
) => {
  const publishedStream = await validateIfDocExists(
    PUBLISHED_LINKMIXS_COLLECTION,
    uuid
  );

  const mixId = publishedStream.linkmixId;
  return await getPagedMixLinks(mixId, pageNumber);
};

export const getLinkmixInfo = async (mixIs: string) => {
  const result = <QueryResult>{};
  try {
    const doc = await db.collection(LINK_MIX_COLLECTION).doc(mixIs).get();
    result.data = { id: doc.id, ...doc.data() };
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while fetching link mix", mixIs);
    result.errorCode = 500;
  }

  return result;
};

export const saveLinkMix = async (payload: SaveLinkMixPayload) => {
  const result = <QueryResult>{};
  try {
    const linkMixRef = await createLinkMix(payload);

    let backgroundUpdate = <
      Pick<LinkMix, "updatedOn"> | { totalLinks: FieldValue }
    >{};

    if (payload.link || payload.linkIds) {
      backgroundUpdate = await addLinksToLinkMix(
        payload,
        linkMixRef,
        backgroundUpdate
      );
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      updatedOn: Timestamp.now().toMillis(),
    };

    await linkMixRef.update(backgroundUpdate);

    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Failed to save link mix", payload);
    result.errorCode = 500;
  }
  return result;
};

export const updateLinkMix = async (
  linkMixId: string,
  payload: UpdateLinkMixPayload
) => {
  const result = <QueryResult>{};
  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION).doc(linkMixId);

    let backgroundUpdate = <
      | Pick<LinkMix, "title" | "description" | "updatedOn">
      | { totalLinks: FieldValue }
    >{};

    if (payload.link || payload.linkIds) {
      backgroundUpdate = await addLinksToLinkMix(
        payload,
        linkMixRef,
        backgroundUpdate
      );
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      title: payload.title!,
      description: payload.description,
      updatedOn: Timestamp.now().toMillis(),
    };

    await linkMixRef.update(backgroundUpdate);

    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

async function addLinksToLinkMix(
  payload: SaveLinkMixPayload | UpdateLinkMixPayload,
  linkMixRef: FirebaseFirestore.DocumentReference<FirebaseFirestore.DocumentData>,
  backgroundUpdate: any
) {
  if (payload.link) {
    const savedDocRef = await addNestedCollectionItem(
      linkMixRef,
      LINK_COLLECTION,
      getLinkMixLinkFromPayload(payload)
    );

    linkMixEmitter.emit(
      LINKMIX_LINK_SAVED_EVENT,
      linkMixRef.id,
      savedDocRef.id
    );

    backgroundUpdate = { totalLinks: FieldValue.increment(1) };
  } else if (payload.linkIds) {
    const savedLinkRefs = await addStandloneLinksToCollection(
      payload.linkIds,
      LINK_MIX_COLLECTION,
      linkMixRef
    );

    // populate the metadata for all the saved link mix links
    savedLinkRefs.forEach((ref) =>
      linkMixEmitter.emit(LINKMIX_LINK_SAVED_EVENT, linkMixRef.id, ref.id)
    );

    backgroundUpdate = {
      totalLinks: FieldValue.increment(payload.linkIds.length),
    };
  }
  return backgroundUpdate;
}

async function getLinksFromIds(linkIds: string[]) {
  const promises = linkIds.map((linkId) =>
    db.collection(LINK_COLLECTION).doc(linkId).get()
  );

  const snapshots = await Promise.all(promises);
  return snapshots.map((doc) => ({ id: doc.id, ...doc.data() })) as Link[];
}

async function createLinkMix(
  payload: SaveLinkMixPayload | MigrateLinksPayload
) {
  const { fg, bg } = getTagColors();
  const linkMix: LinkMix = {
    title: payload.title!,
    description: payload.description,
    published: false,
    createdOn: Timestamp.now().toMillis(),
    views: 0,
    hearts: 0,
    bgColor: bg,
    fgColor: fg,
    itemType: "LINKMIX",
    userId: payload.userId,
  };
  return await saveItem(LINK_MIX_COLLECTION, linkMix);
}

const getLinkMixLinkFromPayload = (
  payload: SaveLinkMixPayload | UpdateLinkMixPayload
) => {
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

    result.data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: "LINKMIX",
    }));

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

export const getCoverImageUrl = async (linkMixId: string) => {
  const result = <QueryResult>{};

  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION).doc(linkMixId);
    const links = (await linkMixRef.collection(LINK_COLLECTION).get()).docs.map(
      (doc) => doc.data() as LinkMixLink
    );

    const linksWithImage = links.filter(
      (link) => !_.isEmpty(link.metadata?.image)
    );
    const linkForCoverImage = _.sample(linksWithImage);

    result.data = { coverImageUrl: linkForCoverImage?.metadata!.image };
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }

  return result;
};

export const saveLinkMixFromExistingLinks = async (
  payload: MigrateLinksPayload
) => {
  const result = <QueryResult>{};
  try {
    const savedLinkMixRef = await createLinkMix(payload);
    await migrateExistingLinks(payload, savedLinkMixRef.id);
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

export const updateLinkMixFromExistingLinks = async (
  destinationLinkMixId: string,
  payload: MigrateLinksPayload
) => {
  const result = <QueryResult>{};
  try {
    await migrateExistingLinks(payload, destinationLinkMixId);
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

async function migrateExistingLinks(
  payload: MigrateLinksPayload,
  destinationLinkMixId: string
) {
  await db.runTransaction(async (t) => {
    const sourceLinkMixRef = db
      .collection(LINK_MIX_COLLECTION)
      .doc(payload.sourceLinkMixId);

    const existingLinks = (
      await Promise.all(
        payload.linkIds.map((id) =>
          sourceLinkMixRef.collection(LINK_COLLECTION).doc(id).get()
        )
      )
    ).map((doc) => doc.data()) as LinkMix[];

    existingLinks.map((doc) =>
      db
        .collection(LINK_MIX_COLLECTION)
        .doc(destinationLinkMixId)
        .collection(LINK_COLLECTION)
        .add(doc)
    );

    await Promise.all(
      payload.linkIds.map((id) =>
        sourceLinkMixRef.collection(LINK_COLLECTION).doc(id).delete()
      )
    );
  });
}

export const deleteLinkMix = async (linkMixId: string) => {
  const result = <QueryResult>{};
  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION).doc(linkMixId);
    const linksRef = linkMixRef.collection(LINK_COLLECTION);

    await delelteLinkmixLinks(
      linkMixId,
      (await linksRef.listDocuments()).map((doc) => doc.id)
    );

    await linkMixRef.delete();
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

export async function publishLinkmix(mixId: string, userId: string) {
  const result = <QueryResult>{};

  try {
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
    const mixDoc = await mixRef.get();

    if (!mixDoc.exists) {
      result.errorCode = 404;
      return result;
    }

    const mix = mixDoc.data() as LinkMix;
    if (mix.userId !== userId) {
      result.errorCode = 403;
      return result;
    }

    const uuid = uuidv4();
    const doc = db.collection(PUBLISHED_LINKMIXS_COLLECTION).doc(uuid);

    await doc.set({
      linkmixId: mixId,
      publishedOn: Timestamp.now().toMillis(),
      userId: userId,
    });

    await mixRef.update({
      published: true,
      publishedOn: Timestamp.now().toMillis(),
      publishedUuid: uuid,
    });

    result.data = { publishedUuid: uuid };
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }
  return result;
}

export async function unpublishLinkmix(mixId: string, userId: string) {
  const result = <QueryResult>{};

  try {
    const mix = (await getLinkmixInfo(mixId)).data as LinkMix;

    if (mix.userId !== userId) {
      result.errorCode = 403;
      return result;
    }

    await db
      .collection(PUBLISHED_LINKMIXS_COLLECTION)
      .doc(mix.publishedUuid!)
      .delete();
    await db.collection(LINK_MIX_COLLECTION).doc(mixId).update({
      published: false,
      publishedOn: FieldValue.delete(),
      publishedUuid: FieldValue.delete(),
    });
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }
  return result;
}

export const updateNote = async (
  mixId: string,
  linkId: string,
  payload: any
) => {
  try {
    const note = payload.note;
    await db
      .collection(LINK_MIX_COLLECTION)
      .doc(mixId)
      .collection(LINK_COLLECTION)
      .doc(linkId)
      .update({ note: note });
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed while updating note for link {} in link mix {}",
      [linkId, mixId]
    );
  }
};
