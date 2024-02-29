import { db } from "../database/firebase";
import { logger } from "../logger";
import { QueryResult } from "../types/apiTypes";
import { UserPreferencePayload } from "../types/userTypes";
import {
  SummonError,
  logAndRethrowError,
  validateIfDocExists,
} from "../utils/appUtils";
import { USER_PREFRENCE_COLLECTION } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/constants";

export const userExists = async (uid: string) => {
  try {
    const snapshot = await db.collection("users").doc(uid).get();
    return { exists: snapshot.exists ? true : false };
  } catch (error) {
    logAndRethrowError(error, "Failed to find user with uid: {} ", [uid]);
  }
};

export const saveCurrentUser = async (user: any, userId: string) => {
  try {
    if (user.uid !== userId)
      throw new SummonError(
        "User payload doesn't belong to the current user",
        403
      );

    const existing = await db.collection("users").doc(userId).get();
    if (existing.exists) throw new SummonError("User already exists", 409);

    const { uid, ...rest } = user;
    await db.collection("users").doc(userId).set(rest);
  } catch (error) {
    logAndRethrowError(error, "Failed to create user with email: {}", [
      user.email,
    ]);
  }
};

export const getUserPreferences = async (userId: string) => {
  const result = <QueryResult>{};

  try {
    const snapshot = await db
      .collection(USER_PREFRENCE_COLLECTION)
      .doc(userId)
      .get();
    result.data = snapshot.data();
    result.successCode = 200;
  } catch (error) {
    logger.error(
      error,
      "Error occurred while fetching preferences for user.",
      userId
    );
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }

  return result;
};

export const saveUserPreference = async (preference: UserPreferencePayload) => {
  const result = <QueryResult>{};

  try {
    const userPreferenceRef = db.collection(USER_PREFRENCE_COLLECTION);
    const snapshot = await userPreferenceRef.doc(preference.userId).get();
    if (snapshot.exists) {
      await userPreferenceRef
        .doc(preference.userId)
        .update({ [preference.name]: preference.value });
    } else {
      await userPreferenceRef
        .doc(preference.userId)
        .set({ [preference.name]: preference.value });
    }
    result.successCode = 200;
  } catch (error) {
    logger.error(error, "Error occurred while saving preferences for user.", {
      userId: preference.userId,
      preference: preference,
    });
    result.errorCode = 500;
    result.errorMessage = INTERNAL_SERVER_ERROR;
  }
  return result;
};
