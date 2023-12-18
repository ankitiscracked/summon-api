import {
  DocumentReference,
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";
import _ from "lodash";

import { db } from "../database/firebase";
import { logger } from "../logger";
import {
  LINK_COLLECTION,
  NOTES_COLLECTION,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  getTagColors,
} from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";
import {
  SaveStreamPayload,
  Stream,
  StreamItem,
  StreamItemType,
  StreamLink,
  StreamPayload,
  StreamResult,
  UpdateStreamPayload,
} from "../types/streamTypes";
import { QueryResult } from "../types/apiTypes";
import { addNestedCollectionItem } from "../database/database";

export const saveStream = async (payload: SaveStreamPayload) => {
  const result = <QueryResult>{};

  try {
    const { bg, fg } = getTagColors();
    const stream = db.collection(STREAMS_COLLECTION).doc();
    await stream.create({
      title: payload.title,
      createdOn: Timestamp.now().toMillis(),
      userId: payload.userId,
      bgColor: bg,
      fgColor: fg,
    });

    if (payload.link || payload.image || payload.note || payload.snippet) {
      addStreamItem(payload, stream);
    } else {
      await stream.update(getStreamPayload(payload));
    }
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while saving a stream.", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const updateStream = async (
  streamId: string,
  payload: UpdateStreamPayload
) => {
  const result = <QueryResult>{};
  try {
    const stream = db.collection(STREAMS_COLLECTION).doc(streamId);

    if (payload.link || payload.image || payload.note || payload.snippet) {
      addStreamItem(payload, stream);
    } else {
      await stream.update(getStreamPayload(payload));
    }
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while saving a stream.", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

const addStreamItem = async (
  payload: SaveStreamPayload | UpdateStreamPayload,
  stream: DocumentReference
) => {
  const createdOn = Timestamp.now().toMillis();
  const { bg, fg } = getTagColors();
  let itemsCountToIncrement = 0;

  if (payload.link) {
    await addNestedCollectionItem(stream, LINK_COLLECTION, createLink(payload));
    itemsCountToIncrement++;
  } else if (payload.image) {
    await addNestedCollectionItem(stream, "images", {
      ...payload.image,
      createdOn: createdOn,
    });
    itemsCountToIncrement++;
  } else if (payload.note) {
    await addNestedCollectionItem(stream, NOTES_COLLECTION, {
      ...payload.note,
      createdOn: createdOn,
      updatedOn: createdOn,
      bgColor: bg,
      fgColor: fg,
    });
  } else if (payload.snippet) {
    addNestedCollectionItem(stream, SNIPPET_COLLECTION, {
      ...payload.snippet,
      createdOn: createdOn,
    });
    itemsCountToIncrement++;
  }

  await stream.update({
    updatedOn: Timestamp.now().toMillis(),
    totalItems: FieldValue.increment(itemsCountToIncrement),
  });
};

export const getStream = async (streamId: string) => {
  const result = <QueryResult>{};
  try {
    const docRef = db.collection(STREAMS_COLLECTION).doc(streamId);
    const stream = (await docRef.get()).data() as StreamResult;

    const images = (await getStreamItems(streamId, "images")) as StreamItem[];
    const snippets = (await getStreamItems(
      streamId,
      "snippets"
    )) as StreamItem[];
    const links = (await getStreamItems(streamId, "snippets")) as StreamItem[];
    const notes = (await getStreamItems(streamId, "notes")) as StreamItem[];

    const items: StreamItem[] = [...images, ...snippets, ...links, ...notes];
    const sortedItems = _.sortBy(items, "createdOn");
    stream.items = sortedItems;

    result.data = stream;
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while getting a note.", streamId);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getStreamOptions = async (userId: string, query?: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .where("userId", "==", userId)
      .get();
    result.data = snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as Stream))
      .map((stream) => ({
        id: stream.id,
        label: stream.title,
        value: stream.title,
      }));
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};

export const getStreams = async (userId: string) => {
  const result = <QueryResult>{};
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where("userId", "==", userId)
      .orderBy("createdOn", "desc")
      .get();
    result.data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: "STREAM",
    }));
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting all streams for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

const getStreamPayload = (payload: StreamPayload) => {
  const finalPayload: any = {
    updatedOn: Timestamp.now().toMillis(),
  };

  if (payload.linkIds) {
    finalPayload.linkIds = FieldValue.arrayUnion(payload.linkIds);
  }

  if (payload.noteIds) {
    finalPayload.noteIds = FieldValue.arrayUnion(payload.noteIds);
  }

  return finalPayload;
};

async function getStreamItems(streamId: string, collection: string) {
  const docRef = db.collection(STREAMS_COLLECTION).doc(streamId);
  return (await docRef.collection(collection).get()).docs.map((doc) => ({
    ...doc.data(),
    type: mapStreamItemType(collection),
  }));
}

function mapStreamItemType(collection: string): StreamItemType {
  if (collection === "links") return "LINK";
  else if (collection === "images") return "IMAGE";
  else if (collection === "snippets") return "SNIPPET";
  else if (collection === "notes") return "NOTE";
  else throw new Error("Stream item type is not supported");
}

export const getTopStreams = async (userId: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection("streams")
      .orderBy("totalItems", "desc")
      .limit(5)
      .get();
    result.data = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting top streams for user id: ",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};

export const deleteStream = async (streamId: string) => {
  const result = <QueryResult>{};
  try {
    await db.collection(STREAMS_COLLECTION).doc(streamId);
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

const createLink = (payload: SaveStreamPayload | UpdateStreamPayload) => {
  const link: StreamLink = {
    url: payload.link!.url,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    itemType: "STREAMLINK",
  };

  if (payload.link!.title) link.title = payload.link!.title;
  if (payload.link!.note) link.note = payload.link!.note;

  return link;
};
