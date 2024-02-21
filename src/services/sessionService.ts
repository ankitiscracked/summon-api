import { Timestamp } from "firebase-admin/firestore";

import { db } from "../database/firebase";
import { sessionsEmitter } from "../events/events";
import {
  LinkBundle,
  PagedSessions,
  Session,
  SessionLink,
  SessionPaylaod,
  TabGroup,
  UpdateSessionPayload,
} from "../types/sessionTypes";
import {
  deleteNestedCollection,
  logAndRethrowError,
  validateIfDocExists,
} from "../utils/appUtils";
import {
  CREATED_ON,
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
  try {
    const snapshot = await db
      .collection(SESSION_COLLECTION)
      .where(USER_ID, "==", userId)
      .get();

    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    logAndRethrowError(error, "Failed while fetching sessions");
  }
};

const getCreatePayload = (payload: SessionPaylaod) => {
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

  if (payload.description) {
    session.description = payload.description;
  }

  return session;
};

export const saveSession = async (payload: SessionPaylaod) => {
  try {
    const session = getCreatePayload(payload);
    const sessionRef = await db.collection(SESSION_COLLECTION).add(session);

    await addSessionItems(payload, sessionRef);

    sessionsEmitter.emit(SESSION_SAVED_EVENT, {
      id: sessionRef.id,
      ...(await sessionRef.get()).data,
    });

    sessionsEmitter.emit(SESSION_LINK_SAVED_EVENT, sessionRef.id);
  } catch (error) {
    logAndRethrowError(error, "Failed while creating a session");
  }
};

export const updateSession = async (
  payload: UpdateSessionPayload,
  sessionId: string,
  userId: string
) => {
  await validateIfDocExists(SESSION_COLLECTION, sessionId, userId);

  try {
    const session: Partial<Session> = getUpdatePayload(payload);
    await db.collection(SESSION_COLLECTION).doc(sessionId).update(session);
  } catch (error) {
    logAndRethrowError(error, "Failed to update session");
  }
};

export const getPagedSessions = async (pageNumber: number, userId: number) => {
  let result = <PagedSessions>{};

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

    result.sessions = (await Promise.all(
      sessionPromises
    )) as unknown as Session[];

    let nextPage: number | null;

    if (snapshot.size < 20) nextPage = null;
    else if (offset + snapshot.size === totalSessions) nextPage = null;
    else nextPage = pageNumber + 1;

    result.nextPage = nextPage;
  } catch (error) {
    logAndRethrowError(error, "Failed while fetching session with page {}", [
      pageNumber,
    ]);
  }

  return result;
};

function getUpdatePayload(payload: UpdateSessionPayload) {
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

  if (payload.description) session.description = payload.description;
  return session;
}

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

export const deleteSession = async (sessionId: string, userId: string) => {
  await validateIfDocExists(SESSION_COLLECTION, sessionId, userId);
  try {
    const sessionRef = db.collection(SESSION_COLLECTION).doc(sessionId);
    await deleteAllSessionItems(sessionRef);
    await sessionRef.delete();
  } catch (error) {
    logAndRethrowError(error, "Failed to delte session {}", [sessionId]);
  }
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
