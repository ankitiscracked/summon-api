import { Bot } from "grammy";
import {
  SummonContext,
  SummonConversation,
  SummonTelegramUser,
} from "../../../types/commonTypes";
import { LINK_MIX_COLLECTION } from "../../../utils/constants";
import {
  getCurrentOffset,
  getTelegramUser,
  replyWithRecentItemsAndOffset,
} from "../botUtils";
import { LinkMix, SaveLinkMixPayload } from "../../../types/linkMixTypes";
import { saveLinkMix } from "../../linkMixService";

const linkmixesReplyPromise = async (
  ctx: SummonContext,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const mixes = docs.map((doc) => ({ id: doc.id, ...doc.data() })) as LinkMix[];
  const message = mixes
    .map(
      (mix) =>
        `[*${mix.title}*](https://trysummon.vercel.app/linkMixes/${mix.id})\n${mix.totalLinks} links`
    )
    .join("\n\n");

  await ctx.reply(message, {
    parse_mode: "MarkdownV2",
    reply_markup: keyboard,
  });
};

function on_recentlinkmixes(bot: Bot<SummonContext>) {
  bot.command("recentlinkmixes", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      LINK_MIX_COLLECTION,
      linkmixesReplyPromise,
      "linkmixes"
    );
  });
}

function on_linkmixes_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/linkmixes_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      LINK_MIX_COLLECTION,
      linkmixesReplyPromise,
      "linkmixes",
      offset
    );
  });
}

export async function handleCreateLinkmix(
  convo: SummonConversation,
  ctx: SummonContext
) {
  await ctx.reply("Give me the title of this linkmix");

  const titleContext = await convo.waitFor("message:text", (ctx) =>
    ctx.reply("Invalid input")
  );

  await ctx.reply("Now give me a description");
  const descriptionContext = await convo.wait();

  const user = (await getTelegramUser(ctx.from?.id!)) as SummonTelegramUser;
  const payload: SaveLinkMixPayload = {
    title: titleContext.message.text,
    userId: user.userId,
  };

  if (descriptionContext) {
    payload.description = descriptionContext.message?.text;
  }

  await saveLinkMix(payload);
  ctx.reply("Linkmix has been saved");
}

export const registerLinkmixCommandHandlers = (bot: Bot<SummonContext>) => {
  on_recentlinkmixes(bot);

  on_linkmixes_with_offset(bot);

  bot.command("createlinkmix", async (ctx) => {
    await ctx.conversation.enter("handleCreateLinkmix");
  });
};
