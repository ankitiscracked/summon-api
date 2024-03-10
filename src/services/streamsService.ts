import {
  CollectionReference,
  DocumentReference,
  FieldValue,
  OrderByDirection,
  Timestamp,
  Transaction,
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
  UpdateNotePayload,
  UpdateStreamFromExistingItemsPaylaod,
  UpdateStreamPayload,
} from "../types/streamTypes";
import {
  SummonError,
  addStandloneLinksToCollection,
  logAndRethrowError,
  removeNullProperties,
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
  PHOTO_COLLECTION,
  PUBLISHED_STREAMS_COLLECTION,
  SNIPPET,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_IMAGES_COLLECTION,
  STREAM_LINKS_COLLECTION,
  STREAM_LINK_SAVED_EVENT,
  STREAM_NOTES_COLLECTION,
  STREAM_SNIPPETS_COLLECTION,
  TOTAL_ITEMS,
  UPDATED_ON,
  USER_ID,
  getTagColors,
} from "../utils/constants";

export const saveStream = async (payload: SaveStreamPayload) => {
  try {
    const streamRef = await createStreamDoc(payload);

    let backgroundUpdate = <Partial<Stream>>{};

    if (payload.link || payload.image || payload.note || payload.snippet) {
      await addStreamItem(payload, streamRef);

      backgroundUpdate = {
        totalItems: FieldValue.increment(1),
      };
    } else if (payload.linkIds) {
      const savedLinkRefs = await addStandloneLinksToCollection(
        payload.linkIds!,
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
      updatedOn: Timestamp.now().toMillis(),
    };

    streamRef.update(backgroundUpdate);
    return streamRef;
  } catch (error) {
    logAndRethrowError(error, "Failed while save stream. Payload: {} \n", [
      payload,
    ]);
  }
};

export const updateStream = async (
  streamId: string,
  payload: UpdateStreamPayload
) => {
  try {
    const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);

    let backgroundUpdate = <Partial<Stream>>{};

    if (
      payload.link ||
      payload.image ||
      payload.note ||
      payload.snippet ||
      payload.photo
    ) {
      await addStreamItem(payload, streamRef);

      backgroundUpdate = {
        totalItems: FieldValue.increment(1),
      };
    } else if (payload.linkIds) {
      const savedLinkRefs = await addStandloneLinksToCollection(
        payload.linkIds!,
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
  } catch (error) {
    logAndRethrowError(error, "Failed while updating stream. Paylaod:\n {}", [
      payload,
    ]);
  }
};

const addStreamItem = async (
  payload: SaveStreamPayload | UpdateStreamPayload,
  streamRef: DocumentReference
) => {
  console.log("photo payload: ", payload.photo);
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
  } else if (payload.photo) {
    await addNestedStreamItem(streamRef, PHOTO_COLLECTION, {
      ...payload.photo,
      createdOn: createdOn,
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

export const getStreamOptions = async (
  userId: string,
  query = "",
  orderBy: OrderByDirection = "desc"
) => {
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where("title", ">=", query)
      .where("title", "<=", query + "\uf8ff")
      .where(USER_ID, "==", userId)
      .get();
    return snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as Stream))
      .map((stream) => ({
        id: stream.id,
        label: stream.title,
        value: stream.title,
      }));
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch stream options");
  }
};

export const getAllStreamOptionsAscByUpdated = async (userId: string) => {
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where(USER_ID, "==", userId)
      .orderBy(UPDATED_ON, "asc")
      .get();

    return snapshot.docs
      ?.map((doc) => ({ id: doc.id, ...doc.data() } as Stream))
      .map((stream) => ({
        id: stream.id,
        label: stream.title,
        value: stream.title,
      }));
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch stream options");
  }
};

export const getStreams = async (
  userId: string,
  limit?: number,
  offset: number = 0
) => {
  try {
    const query = db
      .collection(STREAMS_COLLECTION)
      .where(USER_ID, "==", userId)
      .orderBy(UPDATED_ON, "desc")
      .offset(offset);

    if (limit) query.limit(limit);

    const snapshot = await query.get();
    const streams = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      itemType: "STREAM",
    }));
    return streams.map(removeNullProperties);
  } catch (error) {
    logAndRethrowError(
      error,
      "Error occured while getting all streams for user id: ",
      [userId]
    );
  }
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
  try {
    const snapshot = await db
      .collection(STREAMS_COLLECTION)
      .where(USER_ID, "==", userId)
      .orderBy("totalItems", "desc")
      .limit(5)
      .get();

    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    logger.error(
      error,
      "Error occured while getting top streams for user id: ",
      userId
    );
  }
};

