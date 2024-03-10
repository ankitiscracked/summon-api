import _ from "lodash";
import { URL } from "url";
import { db } from "../database/firebase";
import { IntegrationType } from "../types/commonTypes";
import { SummonError, logAndRethrowError } from "../utils/appUtils";
import { oauth2Client, scopes } from "./oauth2Client";
import { google } from "googleapis";
import { FieldValue } from "firebase-admin/firestore";
import {
  GDRIVE,
  INTEGRATIONS_COLLECTION,
  LINK_COLLECTION,
} from "../utils/constants";

export const getGoogleOAuth2Url = (userId: string) => {
  try {
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes.join(" "),
      state: userId,
    });

    return { oauth2Url: authUrl };
  } catch (error) {
    logAndRethrowError(error, "Failed to generate google oauth2 url");
  }
};

export const saveGoogleDriveIntegration = async (
  oauth2CallbackRequest: any
) => {
  const searchParams = new URL(
    oauth2CallbackRequest.url,
    process.env.SUMMON_API_BASE
  ).searchParams;

  if (_.isEmpty(searchParams.get("code"))) {
    throw new SummonError("Authorization code is missing in the request", 400);
  }

  if (_.isEmpty(searchParams.get("state"))) {
    throw new SummonError("Request came from an unknown source", 400);
  }

  try {

      searchParams.get("code") as string
    );



    const userId = searchParams.get("state") as string;
    await db
      .collection(INTEGRATIONS_COLLECTION)
      .doc(userId)

  } catch (error) {
    logAndRethrowError(
      error,
      "Failed to save the Google Drive integration details after the oauth2 callback"
    );
  }
};

export const getIntegrationDetails = async (
  integration: IntegrationType,
  userId: string
) => {
  try {
    const userIntegrations = (
      await db.collection(INTEGRATIONS_COLLECTION).doc(userId).get()
    ).data();

    if (_.isEmpty(userIntegrations) || _.isEmpty(userIntegrations[integration]))
      throw new SummonError("Integration data doesn't exist for user", 404);

    return userIntegrations[integration];
  } catch (error) {
    console.log(error);
    logAndRethrowError(error, "Failed to fetch {} integration details", [
      integration,
    ]);
  }
};

export const deleteIntegration = async (
  integration: IntegrationType,
  userId: string
) => {
  try {
    await db
      .collection("integrations")
      .doc(userId)
      .update({ [integration]: FieldValue.delete() });
  } catch (error) {
    console.log(error);
    logAndRethrowError(error, "Failed to delete integration {}", [integration]);
  }
};


  const drive = google.drive({ version: "v3", auth: oauth2Client });

  const response = await drive.files.list({
    q: `mimeType='application/vnd.google-apps.folder' and name='Summon' and trashed=false`,
    fields: "files(id, name)",
    spaces: "drive",
  });

  if (!_.isEmpty(response.data.files)) {
    return response.data.files![0];
  } else {
    const folderMetadata = {
      name: "Summon",
      mimeType: "application/vnd.google-apps.folder",
    };

    const folder = await drive.files.create({
      requestBody: folderMetadata,
      fields: "id",
    });
    return folder.data;
  }
}
