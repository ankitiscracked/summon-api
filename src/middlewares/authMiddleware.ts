import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {


  console.log("body: ", req.body);


    res.status(200).json({ data: "Unauthorized access" });
  }
  getAuth()




      if (uid) next();
    })
    .catch((error) => {
      res
        .status(200)

    });
};
