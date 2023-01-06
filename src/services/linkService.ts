import { saveLink } from "../database/database";
import { StandaloneLinkPayload, Link } from "../../types";
import { linksEmitter } from "../events/events";

const getLink = (linkPayload: StandaloneLinkPayload) => {
  const link: Link = { title: "", url: "", savedOn: Date.now(), tag: "" };
  return link;
};

export const saveStandaloneLink = async (
  linkPayload: StandaloneLinkPayload
) => {
  const link = getLink(linkPayload);
  const result = await saveLink(link);

  if (!result.error) {
    linksEmitter.emit("linkSaved", link);
  }
  return result;
};
