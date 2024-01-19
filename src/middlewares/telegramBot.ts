import { Timestamp } from "firebase-admin/firestore";
import _ from "lodash";
import { Markup, Telegraf, session } from "telegraf";
import { message } from "telegraf/filters";
import { Message } from "telegraf/typings/core/types/typegram";
import { db } from "../database/firebase";
import {
  getAllLinkMixOptions,
  updateLinkMix,
} from "../services/linkMixService";
import { saveLink } from "../services/linkService";
import {
  getStreamOptions,
  saveStream,
  updateStream,
} from "../services/streamsService";
import { GenericOption, SummonTelegramContext } from "../types/commonTypes";
import { UpdateStreamPayload } from "../types/streamTypes";
import { isUrl } from "../utils/appUtils";
import {
  IMAGE,
  LINK,
  NOTE,
  RECENT_BOT_ITEMS_COLLECTION,
  SNIPPET,
  STREAMS_COLLECTION,
} from "../utils/constants";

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

  const telegramUserId = ctx.update.inline_query.from.id;

  const item: any = await getRecentBotItem(telegramUserId);
  const telegramUser: any = await getTelegramUser(telegramUserId);

  let results = [];

  if (item) {
    if (item.saveInto === "LINKMIX") {
      const linkmixOptions = (
        await getAllLinkMixOptions(
          telegramUser.userId,
          ctx.update.inline_query.query
        )
      ).data as GenericOption[];

      results = getInlineQueryResults(linkmixOptions, "LINKMIX");
    } else {
      const streamOptions = (
        await getStreamOptions(
          "0KxrM9kDc0QNlS5hoLPNUqw9Ytp1",
          ctx.update.inline_query.query
        )
      ).data as GenericOption[];

      results = getInlineQueryResults(streamOptions, "STREAM") as any;
    }
  }

  await ctx.answerInlineQuery(results);
});

bot.on("chosen_inline_result", async (ctx) => {
  const telegramUserId = ctx.update.chosen_inline_result.from.id;
  const choosenResultId = ctx.update.chosen_inline_result.result_id;

  const item = await getRecentBotItem(telegramUserId);
  if (item.exists) {
    const message = item.data() as Message.TextMessage & {
      itemType: string;
      saveInto?: string;
    };

    const telegramUser: any = await getTelegramUser(telegramUserId);

    if (message.saveInto === "LINKMIX") {
      const linkmixId = choosenResultId.split("_")[1];

      await updateLinkMix(linkmixId, {
        link: { url: message.text },
        userId: telegramUser.userId,
      });
    } else {
      const streamId = choosenResultId.split("_")[1];

      let payload: UpdateStreamPayload = {
        userId: telegramUser.userId,
        streamId: streamId,
      };

      payload = createPayload(message, payload);
      await updateStream(streamId, payload);
    }

    // delete the temp item
    await db
      .collection(RECENT_BOT_ITEMS_COLLECTION)
      .doc(telegramUser.userId)
      .delete();
  }
});

bot.action("callback_link", async (ctx) => {
  console.log(ctx.update);
  await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(ctx.update.callback_query.from.id))
    .update({ itemType: LINK });

  await replyWithInlineKeyboard(
    ctx,
    [
      ["Save link as standalone", "callback_save_standalone"],
      ["Save link to stream", "callback_save_to_stream"],
      ["Save link to linkmix", "callback_save_to_linkmix"],
    ],
    "Where do you want to save this link?"
  );

  await ctx.telegram.deleteMessage(
    ctx.chat?.id as any,
    ctx.update.callback_query.message?.message_id as any
  );

  //todo: save standalone link after timeout
});

bot.action("callback_image", async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, "itemType", IMAGE);
});

bot.action("callback_snippet", async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, "itemType", SNIPPET);
});

bot.action("callback_note", async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, "itemType", NOTE);
});