export const deleteStream = async (streamId: string, userId: string) => {
  await validateIfDocExists(STREAMS_COLLECTION, streamId, userId);
  try {
    await deleteAllStreamItems(streamId);
    await db.collection(STREAMS_COLLECTION).doc(streamId).delete();
  } catch (error) {
    logAndRethrowError(error, "Failed while deleting stream {}", [streamId]);
  }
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
  items: SelectedStreamItem[],
  userId: string
) => {
  await validateIfDocExists(STREAMS_COLLECTION, streamId, userId);
  try {
    await db.runTransaction(async (transaction) => {
      const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);
      items.forEach((item) => {
        switch (item.type) {
          case LINK:
            transaction.delete(
              streamRef.collection(LINK_COLLECTION).doc(item.id)
            );
            break;
          case IMAGE:
            transaction.delete(
              streamRef.collection(IMAGE_COLLECTION).doc(item.id)
            );
            break;
          case SNIPPET:
            transaction.delete(
              streamRef.collection(SNIPPET_COLLECTION).doc(item.id)
            );
            break;
          case NOTE:
            transaction.delete(
              streamRef.collection(NOTES_COLLECTION).doc(item.id)
            );
            break;
          default:
            assertNever(item.type);
        }
      });

      transaction.update(streamRef, {
        [TOTAL_ITEMS]: FieldValue.increment(-items.length),
      });
    });
  } catch (error) {
    logAndRethrowError(error, "Failed while deleting items from the stream");
  }
};

const deleteAllStreamItems = async (streamId: string) => {
  const batch = db.batch();
  const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);

  await batchDeleteNestedStreamCollection(streamRef, batch, IMAGE_COLLECTION);
  await batchDeleteNestedStreamCollection(streamRef, batch, SNIPPET_COLLECTION);
  await batchDeleteNestedStreamCollection(streamRef, batch, LINK_COLLECTION);
  await batchDeleteNestedStreamCollection(streamRef, batch, NOTES_COLLECTION);

  await batch.commit();
};

//todo: check why some links have only the id field in the destination stream
export const saveStreamFromExistingItems = async (
  payload: SaveStreamFromExistingItemsPaylaod
) => {
  try {
    const sourceStreamRef = db
      .collection(STREAMS_COLLECTION)
      .doc(payload.sourceStreamId);

    await db.runTransaction(async (transaction) => {
      const sourceStreamItems = await getStreamItemsByItemIds(
        sourceStreamRef,
        payload.items,
        transaction
      );

      const createdStreamRef = await createStreamDoc(payload, transaction);

      addSelectedItemsToStream(
        payload.items,
        createdStreamRef,
        sourceStreamItems,
        transaction
      );
      transaction.update(createdStreamRef, {
        [TOTAL_ITEMS]: FieldValue.increment(payload.items.length),
        [UPDATED_ON]: Timestamp.now().toMillis(),
      });

      deleteStreamItemsById(sourceStreamRef, payload.items, transaction);
      transaction.update(sourceStreamRef, {
        [TOTAL_ITEMS]: FieldValue.increment(-payload.items.length),
        [UPDATED_ON]: Timestamp.now().toMillis(),
      });
    });
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed while creating stream with existing items. Payload: \n {}",
      [payload]
    );
  }
};

