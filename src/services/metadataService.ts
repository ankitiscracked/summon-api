import axios from "axios";
import _ from "lodash";
import { TypesenseError } from "typesense/lib/Typesense/Errors";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import { Link, LinkMetadata } from "../types/linkTypes";
import {
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  STREAMS_COLLECTION,
} from "../utils/constants";

const scraper = require("metascraper")([
  require("metascraper-description")(),
  require("metascraper-image")(),
  require("metascraper-logo")(),
  require("metascraper-logo-favicon")(),
  require("metascraper-twitter")(),
]);

const typesenseClient = getTypesenseClient();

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
    await typesenseClient
      .collections(LINK_COLLECTION)
      .documents(link.id as string)
      .update({ metadata: metadata });
    console.log("Link metadata has been indexed.");
  } catch (error) {
    if (error instanceof TypesenseError) {
      logger.error(
        error,
        "Error occured while indexing link metadata to Typesense",
        link
      );
    } else {
      logger.error(
        error,
        "Error occured while saving link metadata to the database.",
        link
      );
    }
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

const updateLinkMetadata = async (
  collection: string,
  itemId: string,
  nestedLinkId: string
) => {
  const nestedLink = (
    await db
      .collection(collection)
      .doc(itemId)
      .collection(LINK_COLLECTION)
      .doc(nestedLinkId)
      .get()
  ).data() as Partial<Link>;

  const html = (await axios.get(nestedLink.url!)).data;

  const metadata: LinkMetadata = await scraper({
    url: nestedLink.url,
    html: html,
  });

  await db
    .collection(collection)
    .doc(itemId)
    .collection(LINK_COLLECTION)
    .doc(nestedLinkId)
    .update({ metadata: metadata });

  console.log(`${_.capitalize(collection)} link metadata has been updated.`);
};

export const fetchLinkMetadata = async (url: string) => {
  const response = await axios.get(url);
  const html = response.data;
  const metadata: LinkMetadata = await scraper({ url: url, html: html });
  return metadata;
};
