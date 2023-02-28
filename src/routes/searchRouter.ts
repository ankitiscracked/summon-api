import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import {
  getFuzzySearchResults,
  getSearchResults,
} from "../services/searchService";
import { sendResponse } from "../utils/routerUtils";
import { StringLengthSchema, validateRequest } from "../validation/validation";
const router = express.Router();

router.post("/", async (req: Request, res: Response) => {
  const filters = req.body.filters;
  const result = await getSearchResults(filters);
  sendResponse(result, res);
});

router.post(
  "/commandbar",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(StringLengthSchema(50), req.body.query, res);
    const searchString = req.body.query;
    const result = await getFuzzySearchResults(searchString);
    sendResponse(result, res);
  })
);

export default router;
