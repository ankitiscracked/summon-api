import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Timestamp } from "firebase-admin/firestore";

import {
  getItemActions,
  getTimeGroupedItemActions,
  recordItemAction,
} from "../services/analyticsService";
import { sendResponse } from "../utils/apiUtils";
import {
  ItemActionSchema,
  ItemActionsQuerySchema,
  validateRequest,
} from "../validation/apiSchema";
import {
  ActionType,
  AppComponent,
  ItemAction,
  ItemActionsQuery,
  ItemType,
  TimeRange,
} from "../types/commonTypes";
import { QueryResult } from "../types/apiTypes";

const router: Router = express.Router();

router.post(
  "/actions",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(ItemActionSchema, req.body, req, res);
    const action = req.body as ItemAction;
    action.createdOn = Timestamp.now().toMillis();
    const result = await recordItemAction(action);
    sendResponse(result, res);
  })
);

router.get(
  "/actions",
  asyncHandler(async (req: Request, res: Response) => {
    let result = <QueryResult>{};
    await validateRequest(ItemActionsQuerySchema, req.query, req, res);
    const query: ItemActionsQuery = {
      itemType: req.query.itemType as ItemType,
      actionType: req.query.actionType as ActionType,
      appComponent: req.query.appComponent as AppComponent,
      timeRange: req.query.timeRange as TimeRange,
      timeRanges: req.query.timeRanges as TimeRange[],
    };

    if (query.timeRanges) {
      result = await getTimeGroupedItemActions(query, req.body.userId);
    } else {
      result = await getItemActions(query, req.body.userId);
    }
    sendResponse(result, res);
  })
);

export default router;
