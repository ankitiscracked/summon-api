import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import { INTERNAL_SERVER_ERROR } from "../utils/errorMessages";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {




    res.status(403).send("Unauthorized access");
  }

  getAuth()




      if (uid) {
        req.body.userId = uid;
        next();
      }
    })
    .catch((error) => {
      console.log(error);
      res.status(500).send(INTERNAL_SERVER_ERROR);
    });
};
