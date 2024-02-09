import { Timestamp } from "firebase-admin/firestore";

import { db } from "../database/firebase";
import { sessionsEmitter } from "../events/events";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import {
  LinkBundle,
  Session,
  SessionLink,
  SessionPaylaod,
  TabGroup,
  UpdateSessionPayload,
} from "../types/sessionTypes";
import { deleteNestedCollection } from "../utils/appUtils";
import {
  CREATED_ON,
  INTERNAL_SERVER_ERROR,
  LINK_BUNDLE_COLLECTION,
  LINK_COLLECTION,
  MISC_LINKS_COLLECTION,
  SESSION,
  SESSION_COLLECTION,
  SESSION_LINK_SAVED_EVENT,
  SESSION_SAVED_EVENT,
  TAB_GROUPS_COLLECTION,
  USER_ID,
  getTagColors,
} from "../utils/constants";

export const getSessions = async (userId: string) => {
  let result = <QueryResult>{};
  try {
    const snapshots = await db
      .collection(SESSION_COLLECTION)
      .where("userId", "==", userId)
      .get();
    result.successCode = 200;
    if (!snapshots.empty) {
      result.data = snapshots.docs.map((doc) => doc.data());
    } else {
      result.data = [];
    }
  } catch (err) {
    logger.error(err, "Error occurred while fetching sessions");
    result.errorCode = 500;
    result.errorMessage = "Error occurred while fetching sessions";
  }
  return result;
};

const getSessionFromPayload = (payload: SessionPaylaod) => {
  const sessionColors = getTagColors();
  const session: Session = {
    title: payload.title,
    createdOn: Timestamp.now().toMillis(),
    lastOpenedOn: Timestamp.now().toMillis(),
    openCount: 0,
    itemType: SESSION,
    userId: payload.userId,
    bgColor: sessionColors.bg,
    fgColor: sessionColors.fg,
  };
  if (payload.tags) {
    session.tags = payload.tags.map((tag) => {
      const colors = getTagColors();
      return {
        name: tag,
        bgColor: colors.bg,
        fgColor: colors.fg,
      };
    });
  }

  return session;
};

export const createSession = async (payload: SessionPaylaod) => {
  const result = <QueryResult>{};
  try {
    const session = getSessionFromPayload(payload);
    const sessionRef = await db.collection(SESSION_COLLECTION).add(session);

    await addSessionItems(payload, sessionRef);

    sessionsEmitter.emit(SESSION_SAVED_EVENT, {
      id: sessionRef.id,
      ...(await sessionRef.get()).data,
    });

    sessionsEmitter.emit(SESSION_LINK_SAVED_EVENT, sessionRef.id);
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }

  return result;
};