bot.action("callback_save_standalone", async (ctx) => {
  const telegramUserId = ctx.update.callback_query.from.id;
  const telegramUser = await getTelegramUser(telegramUserId);

  const message = (await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(telegramUserId))
    .get()) as unknown as Message.TextMessage;

  await saveLink({ url: message.text, userId: telegramUser.userId });
  ctx.reply("Links has been saved");
});

bot.action("callback_save_to_stream", async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, "saveInto", "STREAM");
});

bot.action("callback_save_to_linkmix", async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, "saveInto", "LINKMIX");
});

bot.on(message("text"), async (ctx) => {
  await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(ctx.from.id))
    .set(ctx.update.message);

  if (isUrl(ctx.message.text)) {
    await replyWithInlineKeyboard(
      ctx,
      [
        ["This is a link", "callback_link"],
        ["This is an image link", "callback_image"],
      ],
      "What kind of link is this?"
    );
  } else {
    await replyWithInlineKeyboard(
      ctx,
      [
        ["This is a web snippet", "callback_snippet"],
        ["This is an note", "callback_note"],
      ],
      "What kind of text is this?"
    );
  }
});

function createPayload(
  message: Message.TextMessage & {
    itemType: string;
    saveInto?: string | undefined;
  },
  payload: UpdateStreamPayload
) {
  if (message.itemType === LINK) {
    payload = { ...payload, link: { url: message.text } };
  } else if (message.itemType === IMAGE) {
    payload = {
      ...payload,
      image: {
        url: message.text,
        sourceUrl: message.text,
        createdOn: Timestamp.now().toMillis(),
      },
    };
  } else if (message.itemType === SNIPPET) {
    payload = {
      ...payload,
      snippet: {
        chunks: [message.text],
        createdOn: Timestamp.now().toMillis(),
        sourceUrl: "try_summon_bot",
      },
    };
  } else if (message.itemType === NOTE) {
    payload = {
      ...payload,
      note: {
        chunks: [message.text],
        createdOn: Timestamp.now().toMillis(),
        updatedOn: Timestamp.now().toMillis(),
      },
    };
  }
  return payload;
}

function getInlineQueryResults(
  options: GenericOption[],
  collectionType: "LINKMIX" | "STREAM"
): never[] {
  return options.map((opt) => ({
    type: "article",
    id: `${collectionType}_${opt.id}`,
    title: opt.value,
    input_message_content: {
      message_text: `Item added to ${
        collectionType === "LINKMIX" ? "link mix" : "stream"
      } - ${opt.value}`,
    },
  })) as any;
}

async function getTelegramUser(telegramUserId: number) {
  return (
    await db
      .collection("telegram_users")
      .where("telegramUserId", "==", String(telegramUserId))
      .get()
  ).docs[0].data();
}

async function updateRecentItemAndDeleteReplyMarkup(
  ctx: any,
  key: string,
  value: string,
  replyText?: string
) {
  await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(ctx.update.callback_query.from.id))
    .update({ [key]: value });

  ctx.reply(
    replyText ?? "Type @try_summon_bot to choose a stream for this item",
    Markup.removeKeyboard()
  );

  await ctx.telegram.deleteMessage(
    ctx.chat?.id as any,
    ctx.update.callback_query.message?.message_id as any
  );

  addToFallbackStreamOnTimeout(ctx);
}

async function replyWithInlineKeyboard(
  ctx: any,
  buttons: [string, string][],
  replyText: string
) {
  const butttons = buttons.map((button) => [
    Markup.button.callback(button[0], button[1]),
  ]);

  const keyboard = Markup.inlineKeyboard(butttons);
  await ctx.reply(replyText, keyboard);
}

function addToFallbackStreamOnTimeout(ctx) {
  setTimeout(async () => {
    console.log("Adding to Backyard stream if the item is still there");
    const itemRef = db
      .collection(RECENT_BOT_ITEMS_COLLECTION)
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

async function getRecentBotItem(itemId: number) {
  return await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(itemId))
    .get();
}

export const telegramBot = bot;
