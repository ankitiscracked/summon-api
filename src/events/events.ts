import EventEmitter from "events";
import { DocumentReference, FieldValue } from "firebase-admin/firestore";
import { Link, Project, Session, Tag, Topic, TopicLink } from "../../types";
import { db } from "../database/firebase";
import { getTypesenseClient } from "../search/typesense";
import {
  addTagToAlphabetGroup,
  indexTag,
  saveTag,
} from "../services/tagService";
import {
  addTopicToAlphabetGroup,
  indexTopic,
  saveTopic,
} from "../services/topicService";

export const linksEmitter = new EventEmitter();
export const sessionsEmitter = new EventEmitter();
export const projectsEmitter = new EventEmitter();

linksEmitter.on("linkSaved", async (link: TopicLink) => {
  try {
    await getTypesenseClient().collections("links").documents().create(link);
    console.log("Link indexed successfully");
    if (link.topic) {
      const snapshot = await db
        .collection("topics")
        .where("title", "==", link.topic)
        .get();
      if (!snapshot.empty) {
        await db
          .collection("topics")
          .doc(snapshot.docs[0].id)
          .update({ itemsCount: FieldValue.increment(1) });
        return;
      }

      const result = await saveTopic({
        title: link.topic,
        createdOn: link.createdOn,
        lastOpenedOn: link.lastOpenedOn,
        itemType: "TOPIC",
        itemsCount: 0,
      });

      if (result.data) {
        const topicRef = result.data as DocumentReference;
        const snapshot = await topicRef.get();
        const topic = snapshot.data() as Topic;

        addTopicToAlphabetGroup(topicRef.id, topic.title as string);
        indexTopic(topicRef.id, topic);
      }
    }
    if (link.tag) {
      performTagOperations(link);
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
      performTagOperations(session);
    }
  } catch (err) {
    console.log("Error occured while indexing session\n", err);
  }
});

projectsEmitter.on("projectSaved", async (project: Project) => {
  await getTypesenseClient().collections("project").documents().create(project);
});

async function performTagOperations(item: Link | Session) {
  const snapshot = await db
    .collection("tags")
    .where("title", "==", item.tag)
    .get();
  if (!snapshot.empty) {
    await db
      .collection("tags")
      .doc(snapshot.docs[0].id)
      .update({ itemsCount: FieldValue.increment(1) });
    return;
  }

  const result = await saveTag({
    title: item.tag as string,
    createdOn: item.createdOn,
    lastOpenedOn: item.lastOpenedOn,
    itemType: "TAG",
    itemsCount: 0,
  });

  if (result.data) {
    const tagRef = result.data as DocumentReference;
    const snapshot = await tagRef.get();
    const tag = snapshot.data() as Tag;
    addTagToAlphabetGroup(tagRef.id, tag.title as string);
    indexTag(tagRef.id, tag);
  }
}
