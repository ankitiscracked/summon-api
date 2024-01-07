import {
  DocumentReference,
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";
import { Session } from "inspector";
import { db } from "../database/firebase";
import {
  updateAndIndexLinkMetadata,
  updateLinkMixLinkMetadata,
  updateSessionLinksMetadata,
  updateStreamLinkMetadata,
} from "../services/metadataService";
import { addTagToAlphabetGroup, saveTag } from "../services/tagService";
import { addTopicToAlphabetGroup, saveTopic } from "../services/topicService";
import {
  ColoredTag,
  NestedResourceCreateListeners,
  ResourceCreateListeners,
  Tag,
  Topic,
} from "../types/commonTypes";
import { Link } from "../types/linkTypes";
import {
  LINKMIX_LINK_SAVED_EVENT,
  LINK_SAVED_EVENT,
  SESSION_LINK_SAVED_EVENT,
  SESSION_SAVED_EVENT,
  STREAM_LINK_SAVED_EVENT,
  TAG,
  TAG_COLLECTION,
  TOPIC,
  TOPIC_COLLECTION,
} from "../utils/constants";

const createAndIndexTopic = async (link: Link) => {
  if (link.topic) {
    const snapshot = await db
      .collection(TOPIC_COLLECTION)
      .where("userId", "==", link.userId)
      .where("title", "==", link.topic.name)
      .get();
    if (!snapshot.empty) {
      await db
        .collection(TOPIC_COLLECTION)
        .doc(snapshot.docs[0].id)
        .update({ itemsCount: FieldValue.increment(1) });
      return;
    }

    const result = await saveTopic({
      title: link.topic.name,
      createdOn: Timestamp.now().toMillis(),
      lastOpenedOn: Timestamp.now().toMillis(),
      itemType: TOPIC,
      itemsCount: 1,
      userId: link.userId,
      bgColor: link.topic.bgColor,
      fgColor: link.topic.fgColor,
    });

    if (result.data) {
      const topicRef = result.data as DocumentReference;
      const snapshot = await topicRef.get();
      const topic = snapshot.data() as Topic;

      addTopicToAlphabetGroup({ topicId: topicRef.id, ...topic }, link.userId);
    }
  }
};

const createAndIndexTags = async (item: Link & Session) => {
  item.tags?.forEach((tag) => performTagOperations(tag, item.userId));
};

export const resourceEventListeners: ResourceCreateListeners = {
  [LINK_SAVED_EVENT]: [
    createAndIndexTopic,
    createAndIndexTags,
    updateAndIndexLinkMetadata,
  ],
  [SESSION_SAVED_EVENT]: [createAndIndexTags],
};

export const nestedResourceEventListeners: NestedResourceCreateListeners = {
  [LINKMIX_LINK_SAVED_EVENT]: [updateLinkMixLinkMetadata],
  [STREAM_LINK_SAVED_EVENT]: [updateStreamLinkMetadata],
  [SESSION_LINK_SAVED_EVENT]: [updateSessionLinksMetadata],
};

async function performTagOperations(tag: ColoredTag, userId: string) {
  const snapshot = await db
    .collection(TAG_COLLECTION)
    .where("userId", "==", userId)
    .where("title", "==", tag.name)
    .get();
  if (!snapshot.empty) {
    await db
      .collection(TAG_COLLECTION)
      .doc(snapshot.docs[0].id)
      .update({ itemsCount: FieldValue.increment(1) });
    return;
  }

  const result = await saveTag({
    title: tag.name,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    itemType: TAG,
    itemsCount: 1,
    userId: userId,
    bgColor: tag.bgColor,
    fgColor: tag.fgColor,
  });

  if (result.data) {
    const tagRef = result.data as DocumentReference;
    const snapshot = await tagRef.get();
    const tag = snapshot.data() as Tag;
    addTagToAlphabetGroup({ tagId: tagRef.id, ...tag }, userId);
  }
}
