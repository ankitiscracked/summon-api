import { google } from "googleapis";
import { URL } from "url";

const oauth2Client = new google.auth.OAuth2(
  "70057988598-ca0crh7dfjp9r7ru47bar2iao6040h30.apps.googleusercontent.com",
  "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",
  "http://localhost:3001/integration/google/oauth2callback"
);
google.options({ auth: oauth2Client });

const scopes = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive.appdata",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export const getGoogleOAuth2Url = () => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: scopes.join(" "),
  });

  return { oauth2Url: authUrl };
};

export const saveGoogleDriveIntegration = async (
  oauth2CallbackRequest: any
) => {
  const searchParams = new URL(
    oauth2CallbackRequest.url,
    process.env.SUMMON_API_BASE
  ).searchParams;


    searchParams.get("code") as string
  );




  return;
};
