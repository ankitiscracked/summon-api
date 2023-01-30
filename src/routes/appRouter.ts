import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Result } from "express-validator";
import { FieldValue } from "firebase-admin/firestore";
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
import { getAllTagsByAlphabets } from "../services/tagService";
import { getAllTopicsByAlphabets } from "../services/topicService";
import { Timestamp } from "firebase-admin/firestore";

const router: Router = express.Router();

router.post(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    const inboxObject = req.body;
    inboxObject.addedOn = Timestamp.now().toMillis();
    const result = await addToInbox(inboxObject);

    if (result.success) {
      res.status(200).send("Object has been saved.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/inbox",
  asyncHandler(async (req: Request, res: Response) => {
    const offset = req.query.offset as any;
    const count = req.query.count as any;
    const result = await getInboxItems(parseInt(offset), parseInt(count));
    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinkBundles();

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/link_bundles/:id",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundleId = req.params.id;
    const result = await getLinkBundle(linkBundleId);

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.post(
  "/link_bundles",
  asyncHandler(async (req: Request, res: Response) => {
    const linkBundle = req.body as LinkBundle;
    const result = await createLinkBundle(linkBundle);

    if (result.success) {
      res.status(200).send("Link bundle has been created.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/tags/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTagsByAlphabets();

    if (result.success) {
      res.status(200).send(result);
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/topics/grouped",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getAllTopicsByAlphabets();

    if (result.success) {
      res.status(200).send("Link bundle has been created.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.get(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const itemType = req.query.itemType as any;
    const count = req.query.count as any;
    const result = await getPins(itemType, count);
    if (result.success) {
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.post(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as PinItem;
    const result = await pinItem(payload);

    if (result.success) {
      res
        .status(200)
        .send(
          `${payload.type === "LINK" ? "Link" : "Session"} has been pinned.`
        );
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.delete(
  "/pins",
  asyncHandler(async (req: Request, res: Response) => {
    const payload = req.body as DeletePinItem;
    const result = await removePinnedItem(payload);

    if (result.success) {
      res
        .status(200)
        .send(
          `${payload.type === "LINK" ? "Link" : "Session"} has been unpinned.`
        );
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

export default router;
