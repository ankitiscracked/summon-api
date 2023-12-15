import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  deleteLink,
  getCopiedLinks,
  getLinkMetadata,
  getLinks,
  getPagedLinks,
  getTimeGroupedLinks,
  logLinksCopied,
  saveStandaloneLink,
  updateStandaloneLink,
} from "../services/linkService";
import { LINK } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { sendResponse } from "../utils/routerUtils";
import {
  GetSchema,
  LinkIdsSchema,
  LinkSchema,
  UpdateLinkSchema,
  UrlSchema,
  validateRequest,
} from "../validation/validation";
const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getLinks(req.body.userId);
    sendResponse(result, res);
  })
);

// router.get(
//   "/homepage",
//   asyncHandler(async (req: Request, res: Response) => {
//     validateRequest(GetSchema, req.query, req, res);

//     try {
//       const result = await Promise.all([
//         getPins(LINK, 10, req.body.userId),
//         getTimeGroupedLinks(
//           parseInt(req.query.count as any),
//           parseInt(req.query.offset as any),
//           req.body.userId
//         ),
//       ]);
//       const homePageLinks = {
//         pinned: result[0].data,
//         timeGroupedLinks: result[1].data,
//       };
//       res.status(200).json(homePageLinks);
//     } catch (error) {
//       res.status(500).send(INTERNAL_SERVER_ERROR);
//     }
//   })
// );

router.get(
  "/homepage",
  asyncHandler(async (req: Request, res: Response) => {
    // validateRequest(GetSchema, req.query, req, res);

    try {
      const result = await Promise.all([
        getPins(LINK, 10, req.body.userId),
        getPagedLinks(parseInt(req.query.pageNumber as any), req.body.userId),
      ]);
      const homePageLinks = {
        pinned: result[0].data,
        timed: result[1].data,
        nextPage: result[1].nextPage,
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
    await validateRequest(LinkSchema, req.body, req, res);
    const payload = req.body;
    const result = await saveStandaloneLink(payload);
    sendResponse(result, res);
  })
);

router.put(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(UpdateLinkSchema, req.body, req, res);
    const payload = req.body;
    const result = await updateStandaloneLink(payload);
    sendResponse(result, res);
  })
);

router.get(
  "/metadata",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(UrlSchema, req.query, req, res);
    const result = await getLinkMetadata(req.query.url as string);
    sendResponse(result, res);
  })
);

router.post(
  "/copied",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(LinkIdsSchema, req.body, req, res);
    const result = await logLinksCopied(
      req.body.linkIds as string[],
      req.body.userId
    );
    sendResponse(result, res);
  })
);

router.get(
  "/copied",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getCopiedLinks(req.body.userId);
    sendResponse(result, res);
  })
);

router.delete(
  "/:linkId",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await deleteLink(req.params.linkId);
    sendResponse(result, res);
  })
);

export default router;
