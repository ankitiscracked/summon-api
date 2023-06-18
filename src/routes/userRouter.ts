import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { UserPreferencePayload } from "../../types";
import {
  getUserPreferences,
  saveUserPreference,
} from "../services/userService";
import { sendResponse } from "../utils/routerUtils";
import {
  UserPreferenceSchema,
  validateRequest,
} from "../validation/validation";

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
    await validateRequest(UserPreferenceSchema, req.body, req, res);
    const result = await saveUserPreference(req.body as UserPreferencePayload);
    sendResponse(result, res);
  })
);

export default router;
