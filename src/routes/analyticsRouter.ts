import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { ItemAction, ItemActionsQuery } from "../../types";
import { getItemActions, recordItemAction } from "../services/analyticsService";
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
    const result = await recordItemAction(action);
    sendResponse(result, res);
  })
);

router.get(
  "/actions",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(ItemActionsQuerySchema, req.body, res);
    const query = req.body as ItemActionsQuery;
    const result = await getItemActions(query);
    sendResponse(result, res);
  })
);
