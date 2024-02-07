import dayjs from "dayjs";
import { DocumentSnapshot, Timestamp } from "firebase-admin/firestore";

import { getObjects, saveItem, updateItem } from "../database/database";
import { db } from "../database/firebase";
import { linksEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import {
  CopiedLinkIds,
  Link,
  LinkPayload,
  UpdateLinkPayload,
} from "../types/linkTypes";
import {
  COPIED_LINKS_COLLECTION,
  CREATED_ON,
  INTERNAL_SERVER_ERROR,
  LINK,
  LINK_COLLECTION,
  LINK_SAVED_EVENT,
  getTagColors,
} from "../utils/constants";
import { fetchLinkMetadata } from "./metadataService";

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

const getLinksByIds = async (linkIds: string[]) => {
  let result = <QueryResult>{};
  try {
    const docRefPromises = linkIds.map((linkId) =>
      db.collection("links").doc(linkId).get()
    );

    const snapshots = await Promise.all(docRefPromises);
    if (snapshots) {
      result.data = snapshots.map((snapshot) =>
        Object.assign({}, snapshot.data(), { id: snapshot.id })
      );
    }
  } catch (error) {
    logger.error("Error occured while fetching links with link ids. ", error);
    result.errorMessage =
      "Links with links ids could not be fetched due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getRecentLinks = async (
  count: number,
  userId: string,
  offset: number = 0
) => {
  const result = await getObjects({
    count: count,
    sortBy: "createdOn",
    sortOrder: "desc",
    collection: LINK_COLLECTION,
    userId: userId,
    offset: offset,
  });
  return result;
};

export const getTimeGroupedLinks = async (
  count: number,
  offset: number,
  userId: string
) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection("links")
      .where("userId", "==", userId)
      .limit(count)
      .offset(offset)
      .orderBy("createdOn", "desc")
      .get();

    const yesterdayMillis = dayjs().subtract(1, "d").valueOf();
    const dayBeforeYesterdayMillis = dayjs().subtract(2, "d").valueOf();
    const weekBeforeMillis = dayjs().subtract(7, "d").valueOf();
    const monthBeforeMillis = dayjs().subtract(30, "d").valueOf();

    const today = snapshot.docs
      .filter((doc) => doc.data().createdOn > yesterdayMillis)
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const yesterday = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < yesterdayMillis &&
          doc.data().createdOn > dayBeforeYesterdayMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const earlierThisWeek = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < dayBeforeYesterdayMillis &&
          doc.data().createdOn > weekBeforeMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    const earlierThisMonth = snapshot.docs
      .filter(
        (doc) =>
          doc.data().createdOn < weekBeforeMillis &&
          doc.data().createdOn > monthBeforeMillis
      )
      .map((doc) => ({ id: doc.id, ...doc.data() }));

    result.data = {
      today: today,
      yesterday: yesterday,
      earlierThisWeek: earlierThisWeek,
      earlierThisMonth: earlierThisMonth,
    };
  } catch (error) {
    console.log(error);
  }
  return result;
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

export const getLinkBundles = async (): Promise<QueryResult> => {
  const result = <QueryResult>{};

  try {
    const linkBundlesSnapshots = await db.collection("linkBundles").get();
    if (!linkBundlesSnapshots.empty) {
      result.data = linkBundlesSnapshots.docs.map((doc) =>
        Object.assign({}, doc.data(), { id: doc.id })
      );
    }
  } catch (error) {
    logger.error("Error occured while fetching link bundles. ", error);
    result.errorMessage =
      "Link bundles could not be fetched due to an internal server error. Please contact customer support.";
  }

  return result;
};

export const getLinkBundle = async (
  linkBundleId: string
): Promise<QueryResult> => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db.collection("linkBundles").doc(linkBundleId).get();
    if (snapshot.exists) {
      const linkBundle: any = snapshot.data();
      const links = await getLinksByIds(linkBundle.linkIds);
      result.data = Object.assign({}, linkBundle, { links: links });
    }
  } catch (error) {
    logger.error("Error occured while fetching link bundles. ", error);
    result.errorMessage =
      "Link bundles could not be fetched due to an internal server error. Please contact customer support.";
  }

  return result;
};

export const getLinkMetadata = async (url: string) => {
  const result = <QueryResult>{};

  try {
    const metadata = await fetchLinkMetadata(url);
    result.data = metadata;
    result.successCode = 200;
  } catch (error) {
    logger.error("Error occured while fetching link bundles. ", error);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const logLinksCopied = async (linkIds: string[], userId: string) => {
  const result = <QueryResult>{};

  try {
    const copiedLinksLog = {
      linkIds: linkIds,
      createdOn: Timestamp.now().toMillis(),
      userId: userId,
    };
    await db.collection(COPIED_LINKS_COLLECTION).add(copiedLinksLog);
    result.successCode = 200;
  } catch (error) {
    logger.error("Error occured while logging copied links. ", error);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getCopiedLinks = async (userId: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection(COPIED_LINKS_COLLECTION)
      .orderBy("createdOn", "desc")
      .get();
    const docs = snapshot.docs.map((doc) => doc.data() as CopiedLinkIds);

    const linkPromises = docs.map((doc) =>
      doc.linkIds.map((linkId) =>
        db.collection(LINK_COLLECTION).doc(linkId).get()
      )
    );
    // https://stackoverflow.com/questions/36094865/how-to-do-promise-all-for-array-of-array-of-promises
    const linksArrArr = (await Promise.all(
      linkPromises.map(Promise.all, Promise)
    )) as Array<Array<DocumentSnapshot>>;
    result.data = linksArrArr.map((linksArr, i) => ({
      timestamp: docs[i].createdOn,
      links: linksArr.map((snapshot) => snapshot.data()),
    }));
    result.successCode = 200;
  } catch (error) {
    logger.error("Error occured while getting the copied links. ", error);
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
