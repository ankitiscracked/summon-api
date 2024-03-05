import {
  DocumentReference,
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";

import _ from "lodash";
import { v4 as uuidv4 } from "uuid";
import { addNestedCollectionItem, saveItem } from "../database/database";
import { db } from "../database/firebase";
import { linkMixEmitter } from "../events/events";
import { QueryResult } from "../types/apiTypes";
import { NestedLink, NotePayload } from "../types/commonTypes";
import {
  LinkMix,
  LinkMixLink,
  MigrateLinksPayload,
  SaveLinkMixPayload,
  UpdateLinkMixPayload,
} from "../types/linkMixTypes";
import {
  addStandloneLinksToCollection,
  logAndRethrowError,
  removeNullProperties,
  validateIfDocExists,
} from "../utils/appUtils";
import {
  CREATED_ON,
  UPDATED_ON,
  LINKMIX,
  LINKMIX_LINK,
  LINKMIX_LINK_SAVED_EVENT,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  PUBLISHED_LINKMIXS_COLLECTION,
  TOTAL_LINKS,
  USER_ID,
  getTagColors,
} from "../utils/constants";
import { createdOnAndUpdatedOn } from "./telegramBot/botUtils";

export const getLinkMixes = async (
  userId: string,
  limit?: number,
  offset: number = 0
) => {
  try {
    const query = db
      .collection(LINK_MIX_COLLECTION)
      .where(USER_ID, "==", userId)
      .offset(offset)
      .orderBy(UPDATED_ON, "desc");

    if (limit) query.limit(limit);
    const snapshot = await query.get();

    const linkmixes = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: LINKMIX,
    }));
    return linkmixes.map(removeNullProperties);
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch link mixes");
  }
};

export const getLinkMixOptions = async (userId: string, query = "") => {
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .where(USER_ID, "==", userId)
      .get();
    return snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as LinkMix))
      .map((linkMix) => ({
        id: linkMix.id,
        label: linkMix.title,
        value: linkMix.title,
      }));
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch link mix options");
  }
};

export const getAllLinkMixOptionsAscByUpdated = async (userId: string) => {
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where(USER_ID, "==", userId)
      .orderBy(UPDATED_ON, "asc")
      .get();

    return snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as LinkMix))
      .map((linkMix) => ({
        id: linkMix.id,
        label: linkMix.title,
        value: linkMix.title,
      }));
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch link mix options");
  }
};

export const getLinkMix = async (mixId: string) => {
  try {
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
    const linkMix = (await mixRef.get()).data() as LinkMix;

    const links = (
      await mixRef.collection(LINK_COLLECTION).orderBy(CREATED_ON, "desc").get()
    ).docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as LinkMixLink[];

    console.log(links);

    return { id: mixRef.id, ...linkMix, links: links };
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch link mix {}", [mixId]);
  }
};

