import axios from "axios";
import { TypesenseError } from "typesense/lib/Typesense/Errors";
import { Link, LinkMetadata } from "../../types";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { getTypesenseClient } from "../search/typesense";
import { LINK_COLLECTION } from "../utils/constants";

const scraper = require("metascraper")([
  require("metascraper-title")(),
  require("metascraper-author")(),
  require("metascraper-date")(),
  require("metascraper-description")(),
  require("metascraper-image")(),
  require("metascraper-logo")(),
  require("metascraper-logo-favicon")(),
  require("metascraper-publisher")(),
  require("metascraper-twitter")(),
  require("metascraper-amazon")(),
  require("metascraper-spotify")(),
  require("metascraper-youtube")(),
  require("metascraper-video")(),
  require("metascraper-audio")(),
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

export const fetchLinkMetadata = async (url: string) => {
  const response = await axios.get(url);
  const html = response.data;
  const metadata: LinkMetadata = await scraper({ url: url, html: html });
  return metadata;
};
