import EventEmitter from "events";
import { Project, Session, TopicLink } from "../../types";
import { getTypesenseClient } from "../search/typesense";
import { saveTag } from "../services/tagService";
import { saveTopic } from "../services/topicService";

export const linksEmitter = new EventEmitter();
export const sessionsEmitter = new EventEmitter();
export const projectsEmitter = new EventEmitter();

linksEmitter.on("linkSaved", async (link: TopicLink) => {
  try {
    await getTypesenseClient().collections("links").documents().create(link);
    console.log("Link indexed successfully");
    if (link.topic) {
      await saveTopic({
        title: link.topic,
        createdOn: link.createdOn,
        lastOpenedOn: link.lastOpenedOn,
      });
      console.log("Topic created successfully: ", link.topic);
    }
    if (link.tag) {
      await saveTag({
        title: link.tag,
        createdOn: link.createdOn,
        lastOpenedOn: link.lastOpenedOn,
      });
      console.log("Tag created successfully");
    }
  } catch (err) {
    console.log("Error occured while indexing link\n", err);
  }
});

sessionsEmitter.on("sessionSaved", async (session: Session) => {
  try {
    await getTypesenseClient()
      .collections("sessions")
      .documents()
      .create(session);
    console.log("Session indexed successfully");
    if (session.tag) {
      await saveTag({
        title: session.tag,
        createdOn: session.createdOn,
        lastOpenedOn: session.lastOpenedOn,
      });
      console.log("Tag created successfully");
    }
  } catch (err) {
    console.log("Error occured while indexing session\n", err);
  }
});

projectsEmitter.on("projectSaved", async (project: Project) => {
  await getTypesenseClient().collections("project").documents().create(project);
});
