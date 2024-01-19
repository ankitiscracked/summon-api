import { Markup, Telegraf, session } from "telegraf";
import { message } from "telegraf/filters";
import { GenericOption, SummonTelegramContext } from "../types/commonTypes";
import { isUrl } from "../utils/appUtils";
import {
  getStreamOptions,
  saveStream,
  updateStream,
} from "../services/streamsService";
import { StreamOptions } from "stream";
import { db } from "../database/firebase";
import { LINK, STREAMS_COLLECTION } from "../utils/constants";
import { Message } from "telegraf/typings/core/types/typegram";
import _ from "lodash";

const bot = new Telegraf<SummonTelegramContext>(
  "6748061296:AAF-634BATPy78fG7rMcjC7_a90681Zd648"
);

bot.telegram.setWebhook(
  "https://d4ac-2401-4900-1cb8-99cb-9902-1d11-9a5f-f311.ngrok-free.app/bot"
);

bot.use(session());

bot.start((ctx) => {
  console.log("voila");
  ctx.reply("Hola, welcome to my bot!");
});

bot.on("inline_query", async (ctx) => {
  console.log(ctx.update);
  const streamOptions = (
    await getStreamOptions(
      "0KxrM9kDc0QNlS5hoLPNUqw9Ytp1",
      ctx.update.inline_query.query
    )
  ).data as GenericOption[];
  const results = streamOptions.map((opt) => ({
    type: "article",
    id: opt.id,
    title: opt.value,
    input_message_content: {
      message_text: `Item added to stream ${opt.value}`,
    },
  })) as any;

  // Send the results to the user
  await ctx.answerInlineQuery(results);
});

bot.on("chosen_inline_result", async (ctx) => {
  console.log("running in inline qurey handler");
  console.log(ctx.update);
  const item = await db
    .collection("recentBotItems")
    .doc(String(ctx.update.chosen_inline_result.from.id))
    .get();
  if (item.exists) {
    const message = item.data() as Message.TextMessage & { itemType: string };
    await updateStream(ctx.update.chosen_inline_result.result_id, {
      link: { url: message.text },
      userId: "0KxrM9kDc0QNlS5hoLPNUqw9Ytp1",
      streamId: ctx.update.chosen_inline_result.result_id,
    });
  }
});

bot.action("callback_link", async (ctx) => {
  console.log(ctx.update);
  await db
    .collection("recentBotItems")
    .doc(String(ctx.update.callback_query.from.id))
    .update({ itemType: LINK });
  ctx.reply(
    "Type @try_summon_bot to choose a stream for this item",
    Markup.removeKeyboard()
  );
  await ctx.telegram.deleteMessage(
    ctx.chat?.id as any,
    ctx.update.callback_query.message?.message_id as any
  );

  addToFallbackStreamOnTimeout(ctx);
});

bot.action("callback_image", (ctx) => {
  ctx.reply("You said it's an image", Markup.removeKeyboard());

  ctx.telegram.editMessageReplyMarkup;
});

bot.on(message("text"), async (ctx) => {
  console.log("running in text handler");
  if (isUrl(ctx.message.text)) {
    await db
      .collection("recentBotItems")
      .doc(String(ctx.from.id))
      .set(ctx.update.message);

    const butttons = [
      [Markup.button.callback("This is a link", "callback_link")],
      [Markup.button.callback("This is an image", "callback_image")],
    ];
    const keyboard = Markup.inlineKeyboard(butttons);

    await ctx.reply("What kind of link is this?", keyboard);
  }
});

function addToFallbackStreamOnTimeout(ctx) {
  setTimeout(async () => {
    console.log("Adding to Backyard stream if the item is still there");
    const itemRef = db
      .collection("recentBotItems")
      .doc(String(ctx.update.callback_query.from.id));

    const item = await itemRef.get();
    if (item.exists) {
      const message = item.data() as Message.TextMessage;

      const snapDocs = (
        await db
          .collection(STREAMS_COLLECTION)
          .where("title", "==", "Backyard")
          .get()
      ).docs;

      if (!_.isEmpty(snapDocs)) {
        const stream = snapDocs[0];
        updateStream(stream.id, {
          link: { url: message.text },
          userId: "0KxrM9kDc0QNlS5hoLPNUqw9Ytp1",
          streamId: stream.id,
        });
      } else {
        saveStream({
          title: "Backyard",
          link: { url: message.text },
          userId: "0KxrM9kDc0QNlS5hoLPNUqw9Ytp1",
        });
      }

      await itemRef.delete();
    }
  }, 120000);
}

export const telegramBot = bot;
