import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import { createSession } from "../services/sessionService";
import { sendResponse } from "../utils/routerUtils";

const router: Router = express.Router();

router.get("/", (req: Request, res: Response) => {});

router.get("/:linkId", (req: Request, res: Response) => {});

router.get("/hello", (req: Request, res: Response) => {
  res.send({ hello: "world" });
});

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await Promise.all([getPins("SESSION", 10)]);
      const homePageLinks = {
        pinned: result[0].data,
      };
      res.status(200).send(homePageLinks);
    } catch (error) {
      console.log(error);
    }
  })
);

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: validate request
    const payload = req.body;
    const result = await createSession(payload);

    sendResponse(result, res);
  })
);

router.post("/:linkId", (req: Request, res: Response) => {});

export default router;
