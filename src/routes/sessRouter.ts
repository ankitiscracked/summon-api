import express, { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getPins } from "../services/appService";
import {
  createSession,
  getPagedSessions,
  getSessions,
  getTimeGroupedSessions,
  updateSession,
} from "../services/sessionService";
import { SESSION } from "../utils/constants";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";
import { sendResponse } from "../utils/routerUtils";
import {
  GetSchema,
  SessionSchema,
  UpdateSessionSchema,
  validateRequest,
} from "../validation/validation";

const router: Router = express.Router();

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const result = await getSessions(req.body.userId);
    sendResponse(result, res);
  })
);

// router.get(
//   "/homepage",
//   asyncHandler(async (req: Request, res: Response) => {
//     validateRequest(GetSchema, req.query, req, res);
//     try {
//       const result = await Promise.all([
//         getPins(SESSION, 10, req.body.userId),
//         getTimeGroupedSessions(
//           parseInt(req.query.count as any),
//           parseInt(req.query.offset as any),
//           req.body.userId
//         ),
//       ]);
//       const homePageLinks = {
//         pinned: result[0].data,
//         timeGroupedSessions: result[1].data,
//       };
//       res.status(200).send(homePageLinks);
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
        getPins(SESSION, 10, req.body.userId),
        getPagedSessions(
          parseInt(req.query.pageNumber as any),
          req.body.userId
        ),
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
    validateRequest(SessionSchema, req.body, req, res);
    const payload = req.body;
    const result = await createSession(payload);

    sendResponse(result, res);
  })
);

router.put(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    validateRequest(UpdateSessionSchema, req.body, req, res);
    const payload = req.body;
    const result = await updateSession(payload);

    sendResponse(result, res);
  })
);

export default router;
