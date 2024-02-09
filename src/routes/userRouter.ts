import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import {
  getUserPreferences,
  saveUserPreference,
} from "../services/userService";
import { sendResponse } from "../utils/apiUtils";

import { UserPreferencePayload } from "../types/userTypes";
import { UserPreferenceSchema } from "../validation/userSchema";

const router: Router = express.Router();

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
