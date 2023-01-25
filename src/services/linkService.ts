import { getObjects, saveLink, saveLinkBundle } from "../database/database";
import { StandaloneLinkPayload, Link, TopicLink } from "../../types";
import { linksEmitter } from "../events/events";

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

export const createLinkBundle = async (linkIds: string[]) => {
  return saveLinkBundle(linkIds);
};
