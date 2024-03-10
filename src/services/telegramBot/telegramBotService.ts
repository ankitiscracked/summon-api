import { conversations, createConversation } from "@grammyjs/conversations";
import { error } from "console";
import { Bot, session } from "grammy";
import _ from "lodash";
import { db } from "../../database/firebase";
import { SummonContext } from "../../types/commonTypes";
import { STREAMS_COLLECTION, TRY_SUMMON_BOT } from "../../utils/constants";
import { saveStream } from "../streamsService";
import {
  handleForwardedMessageInput,
  handleImageInput,
  handleLinkInput,
  handleTextInput,
} from "./botUtils";
import { registerLinkCommandHandlers } from "./commands/linkCommandHandlers";
import {
  handleCreateLinkmix,
  registerLinkmixCommandHandlers,
} from "./commands/linkmixCommandHandlers";
import {
  handleCreateStream,
  registerStreamCommandHandlers,
} from "./commands/streamCommandHandlers";
import {
  verifyGdriveIntegration,
  verifyTelegramUser,
} from "../../middlewares/authMiddlewares";

const bot = new Bot<SummonContext>(process.env.TELEGRAM_BOT_TOKEN!);
bot.api.setWebhook(process.env.TELEGRAM_BOT_WEBHOOK_URL!);

// register middlewares
bot.use(verifyTelegramUser);
bot.use(verifyGdriveIntegration);
bot.use(
  session({
    initial() {
      return {};
    },
  })
);

bot.use(conversations());

bot.use(createConversation(handleLinkInput));
bot.use(createConversation(handleTextInput));
bot.use(createConversation(handleCreateStream));
bot.use(createConversation(handleCreateLinkmix));
bot.use(createConversation(handleForwardedMessageInput));
bot.use(createConversation(handleImageInput));

registerLinkCommandHandlers(bot);
registerLinkmixCommandHandlers(bot);
registerStreamCommandHandlers(bot);

bot.catch((err) => {
  console.log("bot error is:\n", error);
});

bot.command("start", (ctx) => {
  ctx.reply(
    "So happy to see you here. Drop web links or text here to save them to Summon"
  );
});

bot.on("message:forward_origin:user", async (ctx) => {
  await ctx.conversation.enter("handleForwardedMessageInput");
});

bot.on("message::url", async (ctx) => {
  await ctx.conversation.enter("handleLinkInput");

  // setTimeout(async () => {
  //   await ctx.conversation.exit("handleLinkInput");
  //   const user = await getTelegramUser(ctx.from.id);
  //   await saveLink({ url: ctx.message.text!, userId: user.userId });
  // }, 120000);
});

bot.on("message:text", async (ctx) => {
  if (
    ctx.update.message.via_bot ||
    ctx.update.message.text.includes(TRY_SUMMON_BOT)
  )
    return;

  await ctx.conversation.enter("handleTextInput");

  // setTimeout(async () => {
  //   await ctx.conversation.exit("handleTextInput");
  //   const user = (await getTelegramUser(ctx.from.id)) as SummonTelegramUser;
  //   const streamId = await getBackyarStreamId(user.userId);
  //   await updateStream(streamId, {
  //     note: {
  //       chunks: ctx.message.text.split("\n"),
  //       ...createdOnAndUpdatedOn(),
  //     },
  //     streamId: streamId,
  //     userId: user.userId,
  //   });
  // }, 120000);
});

bot.on("message:photo", async (ctx) => {
  await ctx.conversation.enter("handleImageInput");
});

// async function getBackyarStreamId(userId: string) {
//   const docs = (
//     await db
//       .collection(STREAMS_COLLECTION)
//       .where("title", "==", "Backyard")
//       .where("userId", "==", userId)
//       .get()
//   ).docs;

//   if (!_.isEmpty(docs)) {
//     return docs[0].id;
//   } else {
//     const saved = await saveStream({
//       title: "Backyard",
//       userId: userId,
//     });
//     return saved.data;
//   }
// }

export default bot;
