import {
  CollectionReference,
  DocumentReference,
  FieldValue,
  Timestamp,
} from "firebase-admin/firestore";
import _ from "lodash";

import dayjs from "dayjs";
import { v4 as uuidv4 } from "uuid";
import { addNestedStreamItem } from "../database/database";
import { db } from "../database/firebase";
import { streamEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { NestedSummonCollections } from "../types/commonTypes";
import {
  SaveStreamFromExistingItemsPaylaod,
  SaveStreamPayload,
  SelectedStreamItem,
  Stream,
  StreamImage,
  StreamItem,
  StreamItemType,
  StreamLink,
  StreamNote,
  StreamResult,
  StreamSnippet,
  UpdateStreamFromExistingItemsPaylaod,
  UpdateStreamPayload,
} from "../types/streamTypes";
import {
  SummonError,
  addStandloneLinksToCollection,
  validateIfDocExists,
} from "../utils/appUtils";
import {
  CREATED_ON,
  IMAGE,
  IMAGE_COLLECTION,
  INTERNAL_SERVER_ERROR,
  LINK,
  LINK_COLLECTION,
  NOTE,
  NOTES_COLLECTION,
  PUBLISHED_STREAMS_COLLECTION,
  SNIPPET,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_IMAGES_COLLECTION,
  STREAM_LINKS_COLLECTION,
  STREAM_LINK_SAVED_EVENT,
  STREAM_NOTES_COLLECTION,
  STREAM_SNIPPETS_COLLECTION,
  getTagColors,
} from "../utils/constants";

export const saveStream = async (payload: SaveStreamPayload) => {
  const result = <QueryResult>{};

  try {
    const streamRef = await createNewStream(payload);

    let backgroundUpdate = <
      Pick<Stream, "updatedOn"> | { totalItems: FieldValue }
    >{};

    if (payload.link || payload.image || payload.note || payload.snippet) {
      await addStreamItem(payload, streamRef);

      backgroundUpdate = {
        totalItems: FieldValue.increment(1),
      };
    } else if (payload.linkIds) {
      const savedLinkRefs = await addStandloneLinksToCollection(
        payload.linkIds!,
        STREAMS_COLLECTION,
        streamRef
      );

      savedLinkRefs.forEach((ref) =>
        streamEmitter.emit(STREAM_LINK_SAVED_EVENT, streamRef.id, ref.id)
      );

      backgroundUpdate = {
        totalItems: FieldValue.increment(payload.linkIds.length),
      };
    } else if (payload.noteIds) {
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      updatedOn: Timestamp.now().toMillis(),
    };

    streamRef.update(backgroundUpdate);
    result.data = streamRef.id;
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
    const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);

    let backgroundUpdate = <
      | Pick<Stream, "title" | "description" | "updatedOn">
      | { totalItems: FieldValue }
    >{};

    if (payload.link || payload.image || payload.note || payload.snippet) {
      await addStreamItem(payload, streamRef);
    } else if (payload.linkIds) {
      const savedLinkRefs = await addStandloneLinksToCollection(
        payload.linkIds!,
        STREAMS_COLLECTION,
        streamRef
      );

      savedLinkRefs.forEach((ref) =>
        streamEmitter.emit(STREAM_LINK_SAVED_EVENT, streamRef.id, ref.id)
      );

      backgroundUpdate = {
        totalItems: FieldValue.increment(payload.linkIds.length),
      };
    }

    backgroundUpdate = {
      ...backgroundUpdate,
      title: payload.title,
      description: payload.description!,
      updatedOn: Timestamp.now().toMillis(),
    };

    await streamRef.update(backgroundUpdate);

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
  streamRef: DocumentReference
) => {
  const createdOn = Timestamp.now().toMillis();
  const { bg, fg } = getTagColors();

  if (payload.link) {
    const ref = await addNestedStreamItem(
      streamRef,
      LINK_COLLECTION,
      createLink(payload)
    );
    await db.collection(STREAM_LINKS_COLLECTION).add({
      streamId: streamRef.id,
      linkId: ref.id,
      createdOn: createdOn,
      userId: payload.userId,
    });
    streamEmitter.emit(STREAM_LINK_SAVED_EVENT, streamRef.id, ref.id);
  } else if (payload.image) {
    const ref = await addNestedStreamItem(streamRef, IMAGE_COLLECTION, {
      ...payload.image,
      createdOn: createdOn,
    });

    await db.collection(STREAM_IMAGES_COLLECTION).add({
      streamId: streamRef.id,
      imageId: ref.id,
      createdOn: createdOn,
      userId: payload.userId,
    });
  } else if (payload.note) {
    const ref = await addNestedStreamItem(streamRef, NOTES_COLLECTION, {
      ...payload.note,
      createdOn: createdOn,
      updatedOn: createdOn,
      bgColor: bg,
      fgColor: fg,
    });
    await db.collection(STREAM_NOTES_COLLECTION).add({
      streamId: streamRef.id,
      noteId: ref.id,
      createdOn: createdOn,
      userId: payload.userId,
    });
  } else if (payload.snippet) {
    const ref = await addNestedStreamItem(streamRef, SNIPPET_COLLECTION, {
      ...payload.snippet,
      createdOn: createdOn,
    });
    await db.collection(STREAM_SNIPPETS_COLLECTION).add({
      streamId: streamRef.id,
      snippetId: ref.id,
      createdOn: createdOn,
      userId: payload.userId,
    });
  }
};

export const getStream = async (streamId: string) => {
  const result = <QueryResult>{};
  try {
    const docRef = db.collection(STREAMS_COLLECTION).doc(streamId);
    const doc = await docRef.get();
    const stream = { id: doc.id, ...doc.data() } as StreamResult;

    const images = (await getStreamItems(streamId, "images")) as StreamItem[];
    const snippets = (await getStreamItems(
      streamId,
      "snippets"
    )) as StreamItem[];
    const links = (await getStreamItems(streamId, "links")) as StreamItem[];
    const notes = (await getStreamItems(streamId, "notes")) as StreamItem[];

    const items: StreamItem[] = [...images, ...snippets, ...links, ...notes];
    const sortedItems = _.orderBy(items, "createdOn", "desc");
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

export const getStreamInfo = async (streamId: string) => {
  const result = <QueryResult>{};
  try {
    const doc = await db.collection(STREAMS_COLLECTION).doc(streamId).get();
    result.data = { id: doc.id, ...doc.data() };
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

export const getStreams = async (
  userId: string,
  limit?: number,
  offset: number = 0
) => {
  const result = <QueryResult>{};
  try {
    const query = db
      .collection(STREAMS_COLLECTION)
      .where("userId", "==", userId)
      .orderBy("updatedOn", "desc")
      .offset(offset);

    if (limit) query.limit(limit);

    const snapshot = await query.get();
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

async function getStreamItems(
  streamId: string,
  collection: NestedSummonCollections,
  afterDate?: number
) {
  const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);
  const nestedItemsQuery = streamRef.collection(collection);
  if (afterDate) nestedItemsQuery.where("createdOn", ">", afterDate);
  return (await nestedItemsQuery.get()).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: itemTypeFromCollection(collection),
  }));
}

function itemTypeFromCollection(
  collection: NestedSummonCollections
): StreamItemType {
  if (collection === "links") return LINK;
  else if (collection === "images") return IMAGE;
  else if (collection === "snippets") return SNIPPET;
  else if (collection === "notes") return NOTE;
  else throw new Error("Stream item type is not supported");
}

function collectionFromItemType(
  itemType: StreamItemType
): NestedSummonCollections {
  if (itemType === "LINK") return "links";
  else if (itemType === "IMAGE") return "images";
  else if (itemType === "SNIPPET") return "snippets";
  else if (itemType === "NOTE") return "notes";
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
    await deleteAllStreamItems(streamId);
    await db.collection(STREAMS_COLLECTION).doc(streamId).delete();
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
    itemType: LINK,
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
        case LINK:
          batch.delete(streamRef.collection(LINK_COLLECTION).doc(item.id));
          break;
        case IMAGE:
          batch.delete(streamRef.collection(IMAGE_COLLECTION).doc(item.id));
          break;
        case SNIPPET:
          batch.delete(streamRef.collection(SNIPPET_COLLECTION).doc(item.id));
          break;
        case NOTE:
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

const deleteAllStreamItems = async (streamId: string) => {
  const batch = db.batch();
  const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);

  await deleteStreamCollection(streamRef, batch, IMAGE_COLLECTION);
  await deleteStreamCollection(streamRef, batch, SNIPPET_COLLECTION);
  await deleteStreamCollection(streamRef, batch, LINK_COLLECTION);
  await deleteStreamCollection(streamRef, batch, NOTES_COLLECTION);

  await batch.commit();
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

async function deleteStreamCollection(
  streamRef: DocumentReference<FirebaseFirestore.DocumentData>,
  batch: FirebaseFirestore.WriteBatch,
  collection: NestedSummonCollections
) {
  (await streamRef.collection(collection).get()).docs.forEach((doc) =>
    batch.delete(doc.ref)
  );
}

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
    description: payload.description,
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

export async function publishStream(streamId: string, userId: string) {
  const result = <QueryResult>{};

  try {
    const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);
    const streamDoc = await streamRef.get();

    if (!streamDoc.exists) {
      result.errorCode = 404;
      return result;
    }

    const stream = streamDoc.data() as Stream;
    if (stream.userId !== userId) {
      result.errorCode = 403;
      return result;
    }

    const uuid = uuidv4();
    const doc = db.collection("published_streams").doc(uuid);

    await doc.set({
      streamId: streamId,
      publishedOn: Timestamp.now().toMillis(),
      userId: userId,
    });

    await streamRef.update({
      published: true,
      publishedOn: Timestamp.now().toMillis(),
      publishedUuid: uuid,
    });

    result.data = {
      publishedUuid: uuid,
    };
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }
  return result;
}

export async function unpublishStream(streamId: string, userId: string) {
  const result = <QueryResult>{};

  try {
    const stream = (await getStreamInfo(streamId)).data as Stream;

    if (stream.userId !== userId) {
      result.errorCode = 403;
      return result;
    }

    await db
      .collection(PUBLISHED_STREAMS_COLLECTION)
      .doc(stream.publishedUuid!)
      .delete();
    await db.collection(STREAMS_COLLECTION).doc(streamId).update({
      published: false,
      publishedOn: FieldValue.delete(),
      publishedUuid: FieldValue.delete(),
    });
    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }
  return result;
}

export async function getPublishedPagedStreamItems(
  uuid: string,
  pageNumber = 1
) {
  const publishedStream = await validateIfDocExists(
    PUBLISHED_STREAMS_COLLECTION,
    uuid
  );

  const streamId = publishedStream.streamId;
  return await getPagedStreamItems(streamId, pageNumber);
}

export async function getPagedStreamItems(
  streamId: string,
  pageNumber = 1,
  userId?: string
) {
  const stream: Stream = await validateIfDocExists(
    STREAMS_COLLECTION,
    streamId,
    userId
  );

  try {
    const { id, ...rest } = stream;

    const before =
      pageNumber === 1
        ? Timestamp.now().toMillis()
        : dayjs()
            .subtract(pageNumber - 1, "w")
            .valueOf();
    const after = dayjs().subtract(pageNumber, "w").valueOf();
    const { items, nextPageExists } = await getDateWiseStreamItems(
      streamId,
      before,
      after
    );

    return {
      ...rest,
      items: items,
      nextPage: nextPageExists ? pageNumber + 1 : null,
    } as StreamResult;
  } catch (error) {
    console.log(error);
    throw new SummonError("Failed while getting public stream items", 500);
  }
}

async function getDateWiseStreamItems(
  streamId: string,
  beforeTimestamp: number,
  afterTimestamp: number
) {
  const linksRef = db
    .collection(STREAMS_COLLECTION)
    .doc(streamId)
    .collection(LINK_COLLECTION);

  const links = (
    await linksRef
      .where("createdOn", "<=", beforeTimestamp)
      .where("createdOn", ">=", afterTimestamp)
      .get()
  ).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: LINK,
  })) as unknown as StreamLink[];

  const imagesRef = db
    .collection(STREAMS_COLLECTION)
    .doc(streamId)
    .collection(IMAGE_COLLECTION);

  const images = (
    await imagesRef
      .where("createdOn", "<=", beforeTimestamp)
      .where("createdOn", ">=", afterTimestamp)
      .get()
  ).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: IMAGE,
  })) as unknown as StreamImage[];

  const snippetsRef = db
    .collection(STREAMS_COLLECTION)
    .doc(streamId)
    .collection(SNIPPET_COLLECTION);

  const snippets = (
    await snippetsRef
      .where("createdOn", "<=", beforeTimestamp)
      .where("createdOn", ">=", afterTimestamp)
      .get()
  ).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: SNIPPET,
  })) as unknown as StreamSnippet[];

  const notesRef = db
    .collection(STREAMS_COLLECTION)
    .doc(streamId)
    .collection(NOTES_COLLECTION);

  const notes = (
    await notesRef
      .where("createdOn", "<=", beforeTimestamp)
      .where("createdOn", ">=", afterTimestamp)
      .get()
  ).docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
    type: NOTE,
  })) as unknown as StreamNote[];

  const streamItems = [
    ...links,
    ...images,
    ...snippets,
    ...notes,
  ] as unknown as StreamItem[];

  const nextPageExists =
    (await isNextPageExists(linksRef, beforeTimestamp)) ||
    (await isNextPageExists(imagesRef, beforeTimestamp)) ||
    (await isNextPageExists(snippetsRef, beforeTimestamp)) ||
    (await isNextPageExists(notesRef, beforeTimestamp));

  return {
    items: _.orderBy(streamItems, ["createdOn"], "desc"),
    nextPageExists: nextPageExists,
  };
}

export const isNextPageExists = async (
  nestedCollectionRef: CollectionReference,
  afterTimestamp: number
) => {
  const count = (
    await nestedCollectionRef
      .where(CREATED_ON, "<", afterTimestamp)
      .count()
      .get()
  ).data().count;
  return count > 0;
};

export const updateNote = async (
  streamId: string,
  itemId: string,
  payload: any
) => {
  const result = <QueryResult>{};
  try {
    const itemType = payload.itemType;
    const note = payload.note;
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(collectionFromItemType(itemType))
      .doc(itemId)
      .update({ note: note });

    result.successCode = 200;
  } catch (error) {
    console.log(error);
    result.errorCode = 500;
  }
  return result;
};
