import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  getTimeGroupedLinks,
  saveStandaloneLink,
} from "../services/linkService";
const router: Router = express.Router();
import dayjs from "dayjs";

router.get("/", (req: Request, res: Response) => {});

router.get(
  "/hello",
  asyncHandler(async (req: Request, res: Response) => {
    res.send(await (await getTimeGroupedLinks(100)).data);
  })
);

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const result = await Promise.all([
        getPins("LINK", 10),
        getTimeGroupedLinks(100),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timeGroupedLinks: result[1].data,
      };
      res.status(200).send(homePageLinks);
    } catch (error) {
      console.log(error);
    }
  })
);

router.get("/:linkId", (req: Request, res: Response) => {});

router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    // todo: validate request
    const payload = req.body;
    const result = await saveStandaloneLink(payload);
    if (result.success) {
      res.status(200).send("Link has been saved.");
    } else {
      res.status(500).send(result.errorMessage);
    }
  })
);

router.post("/:linkId", (req: Request, res: Response) => {});

export default router;
