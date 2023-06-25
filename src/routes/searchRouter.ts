import express, { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import {
  getFuzzySearchResults,
  getSearchResults,
  getSimpleSearchResults,
} from "../services/searchService";
import { sendResponse } from "../utils/routerUtils";
import { StringLengthSchema, validateRequest } from "../validation/validation";
const router = express.Router();

router.post("/", async (req: Request, res: Response) => {
  const filters = req.body.filters;
  // const result = await getSearchResults(filters);
  const result = await getSimpleSearchResults(filters);
  sendResponse(result, res);
});

router.get(
  "/commandbar",
  asyncHandler(async (req: Request, res: Response) => {
    await validateRequest(StringLengthSchema(50), req.query.query, req, res);
    const searchString = req.query.query as string;
    const result = await getFuzzySearchResults(searchString);
    sendResponse(result, res);
  })
);

export default router;
