import { Timestamp } from "firebase-admin/firestore";

import { saveItem, updateItem } from "../database/database";
import { db } from "../database/firebase";
import { linksEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { Link, LinkPayload, UpdateLinkPayload } from "../types/linkTypes";
import { SummonError, logAndRethrowError } from "../utils/appUtils";
import {
  CREATED_ON,
  INTERNAL_SERVER_ERROR,
  LINK,
  LINK_COLLECTION,
  LINK_SAVED_EVENT,
  PINNED_LINKS_COLLECTION,
  USER_ID,
  getTagColors,
} from "../utils/constants";

export const getLinks = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(LINK_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.successCode = 200;
    if (!snapshots.empty) {
      result.data = snapshots.docs.map((doc) => doc.data());
    } else {
      result.data = [];
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching links");
    result.errorCode = 500;
    result.errorMessage = "Error occurred while fetching links";
  }
  return result;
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

const getPartialLink = (payload: UpdateLinkPayload) => {
  const link: Partial<Link> = {
    title: payload.title,
    updatedOn: Timestamp.now().toMillis(),
  };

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

  return link;
};

export const getPagedLinks = async (pageNumber: number, userId: number) => {
  const result = <QueryResult>{};
  try {
    const offset = (pageNumber - 1) * 20;
    const totalLinks = (await db.collection("links").count().get()).data()
      .count;
    const snapshot = await db
      .collection("links")
      .where("userId", "==", userId)
      .limit(20)
      .offset(offset)
      .orderBy(CREATED_ON, "desc")
      .get();

    result.data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    if (snapshot.size < 20) result.nextPage = null;
    else if (offset + snapshot.size === totalLinks) result.nextPage = null;
    else result.nextPage = pageNumber + 1;

    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

export const saveLink = async (payload: LinkPayload) => {
  const result = <QueryResult>{};
  try {
    const link = createLink(payload);
    const docRef = await saveItem(LINK_COLLECTION, link);
    const savedLink = await docRef.get();
    linksEmitter.emit(LINK_SAVED_EVENT, { id: docRef.id, ...savedLink.data() });
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Failed to save link", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const updateLink = async (payload: UpdateLinkPayload) => {
  const result = <QueryResult>{};
  try {
    const link = getPartialLink(payload);
    await updateItem(LINK_COLLECTION, payload.id, payload);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while updating link", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const deleteLink = async (linkId: string) => {
  const result = <QueryResult>{};
  try {
    await db.collection(LINK_COLLECTION).doc(linkId).delete();
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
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