export const getPagedMixLinks = async (
  mixId: string,
  pageNumber = 0,
  options: { userId?: string; omittedProperties?: string[] }
) => {
  const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
  const mix = await validateIfDocExists(
    LINK_MIX_COLLECTION,
    mixId,
    options.userId
  );

  try {
    const limit = 50;
    const offset = (pageNumber - 1) * limit;
    const totalLinks = (
      await mixRef.collection(LINK_COLLECTION).count().get()
    ).data().count;

    const snapshot = await mixRef
      .collection(LINK_COLLECTION)
      .limit(limit)
      .offset(offset)
      .orderBy(CREATED_ON, "desc")
      .get();

    const links = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as LinkMixLink[];

    let nextPage: any;
    if (snapshot.size < limit) nextPage = null;
    else if (offset + snapshot.size === totalLinks) nextPage = null;
    else nextPage = pageNumber + 1;

    let result = { id: mixRef.id, ...mix, links: links, nextPage: nextPage };
    if (options.omittedProperties)
      result = _.omit(result, options.omittedProperties);

    return result;
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed while fetching link mix links for page number {}",
      [pageNumber]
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
  return await getPagedMixLinks(mixId, pageNumber, {
    omittedProperties: ["id", "userId"],
  });
};

export const getLinkmixInfo = async (mixIs: string) => {
  try {
    const doc = await db.collection(LINK_MIX_COLLECTION).doc(mixIs).get();
    return { id: doc.id, ...doc.data() };
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch link mix info");
  }
};

export const saveLinkMix = async (payload: SaveLinkMixPayload) => {
  try {
    const mixRef = await createLinkMix(payload);

    let backgroundUpdate = <Partial<LinkMix>>{};

    if (payload.link) {
      await addLinkToLinkMix(mixRef, payload.link);
      backgroundUpdate = {
        totalLinks: 1,
      };
    } else if (payload.linkIds) {
      await addStandaloneLinksToLinkmix(mixRef, payload.linkIds);
      backgroundUpdate = {
        totalLinks: payload.linkIds.length,
      };
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      updatedOn: Timestamp.now().toMillis(),
    };

    await mixRef.update(backgroundUpdate);
  } catch (error) {
    logAndRethrowError(error, "Failed to save link mix: {}", [payload.title]);
  }
};

export const updateLinkMix = async (
  mixId: string,
  payload: UpdateLinkMixPayload,
  userId: string
) => {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);
  try {
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);

    let backgroundUpdate = <Partial<LinkMix>>{};

    if (payload.link) {
      await addLinkToLinkMix(mixRef, payload.link);
      backgroundUpdate = {
        totalLinks: FieldValue.increment(1),
      };
    } else if (payload.linkIds) {
      await addStandaloneLinksToLinkmix(mixRef, payload.linkIds);
      backgroundUpdate = {
        totalLinks: FieldValue.increment(payload.linkIds.length),
      };
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      title: payload.title!,
      description: payload.description,
      updatedOn: Timestamp.now().toMillis(),
    };

    await mixRef.update(backgroundUpdate);
  } catch (error) {
    logAndRethrowError(error, "Failed to update link mix: {}", [mixId]);
  }
};

async function addLinkToLinkMix(mixRef: DocumentReference, link: NestedLink) {
  const savedDocRef = await addNestedCollectionItem(
    mixRef,
    LINK_COLLECTION,
    createNestedLinkPayload(link)
  );

  linkMixEmitter.emit(LINKMIX_LINK_SAVED_EVENT, mixRef.id, savedDocRef.id);
}

async function addStandaloneLinksToLinkmix(
  mixRef: DocumentReference,
  linkIds: string[]
) {
  const savedLinkRefs = await addStandloneLinksToCollection(linkIds, mixRef);

  // populate the metadata for all the saved link mix links
  savedLinkRefs.forEach((ref) =>
    linkMixEmitter.emit(LINKMIX_LINK_SAVED_EVENT, mixRef.id, ref.id)
  );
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
    bgColor: bg,
    fgColor: fg,
    itemType: LINKMIX,
    userId: payload.userId,
  };

  return await saveItem(LINK_MIX_COLLECTION, linkMix);
}

const createNestedLinkPayload = (link: NestedLink) => {
  const nestedLink: LinkMixLink = {
    url: link!.url,
    ...createdOnAndUpdatedOn(),
    itemType: LINKMIX_LINK,
  };

  if (link!.title) nestedLink.title = link!.title;
  if (link!.note) nestedLink.note = link!.note;

  return nestedLink;
};

export const getTopLinkMixes = async (userId: string) => {
  try {
    const snapshot = await db
      .collection(LINK_MIX_COLLECTION)
      .where(USER_ID, "==", userId)
      .orderBy(TOTAL_LINKS, "desc")
      .limit(5)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: LINKMIX,
    }));
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch top link mixes");
  }
};

export const deleteLinkMixLink = async (
  mixId: string,
  linkId: string,
  userId: string
) => {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);
  try {
    await db
      .collection(LINK_MIX_COLLECTION)
      .doc(mixId)
      .collection(LINK_COLLECTION)
      .doc(linkId)
      .delete();
  } catch (error) {
    logAndRethrowError(error, "Failed to delete link {} from link mix {}", [
      linkId,
      mixId,
    ]);
  }
};

export const delelteLinkmixLinks = async (
  mixId: string,
  linkIds: string[],
  userId: string
) => {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);
  try {
    const batch = db.batch();
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);

    linkIds.forEach((id) =>
      batch.delete(mixRef.collection(LINK_COLLECTION).doc(id))
    );

    await batch.commit();
    await mixRef.update({
      [TOTAL_LINKS]: FieldValue.increment(-linkIds.length),
      [UPDATED_ON]: Timestamp.now().toMillis(),
    });
  } catch (error) {
    logAndRethrowError(error, "Failed while deleting links from the link mix");
  }
};

