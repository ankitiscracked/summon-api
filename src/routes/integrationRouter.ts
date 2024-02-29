import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import {
  getGoogleOAuth2Url,
  saveGoogleDriveIntegration,
} from "../services/integrationService";

const router: Router = express.Router();

router.get(
  "/google/authurl",
  asyncHandler(async (req: Request, res: Response) => {
    res.json(getGoogleOAuth2Url());
  })
);

router.get(
  "/google/oauth2callback",
  asyncHandler(async (req: Request, res: Response) => {
    await saveGoogleDriveIntegration(req);
    res.redirect(`${process.env.WEB_APP_BASE}/settings/gdrive`);
  })
);

export default router;
