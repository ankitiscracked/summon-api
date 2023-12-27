import {
  DocumentReference,
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";
import _ from "lodash";

import { addNestedCollectionItem } from "../database/database";
import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import {
  SaveStreamFromExistingItemsPaylaod,
  SaveStreamPayload,
  SelectedStreamItem,
  Stream,
  StreamItem,
  StreamItemType,
  StreamLink,
  StreamPayload,
  StreamResult,
  UpdateStreamFromExistingItemsPaylaod,
  UpdateStreamPayload,
} from "../types/streamTypes";
import {
  IMAGE_COLLECTION,
  INTERNAL_SERVER_ERROR,
  LINK_COLLECTION,
  NOTES_COLLECTION,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_LINK,
  getTagColors,
} from "../utils/constants";
import { Link } from "../types/linkTypes";

export const saveStream = async (payload: SaveStreamPayload) => {
  const result = <QueryResult>{};

  try {
    const streamRef = await createNewStream(payload);

    if (payload.link || payload.image || payload.note || payload.snippet) {
      addStreamItem(payload, streamRef);
    } else {
      await streamRef.update(getStreamPayload(payload));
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
    } else if (payload.linkIds) {
      await addStandloneLinksToStream(payload, streamId);
    } else if (payload.noteIds) {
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
  let incrementCount = 0;

  if (payload.link) {
    await addNestedCollectionItem(stream, LINK_COLLECTION, createLink(payload));
    incrementCount++;
  } else if (payload.image) {
    await addNestedCollectionItem(stream, "images", {
      ...payload.image,
      createdOn: createdOn,
    });
    incrementCount++;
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
    incrementCount++;
  }

  await stream.update({
    updatedOn: Timestamp.now().toMillis(),
    totalItems: FieldValue.increment(incrementCount),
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

async function addStandloneLinksToStream(
  payload: UpdateStreamPayload,
  streamId: string
) {
  await db.runTransaction(async (t) => {
    const existingLinks = (
      await Promise.all(
        payload.linkIds!.map((id) =>
          db.collection(LINK_COLLECTION).doc(id).get()
        )
      )
    ).map((doc) => ({ id: doc.id, ...doc.data() })) as Link[];

    const streamLinks: StreamLink[] =
      createStreamLinkFromStandaloneLinks(existingLinks);

    const streamLinksRef = db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(LINK_COLLECTION);

    const batch = db.batch();

    // add existing links to the stream
    payload.linkIds
      ?.map((id) => streamLinksRef.doc())
      .map((doc, i) => batch.set(doc, streamLinks[i]));

    // delete the existing link
    payload.linkIds?.map((id) =>
      batch.delete(db.collection(LINK_COLLECTION).doc(id))
    );

    await batch.commit();
  });
}

function createStreamLinkFromStandaloneLinks(
  standaloneLinks: Link[]
): StreamLink[] {
  return standaloneLinks.map((link) => {
    delete link.topic;
    delete link.tags;

    return {
      ...link,
      createdOn: Timestamp.now().toMillis(),
      itemType: "STREAM_LINK",
    };
  });
}

async function getStreamItems(streamId: string, collection: string) {
  const docRef = db.collection(STREAMS_COLLECTION).doc(streamId);
  return (await docRef.collection(collection).get()).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: mapStreamItemType(collection),
  }));
}

function mapStreamItemType(collection: string): StreamItemType {
  if (collection === "links") return "STREAM_LINK";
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
    itemType: STREAM_LINK,
  };

  if (payload.link!.title) link.title = payload.link!.title;
  if (payload.link!.note) link.note = payload.link!.note;

  return link;
};

export const deleteSteamItems = async (
  streamId: string,
  items: SelectedStreamItem[]
) => {
  const result = <QueryResult>{};
  try {
    const batch = db.batch();
    const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);
    items.forEach((item) => {
      switch (item.type) {
        case "STREAM_LINK":
          batch.delete(streamRef.collection(LINK_COLLECTION).doc(item.id));
          break;
        case "IMAGE":
          batch.delete(streamRef.collection(IMAGE_COLLECTION).doc(item.id));
          break;
        case "SNIPPET":
          batch.delete(streamRef.collection(SNIPPET_COLLECTION).doc(item.id));
          break;
        case "NOTE":
          batch.delete(streamRef.collection(NOTES_COLLECTION).doc(item.id));
          break;
        default:
          assertNever(item.type);
      }
    });

    await batch.commit();
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    console.log("Failed while deleting items from the stream");
  }
  return result;
};

export const saveStreamFromExistingItems = async (
  payload: SaveStreamFromExistingItemsPaylaod
) => {
  const result = <QueryResult>{};
  try {
    const createdStreamRef = await createNewStream(payload);

    await db.runTransaction(async (t) => {
      const existingItems = await getStreamItemsById(payload);

      addExistingItemsToStream(payload, createdStreamRef, existingItems);

      await deleteExistingItemsById(payload);
    });
  } catch (error) {
    console.log("Failed while saving stream with existing items");
  }
  return result;
};

export const updateStreamFromExistingItems = async (
  streamId: string,
  payload: UpdateStreamFromExistingItemsPaylaod
) => {
  const result = <QueryResult>{};
  try {
    const toBeUpdatedStreamRef = db
      .collection(STREAMS_COLLECTION)
      .doc(streamId);

    await db.runTransaction(async (t) => {
      const existingItems = await getStreamItemsById(payload);

      addExistingItemsToStream(payload, toBeUpdatedStreamRef, existingItems);

      await deleteExistingItemsById(payload);
    });
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
    console.log(error);
    console.log("Failed while saving stream with existing items");
  }
  return result;
};

function addExistingItemsToStream(
  payload: UpdateStreamFromExistingItemsPaylaod,
  createdStreamRef: DocumentReference<FirebaseFirestore.DocumentData>,
  existingItems: { id: string }[]
) {
  payload.items.forEach(async (item, i) => {
    switch (item.type) {
      case "STREAM_LINK":
        await createdStreamRef
          .collection(LINK_COLLECTION)
          .add(existingItems[i]);
        break;
      case "IMAGE":
        await createdStreamRef
          .collection(IMAGE_COLLECTION)
          .add(existingItems[i]);
        break;
      case "SNIPPET":
        await createdStreamRef
          .collection(SNIPPET_COLLECTION)
          .add(existingItems[i]);
        break;
      case "NOTE":
        await createdStreamRef
          .collection(NOTES_COLLECTION)
          .add(existingItems[i]);
        break;
      default:
        assertNever(item.type);
    }
  });
}

async function deleteExistingItemsById(
  payload: UpdateStreamFromExistingItemsPaylaod
) {
  await Promise.all(
    payload.items.map((item) => {
      const sourceStreamRef = db
        .collection(STREAMS_COLLECTION)
        .doc(payload.sourceStreamId);

      let promise: Promise<FirebaseFirestore.WriteResult>;
      switch (item.type) {
        case "STREAM_LINK":
          promise = sourceStreamRef
            .collection(LINK_COLLECTION)
            .doc(item.id)
            .delete();
          break;
        case "IMAGE":
          promise = sourceStreamRef
            .collection(IMAGE_COLLECTION)
            .doc(item.id)
            .delete();
          break;
        case "SNIPPET":
          promise = sourceStreamRef
            .collection(SNIPPET_COLLECTION)
            .doc(item.id)
            .delete();
          break;
        case "NOTE":
          promise = sourceStreamRef
            .collection(NOTES_COLLECTION)
            .doc(item.id)
            .delete();
          break;
        default:
          assertNever(item.type);
      }
      return promise;
    })
  );
}

async function getStreamItemsById(
  payload: UpdateStreamFromExistingItemsPaylaod
) {
  const sourceStreamRef = db
    .collection(STREAMS_COLLECTION)
    .doc(payload.sourceStreamId);

  const existingItems = (
    await Promise.all(
      payload.items.map((item) => {
        let promise: Promise<
          FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>
        >;
        switch (item.type) {
          case "STREAM_LINK":
            promise = sourceStreamRef
              .collection(LINK_COLLECTION)
              .doc(item.id)
              .get();
            break;
          case "IMAGE":
            promise = sourceStreamRef
              .collection(IMAGE_COLLECTION)
              .doc(item.id)
              .get();
            break;
          case "SNIPPET":
            promise = sourceStreamRef
              .collection(SNIPPET_COLLECTION)
              .doc(item.id)
              .get();
            break;
          case "NOTE":
            promise = sourceStreamRef
              .collection(NOTES_COLLECTION)
              .doc(item.id)
              .get();
            break;
          default:
            assertNever(item.type);
        }

        return promise;
      })
    )
  ).map((doc) => ({ id: doc.id, ...doc.data() }));
  return existingItems;
}

async function createNewStream(
  payload: SaveStreamPayload | SaveStreamFromExistingItemsPaylaod
) {
  const { bg, fg } = getTagColors();
  const stream = db.collection(STREAMS_COLLECTION).doc();
  await stream.create({
    title: payload.title,
    createdOn: Timestamp.now().toMillis(),
    userId: payload.userId,
    bgColor: bg,
    fgColor: fg,
  });
  return stream;
}

function assertNever(x: never): never {
  throw new Error("Unexpected item type for stream. Should have been never.");
}
