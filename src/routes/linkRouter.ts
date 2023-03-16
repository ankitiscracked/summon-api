import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  getTimeGroupedLinks,
  saveStandaloneLink,
} from "../services/linkService";
import { LINK } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { sendResponse } from "../utils/routerUtils";
import {
  GetSchema,
  LinkSchema,
  validateRequest,
} from "../validation/validation";
const router: Router = express.Router();

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(GetSchema, req.query, res);

    try {
      const result = await Promise.all([
        getPins(LINK, 10, req.body.userId),
        getTimeGroupedLinks(
          parseInt(req.query.count as any),
          parseInt(req.query.offset as any),
          req.body.userId
        ),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timeGroupedLinks: result[1].data,
      };
      res.status(200).json(homePageLinks);
    } catch (error) {
      res.status(500).send(INTERNAL_SERVER_ERROR);
    }
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(LinkSchema, req.body, res);
    const payload = req.body;
    const result = await saveStandaloneLink(payload);
    sendResponse(result, res);
  })
);

export default router;