export const updateSession = async (payload: UpdateSessionPayload) => {
  const result = <QueryResult>{};
  try {
    const session: Partial<Session> = {
      title: payload.title,
    };
    if (payload.tags) {
      session.tags = payload.tags.map((tag) => {
        const colors = getTagColors();

        return {
          name: tag,
          bgColor: colors.bg,
          fgColor: colors.fg,
        };
      });
    }
    await db.collection(SESSION_COLLECTION).doc(payload.id).update(session);
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occured while updating session", payload);
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const getPagedSessions = async (pageNumber: number, userId: number) => {
  const result = <QueryResult>{};
  try {
    const offset = (pageNumber - 1) * 20;
    const totalSessions = (
      await db.collection(SESSION_COLLECTION).count().get()
    ).data().count;

    const snapshot = await db
      .collection(SESSION_COLLECTION)
      .where(USER_ID, "==", userId)
      .limit(20)
      .offset(offset)
      .orderBy(CREATED_ON, "desc")
      .get();

    const sessionPromises = await getSessionsFromSnap(snapshot);
    result.data = (await Promise.all(sessionPromises)) as unknown as Session[];

    if (snapshot.size < 20) result.nextPage = null;
    else if (offset + snapshot.size === totalSessions) result.nextPage = null;
    else result.nextPage = pageNumber + 1;

    result.successCode = 200;
  } catch (error) {
    console.log(error);
  }
  return result;
};

async function getSessionsFromSnap(
  sessionSnap: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>
) {
  return sessionSnap.docs.map(async (doc) => {
    const session = { id: doc.id, ...doc.data() } as Session;

    const tabGroupSnaps = await doc.ref.collection(TAB_GROUPS_COLLECTION).get();
    session.tabGroups = await getTabGroupsFromSnap(tabGroupSnaps);

    const linkBundleSnaps = await doc.ref
      .collection(LINK_BUNDLE_COLLECTION)
      .get();
    session.linkBundles = await getLinkBundlesSnap(linkBundleSnaps);

    const miscLinkSnaps = await doc.ref.collection(MISC_LINKS_COLLECTION).get();
    session.miscLinks = miscLinkSnaps.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as SessionLink[];

    return session;
  });
}

export const deleteSession = async (sessionId: string) => {
  const result = <QueryResult>{};
  try {
    const sessionRef = db.collection(SESSION_COLLECTION).doc(sessionId);
    await deleteAllSessionItems(sessionRef);
    await sessionRef.delete();
    result.successCode = 200;
  } catch (error) {
    result.errorCode = 500;
  }
  return result;
};

const deleteAllSessionItems = async (sessionRef: any) => {
  const batch = db.batch();

  await deleteNestedCollection(sessionRef, batch, TAB_GROUPS_COLLECTION);
  await deleteNestedCollection(sessionRef, batch, LINK_BUNDLE_COLLECTION);
  await deleteNestedCollection(sessionRef, batch, MISC_LINKS_COLLECTION);

  await batch.commit();
};

async function getLinkBundlesSnap(
  linkBundleSnap: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>
) {
  return await Promise.all(
    linkBundleSnap.docs.map(async (doc) => {
      const linkBundle = {
        docId: doc.id,
        ...doc.data(),
      } as LinkBundle;

      const linkSnaps = await doc.ref.collection(LINK_COLLECTION).get();
      linkBundle.links = linkSnaps.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as SessionLink[];

      return linkBundle;
    })
  );
}

async function getTabGroupsFromSnap(
  tabGroupSnap: FirebaseFirestore.QuerySnapshot<FirebaseFirestore.DocumentData>
) {
  return await Promise.all(
    tabGroupSnap.docs.map(async (doc) => {
      const tabGroup = {
        docId: doc.id,
        ...doc.data(),
      } as TabGroup;

      const linksSnaps = await doc.ref.collection(LINK_COLLECTION).get();
      tabGroup.links = linksSnaps.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as SessionLink[];

      return tabGroup;
    })
  );
}

async function addSessionItems(
  payload: SessionPaylaod,
  sessionRef: FirebaseFirestore.DocumentReference<FirebaseFirestore.DocumentData>
) {
  const batch = db.batch();

  if (payload.tabGroups) {
    payload.tabGroups.forEach((group) => {
      const { links, ...rest } = group;
      const groupRef = sessionRef.collection(TAB_GROUPS_COLLECTION).doc();

      batch.set(groupRef, {
        ...rest,
        createdOn: Timestamp.now().toMillis(),
        updatedOn: Timestamp.now().toMillis(),
      });

      links.forEach((link) =>
        batch.set(groupRef.collection(LINK_COLLECTION).doc(), {
          ...link,
          createdOn: Timestamp.now().toMillis(),
          updatedOn: Timestamp.now().toMillis(),
        })
      );
    });
  }

  if (payload.linkBundles) {
    payload.linkBundles.forEach((bundle) => {
      const { links, ...rest } = bundle;
      const bundleRef = sessionRef.collection(LINK_BUNDLE_COLLECTION).doc();

      batch.set(bundleRef, {
        ...rest,
        createdOn: Timestamp.now().toMillis(),
        updatedOn: Timestamp.now().toMillis(),
      });

      links.forEach((link) =>
        batch.set(bundleRef.collection(LINK_COLLECTION).doc(), {
          ...link,
          createdOn: Timestamp.now().toMillis(),
          updatedOn: Timestamp.now().toMillis(),
        })
      );
    });
  }

  if (payload.miscLinks) {
    payload.miscLinks.forEach((link) =>
      batch.set(sessionRef.collection(MISC_LINKS_COLLECTION).doc(), {
        ...link,
        createdOn: Timestamp.now().toMillis(),
        updatedOn: Timestamp.now().toMillis(),
      })
    );
  }

  await batch.commit();
}
