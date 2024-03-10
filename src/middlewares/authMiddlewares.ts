import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import _ from "lodash";
import { db } from "../database/firebase";
import { SummonContext, SummonTelegramUser } from "../types/commonTypes";
import { SummonError } from "../utils/appUtils";
import {
  GDRIVE,
  INTEGRATIONS_COLLECTION,
  TELEGRAM_USERS_COLLECTION,
  TELEGRAM_USER_ID,
} from "../utils/constants";
import { getTelegramUser } from "../services/telegramBot/botUtils";


  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.path === "/integration/google/oauth2callback") return next();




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

export const verifyGdriveIntegration = async (
  ctx: SummonContext,
  next: Function
) => {
  const telegramUserId = ctx.from!.id;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  if (ctx.message?.photo) {
    const gdriveIntegration = (
      await db
        .collection(INTEGRATIONS_COLLECTION)
        .doc(telegramUser.userId)
        .get()
    ).data();

    if (_.isEmpty(gdriveIntegration) || _.isEmpty(gdriveIntegration[GDRIVE])) {
      await ctx.reply(
        `You haven't connected your Google Drive with Summon yet.\n\nGo <a href="https://trysummon.vercel.app/settings/gdrive">here</a> to connect.`,
        {
          parse_mode: "HTML",
        }
      );
      return;
    }
  }

  await next();
};
