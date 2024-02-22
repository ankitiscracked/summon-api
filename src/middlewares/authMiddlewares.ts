import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import { SummonError } from "../utils/appUtils";
import _ from "lodash";
import { SummonContext } from "../types/commonTypes";
import { db } from "../database/firebase";
import {
  TELEGRAM_USERS_COLLECTION,
  TELEGRAM_USER_ID,
} from "../utils/constants";
import { escapeMarkdown } from "../services/telegramBot/botUtils";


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

export const verifyTelegramUser = async (
  ctx: SummonContext,
  next: Function
) => {
  const telegramUserId = ctx.from?.id;
  const connection = await db
    .collection(TELEGRAM_USERS_COLLECTION)
    .where(TELEGRAM_USER_ID, "==", telegramUserId)
    .get();

  if (connection.empty) {
    await ctx.reply(
      `You haven't connected your telegram account with Summon yet.\n\nGo <a href="https://trysummon.vercel.app/settings/telegram">here</a> to conenct.`,
      {
        parse_mode: "HTML",
      }
    );
    return;
  }

  await next();
};
