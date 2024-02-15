import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import {
  addEmailToWaitlist,
  emailExistsInWaitlist,
} from "../services/appService";
import { getPublishedPagedStreamItems } from "../services/streamsService";
import { sendResponse } from "../utils/apiUtils";
import { getPublishedPageMixLinks } from "../services/linkMixService";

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

    const result = await getPublishedPagedStreamItems(
      uuid,
      parseInt(pageNumber)
    );
    res.json(result);
  })
);

router.get(
  "/linkmixes/:uuid",
  asyncHandler(async (req: Request, res: Response) => {
    const uuid = req.params.uuid as string;
    const pageNumber = req.query.pageNumber as string;

    const result = await getPublishedPageMixLinks(uuid, parseInt(pageNumber));
    res.json(result);
  })
);

export default router;
