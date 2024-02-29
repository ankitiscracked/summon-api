import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import {
  getUserPreferences,
  saveCurrentUser,
  saveUserPreference,
  userExists,
} from "../services/userService";
import { sendResponse } from "../utils/apiUtils";

import { UserPreferencePayload } from "../types/userTypes";
import { UserPreferenceSchema } from "../validation/userSchema";

const router: Router = express.Router();

router.get(
  "/current/exists",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await userExists(req.body.userId);
    res.json(result);
  })
);

router.post(
  "/current",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await saveCurrentUser(req.body.user, req.body.userId);
    res.sendStatus(200);
  })
);

router.get(
  "/preferences",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getUserPreferences(req.body.userId);
    sendResponse(result, res);
  })
);

router.post(
  "/preferences",
  asyncHandler(async (req: Request, res: Response) => {
    UserPreferenceSchema.parseAsync(req.body);
    const result = await saveUserPreference(req.body as UserPreferencePayload);
    sendResponse(result, res);
  })
);

export default router;
