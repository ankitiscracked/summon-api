import { FieldValue, Query, Timestamp } from "firebase-admin/firestore";
import {
  FetchParams,
  Link,
  LinkBundle,
  Project,
  QueryResult,
  Session,
} from "../../types";
import { logger } from "../logger";
import {
  LINK,
  LINK_COLLECTION,
  SESSION,
  SESSION_COLLECTION,
  TOPICS_BY_ALPHABETS_COLLECTION,
  TOPIC_COLLECTION,
} from "../utils/constants";
import {
  logCreateError,
  setCreateParams,
  setErrorParams,
} from "../utils/routerUtils";
import { db } from "./firebase";

export const getLink = (linkId: string) => {};

export const saveLink = async (link: Link) => {
  let result = <QueryResult>{};
  try {
    const docRef = await db.collection(LINK_COLLECTION).add(link);
    const doc = await docRef.get();
    setCreateParams(result, LINK, { id: docRef.id, ...doc.data() });
  } catch (error) {
    logCreateError(error, LINK, link);
    setErrorParams(result, LINK);
  }
  return result;
};

export const saveLinks = (links: Link[]) => {};

export const deleteLink = (linkId: string) => {};

export const getSession = (sessionId: string) => {};

export const saveSession = async (session: Session) => {
  let result: any = <QueryResult>{};
  try {
    const docRef = await db.collection(SESSION_COLLECTION).add(session);
    const doc = await docRef.get();
    setCreateParams(result, SESSION, { id: docRef.id, ...doc.data() });
  } catch (error) {
    logCreateError(error, SESSION, session);
    setErrorParams(result, SESSION);
  }
  return result;
};

export const updateSession = (sessionId: string, session: Session) => {};

export const deleteSession = (sessionId: string) => {};

export const getLinksInSession = (sessionId: string) => {};

export const addLinkToSession = (sessionId: string, link: Link) => {};

export const addLinksToSession = (sessionId: string, links: Link[]) => {};

export const deleteLinkInSession = (sessionId: string, linkId: string) => {};

export const deleteLinksInSession = (
  sessionId: string,
  linkIds: string[]
) => {};

export const getProject = (projectId: string) => {};

export const saveProject = async (project: Project) => {
  let result: any = {};
  try {
    await db.collection("projects").add(project);
    result.success = true;
  } catch (err) {
    logger.error("Error occurred while saving project", err);
    result.errorMessage =
      "Project could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getLinksInProject = (projectId: string) => {};

export const addLinkToProject = (projectId: string, link: Link) => {};

export const addLinksToProject = (projectId: string, links: Link[]) => {};

export const deleteLinkInProject = (projectId: string, linkId: string) => {};

export const deleteLinksInProject = (
  projectId: string,
  linkIds: string[]
) => {};

export const getObjects = async (
  fetchParams: FetchParams
): Promise<QueryResult> => {
  let result = <QueryResult>{};
  try {
    let linksRef = db.collection(fetchParams.collection);
    let query: Query = linksRef.limit(fetchParams.count);
    if (fetchParams.sortBy && fetchParams.sortOrder) {
      query = query.orderBy(fetchParams.sortBy, fetchParams.sortOrder);
    }

    const snapshot = await query.get();
    if (snapshot.empty) {
      result.data = [];
      return result;
    }

    result.data = snapshot.docs.map((doc) =>
      Object.assign({}, doc.data(), { id: doc.id })
    );
  } catch (err) {
    logger.error(
      `Error occurred while fetching ${fetchParams.collection} with the following parameters.\n`,
      JSON.stringify(fetchParams),
      err
    );
    result.errorMessage = `${fetchParams.collection
      .charAt(0)
      .toUpperCase()} ${fetchParams.collection.slice(
      1
    )} could not be fetched due to an internal server error. Please contact customer support.`;
  }

  return result;
};

export const saveLinkBundle = async (linkBundle: LinkBundle) => {
  let result = <QueryResult>{};
  try {
    await db.collection("linkBundles").add({
      title: linkBundle.title,
      description: linkBundle.description,
      linkIds: linkBundle.linkIds,
      createdOn: Timestamp.now().toMillis(),
      lastOpenedOn: Timestamp.now().toMillis(),
    });
  } catch (error) {
    console.log(error);
    logger.error("Error occured while creating link bundle.", error);
    result.errorMessage =
      "Link bundle could not be saved due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const addLinkToBundle = async (linkBundleId: string, linkId: string) => {
  let result = <QueryResult>{};
  try {
    const linkBundleRef = db.collection("linkBundles").doc(linkBundleId);
    await linkBundleRef.update({
      linkIds: FieldValue.arrayUnion(linkId),
    });
  } catch (error) {
    logger.error("Error occured while adding link to link bundle.", linkId);
    result.errorMessage =
      "Link bundle could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const addLinksToBundle = async (
  linkBundleId: string,
  linkIds: string[]
) => {
  let result = <QueryResult>{};
  try {
    const linkBundleRef = db.collection("linkBundles").doc(linkBundleId);
    await linkBundleRef.update({
      linkIds: FieldValue.arrayUnion(...linkIds),
    });
  } catch (error) {
    logger.error("Error occured while adding links to link bundle.", linkIds);
    result.errorMessage =
      "Link bundle could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getAllTagsGroupedByAlphabets = async () => {
  let result = <QueryResult>{};
  try {
    const tagGroupsSnapshots = await db.collection("tagsByAlphabets").get();
    const tagGroupIds = tagGroupsSnapshots.docs.map((doc) => doc.id);
    const groupedTagsPromises = tagGroupIds.map((id) =>
      db.collection("tagsByAlphabets").doc(id).collection("tags").get()
    );

    const groupedTagsSnapshots = await Promise.all(groupedTagsPromises);
    const groupedTags = groupedTagsSnapshots.map((snapshot, index) => ({
      alphabet: tagGroupIds[index],
      tags: snapshot.docs.map((doc) => doc.data()),
    }));

    result.data = groupedTags;
  } catch (error) {
    logger.error("Error occured while fetching all tags grouped by alphabets.");
    result.errorMessage =
      "All tags could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};

export const getAllTopicsGroupedByAlphabets = async () => {
  let result = <QueryResult>{};
  try {
    const topicGroupsSnapshots = await db
      .collection(TOPICS_BY_ALPHABETS_COLLECTION)
      .get();
    const topicGroupIds = topicGroupsSnapshots.docs.map((doc) => doc.id);
    const groupedTopicPromises = topicGroupIds.map((id) =>
      db
        .collection(TOPICS_BY_ALPHABETS_COLLECTION)
        .doc(id)
        .collection(TOPIC_COLLECTION)
        .get()
    );

    const groupedTopicsSnapshots = await Promise.all(groupedTopicPromises);
    const groupedTopics = groupedTopicsSnapshots.map((snapshot, index) => ({
      alphabet: topicGroupIds[index],
      topics: snapshot.docs.map((doc) => doc.data()),
    }));

    result.data = groupedTopics;
  } catch (error) {
    logger.error(
      "Error occured while fetching all topics grouped by alphabets"
    );
    result.errorMessage =
      "All topics could not be updated due to an internal server error. Please contact customer support.";
  }
  return result;
};
