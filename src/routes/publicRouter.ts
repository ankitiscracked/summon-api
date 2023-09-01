import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { sendResponse } from "../utils/routerUtils";
import {
  addEmailToWaitlist,
  emailExistsInWaitlist,
} from "../services/appService";

const router: Router = express.Router();

router.get(
  "/waitlist",
  asyncHandler(async (req: Request, res: Response) => {
    const userEmail = req.query.email as string;
    const result = await emailExistsInWaitlist(userEmail);
    sendResponse(result, res);
  })
);

router.post(
  "/waitlist",
  asyncHandler(async (req: Request, res: Response) => {
    const userEmail = req.body.email as string;
    const result = await addEmailToWaitlist(userEmail);
    sendResponse(result, res);
  })
);

export default router;
