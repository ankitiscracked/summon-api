import { Timestamp } from "firebase-admin/firestore";

import { saveItem } from "../database/database";
import { db } from "../database/firebase";
import { linksEmitter } from "../events/events";
import { Link, LinkPayload, PagedLinks } from "../types/linkTypes";
import {
  SummonError,
  logAndRethrowError,
  validateIfDocExists,
} from "../utils/appUtils";
import {
  CREATED_ON,
  LINK,
  LINK_COLLECTION,
  LINK_SAVED_EVENT,
  PINNED_LINKS_COLLECTION,
  USER_ID,
  getTagColors,
} from "../utils/constants";

export const getLinks = async (userId: string) => {
  try {
    const snapshots = await db
      .collection(LINK_COLLECTION)
      .where(USER_ID, "==", userId)
      .get();
    return snapshots.docs.map((doc) => doc.data());
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch all links");
  }
};

const createLink = (payload: LinkPayload) => {
  const link: Link = {
    url: payload.url,
    createdOn: Timestamp.now().toMillis(),
    itemType: LINK,
    userId: payload.userId,
  };

  if (payload.title) link.title = payload.title;

  if (payload.topic) {
    const colors = getTagColors();

    link.topic = {
      name: payload.topic,
      bgColor: colors.bg,
      fgColor: colors.fg,
    };
  }

  if (payload.tags) {
    link.tags = payload.tags.map((tag) => {
      const colors = getTagColors();

      return {
        name: tag,
        bgColor: colors.bg,
        fgColor: colors.fg,
      };
    });
  }
  if (payload.note) link.note = payload.note;

  return link;
};

export const getPagedLinks = async (pageNumber: number, userId: number) => {
  let result = <PagedLinks>{};

  try {
    const offset = (pageNumber - 1) * 20;
    const totalLinks = (
      await db.collection(LINK_COLLECTION).count().get()
    ).data().count;

    const snapshot = await db
      .collection(LINK_COLLECTION)
      .where(USER_ID, "==", userId)
      .limit(20)
      .offset(offset)
      .orderBy(CREATED_ON, "desc")
      .get();

    result.links = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Link[];

    let nextPage: number | null;

    if (snapshot.size < 20) nextPage = null;
    else if (offset + snapshot.size === totalLinks) nextPage = null;
    else nextPage = pageNumber + 1;

    result.nextPage = nextPage;
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch links for page {}", [
      pageNumber,
    ]);
  }

  return result;
};

export const saveLink = async (payload: LinkPayload) => {
  try {
    const link = createLink(payload);
    const docRef = await saveItem(LINK_COLLECTION, link);
    const savedLink = await docRef.get();
    linksEmitter.emit(LINK_SAVED_EVENT, { id: docRef.id, ...savedLink.data() });
  } catch (error) {
    logAndRethrowError(error, "Failed to save link\n, {}", [payload]);
  }
};

export const deleteLink = async (linkId: string, userId: string) => {
  await validateIfDocExists(LINK_COLLECTION, linkId, userId);
  try {
    await db.collection(LINK_COLLECTION).doc(linkId).delete();
  } catch (error) {
    logAndRethrowError(error, "Failed to delete link with id {}", [linkId]);
  }
};

export const pinLink = async (linkId: string, userId: string) => {
  const pinnedLinksRef = db.collection(PINNED_LINKS_COLLECTION);
  try {
    const count = (
      await pinnedLinksRef.where("userId", "==", userId).count().get()
    ).data().count;
    if (count === 5)
      throw new SummonError("Remove one of the pinned links first", 400);
    await pinnedLinksRef.add({ linkId: linkId, userId: userId });
  } catch (error) {
    logAndRethrowError(error, "Failed while pinning a link");
  }
};

export const unpinLink = async (pinnedLinkId: string) => {
  try {
    await db.collection(PINNED_LINKS_COLLECTION).doc(pinnedLinkId).delete();
  } catch (error) {
    logAndRethrowError(error, "Failed while un-pinning a link");
  }
};

export const getPinnedLinks = async (userId: string) => {
  try {
    return (
      await db
        .collection(PINNED_LINKS_COLLECTION)
        .where(USER_ID, "==", userId)
        .get()
    ).docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed while fetching the pinned links for user id {}",
      [userId]
    );
  }
};

export const bulkDeleteLinks = async (linkIds: string[]) => {
  try {
    const batch = db.batch();
    linkIds.forEach((id) =>
      batch.delete(db.collection(LINK_COLLECTION).doc(id))
    );
    await batch.commit();
  } catch (error) {
    console.log(error);
    logAndRethrowError(error, "Links could not be deleted");
  }
};
