import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Timestamp } from "firebase-admin/firestore";
import { DeletePinItem, LinkBundle, PinItem } from "../../types";
import {
  addToInbox,
  getInboxItems,
  getPins,
  pinItem,
  removePinnedItem,
} from "../services/appService";
import {
  createLinkBundle,
  getLinkBundle,
  getLinkBundles,
} from "../services/linkService";
import {
  getAllTags,
  getAllTagsByAlphabets,
  getTopTags,
} from "../services/tagService";
import {
  getAllTopics,
  getAllTopicsByAlphabets,
  getTopTopics,
} from "../services/topicService";
import { sendResponse } from "../utils/routerUtils";
import { getInboxSchema, validateRequest } from "../validation/validation";

const router: Router = express.Router();

router.post(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    const inboxObject = req.body;
    inboxObject.addedOn = Timestamp.now().toMillis();
    const result = await addToInbox(inboxObject);
    sendResponse(result, res);
  })
);

router.get(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(getInboxSchema, req, res);
    const offset = req.query.offset as any;
    const count = req.query.count as any;
    const result = await getInboxItems(parseInt(offset), parseInt(count));
    sendResponse(result, res);
  })
);

router.get(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkBundles();
    sendResponse(result, res);
  })
);

router.get(
  "/link_bundles/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundleId = req.params.id;
    const result = await getLinkBundle(linkBundleId);
    sendResponse(result, res);
  })
);

router.post(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundle = req.body as LinkBundle;
    const result = await createLinkBundle(linkBundle);
    sendResponse(result, res);
  })
);

router.get(
  "/tags/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTagsByAlphabets();
    sendResponse(result, res);
  })
);

router.get(
  "/topics/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTopicsByAlphabets();
    sendResponse(result, res);
  })
);

router.get(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const itemType = req.query.itemType as any;
    const count = req.query.count as any;
    const result = await getPins(itemType, count);
    sendResponse(result, res);
  })
);

router.post(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as PinItem;
    const result = await pinItem(payload);

    sendResponse(
      result,
      res,
      `${payload.type === "LINK" ? "Link" : "Session"} has been pinned.`
    );
  })
);

router.delete(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as DeletePinItem;
    const result = await removePinnedItem(payload);

    sendResponse(
      result,
      res,
      `${payload.type === "LINK" ? "Link" : "Session"} has been pinned.`
    );
  })
);

router.get(
  "/topics",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    const result = await getAllTopics(query);
    sendResponse(result, res);
  })
);

router.get(
  "/tags",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTags();
    sendResponse(result, res);
  })
);

router.get(
  "/topics/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTopics();
    sendResponse(result, res);
  })
);

router.get(
  "/tags/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTags();
    sendResponse(result, res);
  })
);

export default router;
