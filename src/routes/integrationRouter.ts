import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import {
  deleteIntegration,
  getGoogleOAuth2Url,
  getIntegrationDetails,
  saveGoogleDriveIntegration,
} from "../services/integrationService";
import { IntegrationTypeSchema } from "../validation/commonSchema";

const router: Router = express.Router();

router.get(
  "/google/authurl",
  asyncHandler(async (req: Request, res: Response) => {
    res.json(getGoogleOAuth2Url(req.body.userId));
  })
);

router.get(
  "/google/oauth2callback",
  asyncHandler(async (req: Request, res: Response) => {
    await saveGoogleDriveIntegration(req);
    res.redirect(`${process.env.WEB_APP_BASE}/settings/gdrive`);
  })
);

router.get(
  "/:integration",
  asyncHandler(async (req: Request, res: Response) => {
    const integration = IntegrationTypeSchema.parse(req.params.integration);
    const result = await getIntegrationDetails(integration, req.body.userId);
    res.json(result);
  })
);

router.delete(
  "/:integration",
  asyncHandler(async (req: Request, res: Response) => {
    const integration = IntegrationTypeSchema.parse(req.params.integration);
    await deleteIntegration(integration, req.body.userId);
    res.sendStatus(200);
  })
);

export default router;
