import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { sendResponse } from "../utils/apiUtils";
import {
  addEmailToWaitlist,
  emailExistsInWaitlist,
} from "../services/appService";
import { getPagedStreamItems } from "../services/streamsService";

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

router.get(
  "/streams/:uuid",
  asyncHandler(async (req: Request, res: Response) => {
    const uuid = req.params.uuid as string;
    const pageNumber = req.query.pageNumber as string;
    const result = await getPagedStreamItems(uuid, parseInt(pageNumber));
    sendResponse(result, res);
  })
);

export default router;
