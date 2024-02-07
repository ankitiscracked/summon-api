import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import { SummonError } from "../utils/appUtils";
import _ from "lodash";


  req: Request,
  res: Response,
  next: NextFunction
) => {



    throw new SummonError(

      403
    );
  }




  if (uid) {
    req.body.userId = uid;
    next();
  }
};
