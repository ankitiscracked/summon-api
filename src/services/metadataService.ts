import axios from "axios";
import { DocumentReference } from "firebase-admin/firestore";
import _ from "lodash";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { NestedSummonCollections } from "../types/commonTypes";
import { Link, LinkMetadata } from "../types/linkTypes";
import { SessionLink } from "../types/sessionTypes";
import {
  LINK_BUNDLE_COLLECTION,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  MISC_LINKS_COLLECTION,
  SESSION_COLLECTION,
  STREAMS_COLLECTION,
  TAB_GROUPS_COLLECTION,
} from "../utils/constants";

const scraper = require("metascraper")([
  require("metascraper-title")(),
  require("metascraper-description")(),
  require("metascraper-image")(),
  require("metascraper-logo")(),
  require("metascraper-logo-favicon")(),
  require("metascraper-author")(),
  require("metascraper-date")(),
  require("metascraper-publisher")(),
  require("metascraper-iframe")(),
  require("metascraper-twitter")(),
  require("metascraper-instagram")(),
]);

export const updateAndIndexLinkMetadata = async (link: Link) => {
  try {
    const response = await axios.get(link.url);
    const html = response.data;
    const metadata: LinkMetadata = await scraper({ url: link.url, html: html });
    await db
      .collection(LINK_COLLECTION)
      .doc(link.id as string)
      .update({ metadata: metadata });
    console.log("Link metadata has been updated.");

    console.log("Link metadata has been indexed.");
  } catch (error) {
    logger.error(
      error,
      "Error occured while saving link metadata to the database.",
      link
    );
  }
};

export const updateLinkMixLinkMetadata = async (
  linkMixId: string,
  linkId: string
) => {
  await updateLinkMetadata(LINK_MIX_COLLECTION, linkMixId, linkId);
};

export const updateStreamLinkMetadata = async (
  streamId: string,
  linkId: string
) => {
  await updateLinkMetadata(STREAMS_COLLECTION, streamId, linkId);
};

export const updateSessionLinksMetadata = async (sessionId: string) => {
  const sessionRef = db.collection(SESSION_COLLECTION).doc(sessionId);
  await updateSessionCollectionLinksMetadata(sessionRef, TAB_GROUPS_COLLECTION);
  await updateSessionCollectionLinksMetadata(
    sessionRef,
    LINK_BUNDLE_COLLECTION
  );
  updateLinksMetadata(
    await db
      .collection(SESSION_COLLECTION)
      .doc(sessionId)
      .collection(MISC_LINKS_COLLECTION)
      .listDocuments()
  );
};

async function updateSessionCollectionLinksMetadata(
  sessionRef: DocumentReference,
  collection: NestedSummonCollections
) {
  const collectionLinksRefsPromises = (
    await sessionRef.collection(collection).listDocuments()
  ).map((doc) => doc.collection(LINK_COLLECTION).listDocuments());

  const nestedDocRefsList = await Promise.all(collectionLinksRefsPromises);
  const flattenedLinksRefs = _.flatMap(nestedDocRefsList);

  updateLinksMetadata(flattenedLinksRefs);
}

const updateLinkMetadata = async (
  collection: string,
  itemId: string,
  nestedLinkId: string
) => {
  try {
    const nestedLink = (
      await db
        .collection(collection)
        .doc(itemId)
        .collection(LINK_COLLECTION)
        .doc(nestedLinkId)
        .get()
    ).data() as Partial<Link>;

    const metadata = await fetchLinkMetadata(nestedLink.url!);

    await db
      .collection(collection)
      .doc(itemId)
      .collection(LINK_COLLECTION)
      .doc(nestedLinkId)
      .update({ metadata: metadata });

    console.log(`${_.capitalize(collection)} link metadata has been updated.`);
  } catch (error) {
    logger.error(error, "Failed to update stream link metadata");
  }
};

export const fetchLinkMetadata = async (url: string) => {
  const response = await axios.get(url);
  const html = response.data;
  const metadata: LinkMetadata = await scraper({ url: url, html: html });
  return metadata;
};

function updateLinksMetadata(
  flattenedLinksRefs: DocumentReference<FirebaseFirestore.DocumentData>[]
) {
  flattenedLinksRefs.forEach(async (doc) => {
    const link = (await doc.get()).data() as SessionLink;

    try {
      const html = (await axios.get(link.url!)).data;

      const metadata: LinkMetadata = await scraper({
        url: link.url,
        html: html,
      });

      await doc.update({ metadata: metadata });
    } catch (error: any) {
      logger.error(
        `Failed to update metadata for link [${link.url}]. Link id: ${doc.id}. Parent collection: ${doc.parent.path}. Error: ${error.message}`
      );
    }
  });
}