export const getCoverImageUrl = async (mixId: string) => {
  try {
    const linkMixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
    const links = (await linkMixRef.collection(LINK_COLLECTION).get()).docs.map(
      (doc) => doc.data() as LinkMixLink
    );

    const linksWithImage = links.filter(
      (link) => !_.isEmpty(link.metadata?.image)
    );
    const linkForCoverImage = _.sample(linksWithImage);

    return { coverImageUrl: linkForCoverImage?.metadata!.image };
  } catch (error) {
    logAndRethrowError(error, "Failed to get image cover for link mix {}", [
      mixId,
    ]);
  }
};

export const saveLinkMixFromExistingLinks = async (
  payload: MigrateLinksPayload
) => {
  try {
    const savedLinkMixRef = await createLinkMix(payload);
    await migrateExistingLinks(payload, savedLinkMixRef.id);
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed to create link mix from existing links from link mix"
    );
  }
};

export const updateLinkMixFromExistingLinks = async (
  destinationLinkMixId: string,
  payload: MigrateLinksPayload
) => {
  try {
    await migrateExistingLinks(payload, destinationLinkMixId);
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed to update link mix with existing links from link mix"
    );
  }
};

//todo: use transaction for operations, update updatedOn and totalLinks for source and destination links
async function migrateExistingLinks(
  payload: MigrateLinksPayload,
  destinationMixId: string
) {
  await db.runTransaction(async (transaction) => {
    const sourceMixRef = db
      .collection(LINK_MIX_COLLECTION)
      .doc(payload.sourceLinkMixId);

    const destinationMixRef = db
      .collection(LINK_MIX_COLLECTION)
      .doc(destinationMixId);

    const sourceMixLinks = (
      await Promise.all(
        payload.linkIds.map((id) =>
          transaction.get(sourceMixRef.collection(LINK_COLLECTION).doc(id))
        )
      )
    ).map((doc) => doc.data()) as LinkMixLink[];

    sourceMixLinks.map((link) => {
      const docRef = destinationMixRef.collection(LINK_COLLECTION).doc();
      transaction.create(docRef, link);
    });
    transaction.update(destinationMixRef, {
      [TOTAL_LINKS]: FieldValue.increment(payload.linkIds.length),
      [UPDATED_ON]: Timestamp.now().toMillis(),
    });

    payload.linkIds.map((id) =>
      transaction.delete(sourceMixRef.collection(LINK_COLLECTION).doc(id))
    );
    transaction.update(sourceMixRef, {
      [TOTAL_LINKS]: FieldValue.increment(-payload.linkIds.length),
      [UPDATED_ON]: Timestamp.now().toMillis(),
    });
  });
}

export const deleteLinkMix = async (mixId: string, userId: string) => {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);
  try {
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);
    const linksRef = mixRef.collection(LINK_COLLECTION);

    await delelteLinkmixLinks(
      mixId,
      (await linksRef.listDocuments()).map((doc) => doc.id),
      userId
    );

    await mixRef.delete();
  } catch (error) {
    logAndRethrowError(error, "Failed to delete link mix {}", [mixId]);
  }
};

export async function publishLinkmix(mixId: string, userId: string) {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);

  try {
    const mixRef = db.collection(LINK_MIX_COLLECTION).doc(mixId);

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
  } catch (error) {
    logAndRethrowError(error, "Failed to publish link mix {}", [mixId]);
  }
}

export async function unpublishLinkmix(mixId: string, userId: string) {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);

  try {
    const mix = (await getLinkmixInfo(mixId)) as LinkMix;

    await db
      .collection(PUBLISHED_LINKMIXS_COLLECTION)
      .doc(mix.publishedUuid!)
      .delete();
    await db.collection(LINK_MIX_COLLECTION).doc(mixId).update({
      published: false,
      publishedOn: FieldValue.delete(),
      publishedUuid: FieldValue.delete(),
    });
  } catch (error) {
    logAndRethrowError(error, "Failed to unpublish link mix {}", [mixId]);
  }
}

export const updateNote = async (
  mixId: string,
  linkId: string,
  note: NotePayload,
  userId: string
) => {
  await validateIfDocExists(LINK_MIX_COLLECTION, mixId, userId);
  try {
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
