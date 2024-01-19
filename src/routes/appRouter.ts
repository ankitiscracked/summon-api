import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Timestamp } from "firebase-admin/firestore";

import {
  addItemsToInbox,
  addTelegramUser,
  addToInbox,
  deleteTelegramUser,
  getInboxItems,
  getPins,
  getTelegramUser,
  pinItem,
  removeFromInbox,
  removeItemsFromInbox,
  unPinItem,
} from "../services/appService";
import { getLinkBundle, getLinkBundles } from "../services/linkService";
import {
  getAllTagsByAlphabets,
  getTagOptions,
  getTags,
  getTopTags,
} from "../services/tagService";
import {
  getAllTopicsByAlphabets,
  getTopTopics,
  getTopicOptions,
  getTopics,
} from "../services/topicService";
import { QueryResult } from "../types/apiTypes";
import { DeletePinItem, ItemType, PinItem } from "../types/commonTypes";
import { InboxItem, InboxPayload } from "../types/inboxTypes";
import { sendResponse } from "../utils/apiUtils";
import { LINK } from "../utils/constants";
import {
  BulkInboxSchema,
  GetSchema,
  InboxSchema,
  PinSchema,
  StringLengthSchema,
  validateRequest,
} from "../validation/apiSchema";

const router: Router = express.Router();

router.post(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(InboxSchema, req.body, req, res);
    const inboxObject = req.body as InboxItem;
    inboxObject.addedOn = Timestamp.now().toMillis();
    const result = await addToInbox(inboxObject);
    sendResponse(result, res);
  })
);

router.post(
  "/inbox/bulk",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(BulkInboxSchema, req.body, req, res);
    const payload = req.body.items as InboxPayload[];
    const items = payload.map((p) => ({
      ...p,
      addedOn: Timestamp.now().toMillis(),
    }));
    const result = await addItemsToInbox(items, req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(GetSchema, req.query, req, res);
    const offset = req.query.offset as any;
    const count = req.query.count as any;
    const userId = req.body.userId;
    const result = await getInboxItems(
      parseInt(offset),
      parseInt(count),
      userId
    );
    sendResponse(result, res);
  })
);

router.delete(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(StringLengthSchema(25), req.query.itemId, req, res);
    const itemId = req.query.itemId as string;
    const result = await removeFromInbox(itemId);
    sendResponse(result, res);
  })
);

router.delete(
  "/inbox/bulk",
  asyncHandler(async (req: Request, res: Response) => {
    // await validateRequest(BulkInboxItemIdsSchema, req.body.itemIds, res);
    const result = await removeItemsFromInbox(req.body.itemIds as string[]);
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

router.get(
  "/tags/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTagsByAlphabets(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/topics/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTopicsByAlphabets(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const itemType = req.query.itemType as any;
    const count = req.query.count as any;
    const result = await getPins(itemType, count, req.body.userId);
    sendResponse(result, res);
  })
);

router.post(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(PinSchema, req.body, req, res);
    const payload = req.body as PinItem;
    const result = await pinItem(payload);

    sendResponse(
      result,
      res,
      `${payload.itemType === LINK ? "Link" : "Session"} has been pinned.`
    );
  })
);

router.delete(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(PinSchema, req.query, req, res);
    const payload: DeletePinItem = {
      pinId: req.query.itemId as string,
      type: req.query.itemType as ItemType,
      userId: req.body.userId,
    };
    const result = await unPinItem(payload);

    sendResponse(
      result,
      res,
      `${payload.type === LINK ? "Link" : "Session"} has been pinned.`
    );
  })
);

router.get(
  "/topics",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    let result: QueryResult;
    if (!query) {
      result = await getTopics(req.body.userId);
    } else {
      result = await getTopicOptions(req.body.userId, query);
    }
    sendResponse(result, res);
  })
);

router.get(
  "/tags",
  asyncHandler(async (req: Request, res: Response) => {
    const query = req.query.query as any;
    let result: QueryResult;
    if (!query) {
      result = await getTags(req.body.userId);
    } else {
      result = await getTagOptions(req.body.userId, query);
    }
    sendResponse(result, res);
  })
);

router.get(
  "/topics/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTopics(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/tags/top",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTopTags(req.body.userId);
    sendResponse(result, res);
  })
);

router.get(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getTelegramUser(req.body.userId);
    sendResponse(result, res);
  })
);

router.post(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await addTelegramUser(req.body);
    sendResponse(result, res);
  })
);

router.delete(
  "/telegram_users",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await deleteTelegramUser(req.body.userId);
    sendResponse(result, res);
  })
);

export default router;
