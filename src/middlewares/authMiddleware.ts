import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {




    res.status(403).send("Unauthorized access");
  }
  getAuth()




      if (uid) next();
    })
    .catch((error) => {
      res
        .status(403)

    });
};