export const updateStreamFromExistingItems = async (
  streamId: string,
  payload: UpdateStreamFromExistingItemsPaylaod
) => {
  try {
    await db.runTransaction(async (transaction) => {
      const sourceStreamRef = db
        .collection(STREAMS_COLLECTION)
        .doc(payload.sourceStreamId);

      const destinationStreamRef = db
        .collection(STREAMS_COLLECTION)
        .doc(streamId);

      const existingItems = await getStreamItemsByItemIds(
        sourceStreamRef,
        payload.items,
        transaction
      );

      addSelectedItemsToStream(
        payload.items,
        destinationStreamRef,
        existingItems,
        transaction
      );
      transaction.update(destinationStreamRef, {
        [TOTAL_ITEMS]: FieldValue.increment(payload.items.length),
        [UPDATED_ON]: Timestamp.now().toMillis(),
      });

      deleteStreamItemsById(sourceStreamRef, payload.items, transaction);
      transaction.update(sourceStreamRef, {
        [TOTAL_ITEMS]: FieldValue.increment(-payload.items.length),
        [UPDATED_ON]: Timestamp.now().toMillis(),
      });
    });
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed while updating stream with existing items"
    );
  }
};

async function batchDeleteNestedStreamCollection(
  streamRef: DocumentReference<FirebaseFirestore.DocumentData>,
  batch: FirebaseFirestore.WriteBatch,
  collection: NestedSummonCollections
) {
  (await streamRef.collection(collection).listDocuments()).forEach((ref) =>
    batch.delete(ref)
  );
}

function addSelectedItemsToStream(
  selectedItems: SelectedStreamItem[],
  createdStreamRef: DocumentReference<FirebaseFirestore.DocumentData>,
  existingItems: any[],
  transaction: Transaction
) {
  selectedItems.forEach(async (item, i) => {
    let docRef: DocumentReference<any>;

    switch (item.type) {
      case LINK:
        docRef = createdStreamRef.collection(LINK_COLLECTION).doc();
        break;
      case IMAGE:
        docRef = createdStreamRef.collection(IMAGE_COLLECTION).doc();
        break;
      case SNIPPET:
        docRef = createdStreamRef.collection(SNIPPET_COLLECTION).doc();
        break;
      case NOTE:
        docRef = createdStreamRef.collection(NOTES_COLLECTION).doc();
        break;
      default:
        assertNever(item.type);
    }

    transaction.create(docRef, existingItems[i]);
  });
}

function deleteStreamItemsById(
  streamRef: DocumentReference,
  itemsPayload: SelectedStreamItem[],
  transaction: Transaction
) {
  itemsPayload.forEach((item) => {
    switch (item.type) {
      case LINK:
        transaction.delete(streamRef.collection(LINK_COLLECTION).doc(item.id));
        break;
      case IMAGE:
        transaction.delete(streamRef.collection(IMAGE_COLLECTION).doc(item.id));
        break;
      case SNIPPET:
        transaction.delete(
          streamRef.collection(SNIPPET_COLLECTION).doc(item.id)
        );
        break;
      case NOTE:
        transaction.delete(streamRef.collection(NOTES_COLLECTION).doc(item.id));
        break;
      default:
        assertNever(item.type);
    }
  });
}

async function getStreamItemsByItemIds(
  streamRef: DocumentReference,
  itemsPayload: SelectedStreamItem[],
  transaction: Transaction
) {
  const existingItems = (
    await Promise.all(
      itemsPayload.map((item) => {
        let promise: Promise<
          FirebaseFirestore.DocumentSnapshot<FirebaseFirestore.DocumentData>
        >;

        switch (item.type) {
          case LINK:
            promise = transaction.get(
              streamRef.collection(LINK_COLLECTION).doc(item.id)
            );
            break;
          case IMAGE:
            promise = transaction.get(
              streamRef.collection(IMAGE_COLLECTION).doc(item.id)
            );
            break;
          case SNIPPET:
            promise = transaction.get(
              streamRef.collection(SNIPPET_COLLECTION).doc(item.id)
            );
            break;
          case NOTE:
            promise = transaction.get(
              streamRef.collection(NOTES_COLLECTION).doc(item.id)
            );
            break;
          default:
            assertNever(item.type);
        }

        return promise;
      })
    )
  ).map((doc) => doc.data());

  return existingItems;
}

