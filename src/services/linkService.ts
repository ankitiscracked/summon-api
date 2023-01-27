import { getObjects, saveLink, saveLinkBundle } from "../database/database";
import {
  StandaloneLinkPayload,
  Link,
  TopicLink,
  LinkBundle,
  QueryResult,
} from "../../types";
import { linksEmitter } from "../events/events";
import { db } from "../database/firebase";
import { logger } from "../logger";

const getLink = (linkPayload: StandaloneLinkPayload) => {
  const link: TopicLink = {
    title: linkPayload.title,
    url: linkPayload.url,
    createdOn: Date.now(),
    openCount: linkPayload.openCount,
    lastOpenedOn: linkPayload.lastOpenedOn,
  };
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
    result.success = true;
  } catch (error) {
    logger.error("Error occured while fetching links with link ids. ", error);
    result.errorMessage =
      "Links with links ids could not be fetched due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const saveStandaloneLink = async (
  linkPayload: StandaloneLinkPayload
) => {
  const link = linkPayload as TopicLink;
  const result = await saveLink(link);

  if (!result.errorMessage) {
    linksEmitter.emit("linkSaved", result.data);
  }
  return result;
};

export const getRecentLinks = async (count: number) => {
  const result = await getObjects({
    count: count,
    sortBy: "lastOpenedOn",
    sortOrder: "asc",
    collection: "links",
  });
  return result;
};

export const createLinkBundle = async (linkBundle: LinkBundle) => {
  return saveLinkBundle(linkBundle);
};

export const getLinkBundles = async (): Promise<QueryResult> => {
  const result = <QueryResult>{};

  try {
    const linkBundlesSnapshots = await db.collection("linkBundles").get();
    if (!linkBundlesSnapshots.empty) {
      result.data = linkBundlesSnapshots.docs.map((doc) =>
        Object.assign({}, doc.data(), { id: doc.id })
      );
      result.success = true;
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
    result.success = true;
  } catch (error) {
    logger.error("Error occured while fetching link bundles. ", error);
    result.errorMessage =
      "Link bundles could not be fetched due to an internal server error. Please contact customer support.";
  }

  return result;
};
