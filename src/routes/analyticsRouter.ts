import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { Timestamp } from "firebase-admin/firestore";
import {
  ActionType,
  AppComponent,
  ItemAction,
  ItemActionsQuery,
  ItemType,
  QueryResult,
  TimeRange,
} from "../../types";
import {
  getItemActions,
  getTimeGroupedItemActions,
  recordItemAction,
} from "../services/analyticsService";
import { sendResponse } from "../utils/routerUtils";
import {
  ItemActionSchema,
  ItemActionsQuerySchema,
  validateRequest,
} from "../validation/validation";

const router: Router = express.Router();

router.post(
  "/actions",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(ItemActionSchema, req.body, res);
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
    await validateRequest(ItemActionsQuerySchema, req.query, res);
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

    console.log("result", result.data);

    sendResponse(result, res);
  })
);

export default router;