async function createStreamDoc(
  payload: SaveStreamPayload | SaveStreamFromExistingItemsPaylaod,
  transaction?: FirebaseFirestore.Transaction
) {
  const { bg, fg } = getTagColors();
  const newStreamRef = db.collection(STREAMS_COLLECTION).doc();

  const data: Stream = {
    title: payload.title,
    description: payload.description,
    bgColor: bg,
    fgColor: fg,
    totalItems: 0,
    createdOn: Timestamp.now().toMillis(),
    userId: payload.userId,
  };

  transaction
    ? transaction.create(newStreamRef, data)
    : await newStreamRef.create(data);

  return newStreamRef;
}

function assertNever(x: never): never {
  throw new Error("Unexpected item type for stream. Should have been never.");
}

export async function publishStream(streamId: string, userId: string) {
  await validateIfDocExists(STREAMS_COLLECTION, streamId, userId);

  try {
    const streamRef = db.collection(STREAMS_COLLECTION).doc(streamId);

    const uuid = uuidv4();
    const docRef = db.collection(PUBLISHED_STREAMS_COLLECTION).doc(uuid);

    const publishedOn = Timestamp.now().toMillis();

    await docRef.set({
      streamId: streamId,
      publishedOn: publishedOn,
      userId: userId,
    });

    await streamRef.update({
      published: true,
      publishedOn: publishedOn,
      publishedUuid: uuid,
    });

    return {
      publishedUuid: uuid,
    };
  } catch (error) {
    logAndRethrowError(error, "Failed to publish stream {}", [streamId]);
  }
}

export async function unpublishStream(streamId: string, userId: string) {
  await validateIfDocExists(STREAMS_COLLECTION, streamId, userId);
  try {
    const stream = (await getStreamInfo(streamId)).data as Stream;

    await db
      .collection(PUBLISHED_STREAMS_COLLECTION)
      .doc(stream.publishedUuid!)
      .delete();

    await db.collection(STREAMS_COLLECTION).doc(streamId).update({
      published: FieldValue.delete(),
      publishedOn: FieldValue.delete(),
      publishedUuid: FieldValue.delete(),
    });
  } catch (error) {
    logAndRethrowError(error, "Failed to unpublish stream {}", [streamId]);
  }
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
  return await getPagedStreamItems(streamId, pageNumber, {
    omittedProperties: ["id", "userId"],
  });
}

export async function getPagedStreamItems(
  streamId: string,
  pageNumber = 1,
  options: { userId?: string; omittedProperties?: string[] }
) {
  const stream: Stream = await validateIfDocExists(
    STREAMS_COLLECTION,
    streamId,
    options.userId
  );

  try {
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

    const result = options.omittedProperties
      ? _.omit(stream, options.omittedProperties)
      : stream;
    return {
      ...result,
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
  payload: UpdateNotePayload,
  userId: string
) => {
  await validateIfDocExists(STREAMS_COLLECTION, streamId, userId);
  try {
    const itemType = payload.itemType;
    const note = payload.note;
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(collectionFromItemType(itemType))
      .doc(itemId)
      .update({ note: note });
  } catch (error) {
    logAndRethrowError(
      error,
      "Failed to update note for stream item. Paylaod:\n",
      [payload]
    );
  }
};

export const getStreamRefByTitle = async (title: string, userId: string) => {
  try {
    let ref = (
      await db.collection(STREAMS_COLLECTION).where("title", "==", title).get()
    ).docs[0]?.ref;

    if (!ref) {
      ref = (await saveStream({ title: "", userId: userId }))!;
    }

    return ref;
  } catch (error) {
    logAndRethrowError(error, "Failed to fetch stream: {}", [title]);
  }
};
