import {
  DocumentReference,
  QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import { db } from "../database/firebase";
import {
  ItemAction,
  ItemType,
  NestedLink,
  NestedSummonCollections,
  SummonCollections,
} from "../types/commonTypes";
import { Link } from "../types/linkTypes";
import { LINK_COLLECTION, STREAMS_COLLECTION } from "./constants";
import { logger } from "../logger";

export const getTotalSecondsSaved = (
  itemActions: Array<QueryDocumentSnapshot<ItemAction>>,
  itemType: ItemType
) => {
  let totalSeconds = 0;
  let result = "0 seconds";

  if (itemType === "LINK") {
    itemActions.forEach((doc) => {
      const action = doc.data() as ItemAction;
      if (action.appComponent === "COMMAD_BAR") {
        totalSeconds += 30;
      }

      if (
        action.appComponent === "RECENTS_TAB" ||
        action.appComponent === "LINKS_TAB" ||
        action.appComponent === "INBOX_TAB"
      ) {
        totalSeconds += 20;
      }

      if (action.appComponent === "ADVANCED_SEARCH") {
        totalSeconds += 10;
      }
    });
  }

  if (itemType === "SESSION") {
    totalSeconds = 60 * itemActions.length;
  }

  result = `${totalSeconds} seconds`;
  if (totalSeconds > 60) result = `${Math.floor(totalSeconds / 60)} Minutes`;
  if (totalSeconds > 3600) result = `${Math.floor(totalSeconds / 3600)} Hours`;
  return result;
};

export async function addStandloneLinksToCollection(
  linkIds: string[],
  collection: SummonCollections,
  itemRef: DocumentReference<FirebaseFirestore.DocumentData>
) {
  return await db.runTransaction(async (t) => {
    const existingLinks = (
      await Promise.all(
        linkIds!.map((id) => db.collection(LINK_COLLECTION).doc(id).get())
      )
    ).map((doc) => doc.data()) as Link[];

    const nestedLinks = getNestedLinksFromStandaloneLinks(
      existingLinks,
      collection === STREAMS_COLLECTION ? "STREAM_LINK" : "LINKMIX_LINK"
    );

    const nestedLinksRef = itemRef.collection(LINK_COLLECTION);

    const batch = db.batch();

    // add existing links to the stream
    const nesetedLinkRefs = linkIds?.map((id) => nestedLinksRef.doc());

    nesetedLinkRefs.map((docRef, i) => batch.set(docRef, nestedLinks[i]));

    // delete the existing link
    linkIds?.map((id) => batch.delete(db.collection(LINK_COLLECTION).doc(id)));

    await batch.commit();

    return nesetedLinkRefs;
  });
}

function getNestedLinksFromStandaloneLinks(
  standaloneLinks: Link[],
  itemType: ItemType
): NestedLink[] {
  return standaloneLinks.map((link) => {
    delete link.topic;
    delete link.tags;

    return {
      ...link,
      createdOn: Timestamp.now().toMillis(),
      itemType: itemType,
    };
  });
}

export async function deleteNestedCollection(
  parentRef: DocumentReference<FirebaseFirestore.DocumentData>,
  batch: FirebaseFirestore.WriteBatch,
  nestedCollection: NestedSummonCollections
) {
  (await parentRef.collection(nestedCollection).listDocuments()).forEach(
    (doc) => batch.delete(doc)
  );
}

export const getNestedCollectionData = async (
  parentRef: DocumentReference<FirebaseFirestore.DocumentData>,
  nestedCollectionName: NestedSummonCollections
) => {
  return (await parentRef.collection(nestedCollectionName).get()).docs.map(
    (doc) => doc.data()
  );
};

export const isUrl = (text: string) => {
  try {
    new URL(text);
    return true;
  } catch (error) {
    return false;
  }
};

export class SummonError extends Error {
  statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const validateIfDocExists = async (
  collection: SummonCollections,
  docId: string,
  userId?: string
) => {
  const snapshot = await db.collection(collection).doc(docId).get();
  const itemName = collection.toLocaleLowerCase().split("_").join(" ");

  if (!snapshot.exists) {
    throw new SummonError(`A ${itemName} with id ${docId} doesn't exist`, 404);
  }

  const doc = snapshot.data()!;

  if (userId && doc.userId !== userId) {
    throw new SummonError("You are not allowed to access this resource", 403);
  }
  return { id: snapshot.id, ...doc } as any;
};

export const logAndRethrowError = (
  error: any,
  message: string,
  loggerArgs?: any[]
) => {
  logger.error(error, message, loggerArgs);
  throw new SummonError(message);
};
