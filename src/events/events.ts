import EventEmitter from "events";
import { DocumentReference } from "firebase-admin/firestore";
import { Project, Session, TopicLink } from "../../types";
import { getTypesenseClient } from "../search/typesense";
import { addTagToAlphabetGroup, saveTag } from "../services/tagService";
import { addTopicToAlphabetGroup, saveTopic } from "../services/topicService";

export const linksEmitter = new EventEmitter();
export const sessionsEmitter = new EventEmitter();
export const projectsEmitter = new EventEmitter();

linksEmitter.on("linkSaved", async (link: TopicLink) => {
  try {
    await getTypesenseClient().collections("links").documents().create(link);
    console.log("Link indexed successfully");
    if (link.topic) {
      const result = await saveTopic({
        title: link.topic,
        createdOn: link.createdOn,
        lastOpenedOn: link.lastOpenedOn,
        itemType: "TAG",
      });

      if (result.data) {
        const topicRef = result.data as DocumentReference;
        const tag = (await (await topicRef.get()).data) as any;
        addTopicToAlphabetGroup(topicRef.id, tag.title as string);
      }
    }
    if (link.tag) {
      const result = await saveTag({
        title: link.tag,
        createdOn: link.createdOn,
        lastOpenedOn: link.lastOpenedOn,
        itemType: "TAG",
      });

      if (result.data) {
        const tagRef = result.data as DocumentReference;
        const tag = (await (await tagRef.get()).data) as any;
        addTagToAlphabetGroup(tagRef.id, tag.title as string);
      }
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
      const result = await saveTag({
        title: session.tag,
        createdOn: session.createdOn,
        lastOpenedOn: session.lastOpenedOn,
        itemType: "TAG",
      });

      if (result.data) {
        const tagRef = result.data as DocumentReference;
        const tag = (await (await tagRef.get()).data()) as any;
        addTagToAlphabetGroup(tagRef.id, tag.title as string);
      }
    }
  } catch (err) {
    console.log("Error occured while indexing session\n", err);
  }
});

projectsEmitter.on("projectSaved", async (project: Project) => {
  await getTypesenseClient().collections("project").documents().create(project);
});
