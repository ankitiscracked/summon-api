import { Timestamp } from "firebase-admin/firestore";
import _ from "lodash";
import { Markup, NarrowedContext, Telegraf } from "telegraf";
import { message } from "telegraf/filters";
import {
  CallbackQuery,
  Message,
  Update,
} from "telegraf/typings/core/types/typegram";
import { db } from "../database/firebase";
import { GenericOption, SummonTelegramContext } from "../types/commonTypes";
import { Link } from "../types/linkTypes";
import { Stream, UpdateStreamPayload } from "../types/streamTypes";
import { isUrl } from "../utils/appUtils";
import {
  IMAGE,
  IMAGE_COLLECTION,
  LINK,
  LINKMIX,
  LINK_COLLECTION,
  NOTE,
  NOTES_COLLECTION,
  RECENT_BOT_ITEMS_COLLECTION,
  SNIPPET,
  SNIPPET_COLLECTION,
  STREAM,
  STREAMS_COLLECTION,
  SUMMON_WEB_APP_BASE,
} from "../utils/constants";
import { getAllLinkMixOptions, updateLinkMix } from "./linkMixService";
import { getRecentLinks, saveLink } from "./linkService";
import {
  getStreamOptions,
  getStreams,
  saveStream,
  updateStream,
} from "./streamsService";
const escapeStringRegexp = require("escape-string-regexp");

type RecentBotItem = Message.TextMessage & {
  itemType: "LINK" | "IMAGE" | "SNIPPET" | "NOTE";
  saveInto?: "STREAM" | "LINKMIX";
};
interface SummonTelegramUser {
  telegramUserId: number;
  telegramUserHash: string;
  userId: string;
}

const RECENT_BOT_ITEMS_TIMEOUT = 60000;
const TRY_SUMMON_BOT = "@try_summon_bot";
const CALLBACK_LINK = "callback_link";
const CALLBACK_IMAGE = "callback_image";
const CALLBACK_SNIPPET = "callback_snippet";
const CALLBACK_NOTE = "callback_note";
const CALLBACK_SAVE_STANDALONE = "callback_save_standalone";
const CALLBACK_SAVE_TO_STREAM = "callback_save_to_stream";
const CALLBACK_SAVE_TO_LINKMIX = "callback_save_to_linkmix";

function escapeMarkdown(text: string) {
  // List of characters to escape in Markdown
  const markdownSpecialChars = [
    "_",
    "*",
    "[",
    "]",
    "(",
    ")",
    "~",
    "`",
    ">",
    "#",
    "+",
    "-",
    "=",
    "|",
    "{",
    "}",
    ".",
    "!",
  ];

  // Escape each special character with a backslash
  return text
    ?.split("")
    .map((char) => (markdownSpecialChars.includes(char) ? `\\${char}` : char))
    .join("");
}

const bot = new Telegraf<SummonTelegramContext>(
  process.env.TELEGRAM_BOT_TOKEN!
);

bot.telegram.setWebhook(process.env.TELEGRAM_BOT_WEBHOOK_URL!);

bot.command("recentlinks", async (ctx) => {
  const telegramUserId = ctx.update.message.from.id;

  await replyWithRecentLinksAndOffset(telegramUserId, ctx);
});

bot.action(/links_with_offset_*/, async (ctx) => {
  const callbackQuery = ctx.callbackQuery as CallbackQuery.DataQuery;
  const dataSplit = callbackQuery.data.split("_");
  const offset = dataSplit.at(dataSplit.length - 1)!;

  await replyWithRecentLinksAndOffset(
    ctx.callbackQuery.from.id,
    ctx,
    parseInt(offset)
  );
});

bot.command("recentstreams", async (ctx) => {
  const telegramUserId = ctx.update.message.from.id;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  const recentStreams = (await getStreams(telegramUser.userId, 5))
    .data as Stream[];

  if (!_.isEmpty(recentStreams)) {
    recentStreams.forEach(async (stream) => {
      const streamRef = db.collection(STREAMS_COLLECTION).doc(stream.id!);

      const linksCount = (
        await streamRef.collection(LINK_COLLECTION).count().get()
      ).data().count;
      const imagesCount = (
        await streamRef.collection(IMAGE_COLLECTION).count().get()
      ).data().count;
      const snippetsCount = (
        await streamRef.collection(SNIPPET_COLLECTION).count().get()
      ).data().count;
      const notesCount = (
        await streamRef.collection(NOTES_COLLECTION).count().get()
      ).data().count;

      const replyText = `*${
        stream.title
      }*\n\n${linksCount} links ${escapeMarkdown(
        "|"
      )} ${imagesCount} images ${escapeMarkdown(
        "|"
      )} ${snippetsCount} snippets ${escapeMarkdown(
        "|"
      )} ${notesCount} notes\n\n[Visit stream](https://trysummon.vercel.app/streams/${
        stream.id
      })`;
      ctx.replyWithMarkdownV2(replyText);
    });
  } else {
    ctx.reply("You have see all the streams!");
  }
});

bot.start((ctx) => {
  ctx.reply(
    "So happy to see you here. Drop web links or text here to save them to Summon"
  );
});

bot.on("inline_query", async (ctx) => {
  const telegramUserId = ctx.update.inline_query.from.id;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;
  const doc = await getRecentBotItem(telegramUserId);

  let results = [];

  if (doc.exists) {
    const item = doc.data() as RecentBotItem;

    if (item.saveInto && item.saveInto === "LINKMIX") {
      const linkmixOptions = (
        await getAllLinkMixOptions(
          telegramUser.userId,
          ctx.update.inline_query.query
        )
      ).data as GenericOption[];

      results = getInlineQueryResults(linkmixOptions, LINKMIX);
    } else {
      const streamOptions = (
        await getStreamOptions(
          telegramUser.userId,
          ctx.update.inline_query.query
        )
      ).data as GenericOption[];

      results = getInlineQueryResults(streamOptions, STREAM);
    }
  }

  await ctx.answerInlineQuery(results, { cache_time: 0 });
});

bot.on("chosen_inline_result", async (ctx) => {
  const telegramUserId = ctx.update.chosen_inline_result.from.id;
  const choosenResultId = ctx.update.chosen_inline_result.result_id;

  const item = await getRecentBotItem(telegramUserId);
  if (item.exists) {
    const message = item.data() as RecentBotItem;
    const telegramUser = (await getTelegramUser(
      telegramUserId
    )) as SummonTelegramUser;

    if (message.saveInto === "LINKMIX") {
      await updateLinkMix(choosenResultId, {
        link: { url: message.text },
        userId: telegramUser.userId,
      });
    } else {
      let payload: UpdateStreamPayload = {
        userId: telegramUser.userId,
        streamId: choosenResultId,
      };

      payload = createPayload(message, payload);
      await updateStream(choosenResultId, payload);
    }

    // delete the temp item
    await db
      .collection(RECENT_BOT_ITEMS_COLLECTION)
      .doc(String(telegramUserId))
      .delete();
  }
});

// inline keyboard button callback handlers
bot.action(CALLBACK_LINK, async (ctx) => {
  const telegramUserId = ctx.update.callback_query.from.id;
  const doc = await getRecentBotItem(telegramUserId);
  if (doc.exists) {
    await updateRecentBotItem(String(telegramUserId), {
      itemType: LINK,
    });

    await replyWithInlineKeyboard(
      ctx,
      [
        ["Save link as standalone", CALLBACK_SAVE_STANDALONE],
        ["Save link to stream", CALLBACK_SAVE_TO_STREAM],
        ["Save link to linkmix", CALLBACK_SAVE_TO_LINKMIX],
      ],
      "Where do you want to save this link?"
    );
  } else {
    ctx.reply("Link has already been saved");
  }

  await ctx.telegram.deleteMessage(
    ctx.chat?.id as any,
    ctx.update.callback_query.message?.message_id as any
  );
});

bot.action(CALLBACK_IMAGE, async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, { itemType: IMAGE });
});

bot.action(CALLBACK_SNIPPET, async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, { itemType: SNIPPET });
});

bot.action(CALLBACK_NOTE, async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, { itemType: NOTE });
});

bot.action(CALLBACK_SAVE_STANDALONE, async (ctx) => {
  const telegramUserId = ctx.update.callback_query.from.id;
  const telegramUser = await getTelegramUser(telegramUserId);

  const item = (await getRecentBotItem(telegramUserId)).data() as RecentBotItem;

  await saveLink({ url: item.text, userId: telegramUser.userId });
  await deleteRecentBotItem(telegramUserId);
  await deleteCallbackQueryMessage(ctx);

  ctx.reply("Links has been saved");
});

bot.action(CALLBACK_SAVE_TO_STREAM, async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(ctx, { saveInto: STREAM });
});

bot.action(CALLBACK_SAVE_TO_LINKMIX, async (ctx) => {
  await updateRecentItemAndDeleteReplyMarkup(
    ctx,
    { saveInto: LINKMIX },
    "Type @try_summon_bot to choose a link mix for this item"
  );
});

bot.on(message("text"), async (ctx) => {
  if (
    ctx.update.message.via_bot ||
    ctx.update.message.text.includes(TRY_SUMMON_BOT)
  )
    return;

  await clearExistingItem(ctx);
  await setRecentBotItem(ctx);
  if (isUrl(ctx.message.text)) {
    await replyWithInlineKeyboard(
      ctx,
      [
        ["This is a link", CALLBACK_LINK],
        ["This is an image link", CALLBACK_IMAGE],
      ],
      "What kind of link is this?"
    );
  } else {
    await replyWithInlineKeyboard(
      ctx,
      [
        ["This is a web snippet", CALLBACK_SNIPPET],
        ["This is an note", CALLBACK_NOTE],
      ],
      "What kind of text is this?"
    );
  }

  setTimeout(() => {
    clearExistingItem(ctx);
  }, RECENT_BOT_ITEMS_TIMEOUT);
});

async function replyWithRecentLinksAndOffset(
  telegramUserId: number,
  ctx: any,
  offset: number = 0
) {
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  const recentLinks = (await getRecentLinks(10, telegramUser.userId, offset))
    .data as Link[];

  if (!_.isEmpty(recentLinks)) {
    const message = recentLinks
      .map(
        (link) =>
          `[${escapeMarkdown(
            link.title ?? link.metadata?.title ?? link.url
          )}](${escapeMarkdown(link.url)})\n`
      )
      .join("\n");

    const moreLinksButton = Markup.inlineKeyboard([
      Markup.button.callback("More", `links_with_offset_${offset + 10}`),
    ]);

    await ctx.replyWithMarkdownV2(message, moreLinksButton);
  } else {
    await ctx.reply("You have seen all the links!");
  }
}

async function setRecentBotItem(
  ctx: NarrowedContext<
    SummonTelegramContext,
    Update.MessageUpdate<Record<"text", {}> & Message.TextMessage & {}>
  >
) {
  await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(ctx.from.id))
    .set(ctx.update.message);
}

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
    id: opt.id,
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
      .where("telegramUserId", "==", telegramUserId)
      .get()
  ).docs[0].data();
}

async function updateRecentItemAndDeleteReplyMarkup(
  ctx: any,
  payload: any,
  replyText?: string
) {
  const telegramUserId = ctx.update.callback_query.from.id;
  const doc = await getRecentBotItem(telegramUserId);
  if (doc.exists) {
    await updateRecentBotItem(String(telegramUserId), payload);

    ctx.reply(
      replyText ?? "Type @try_summon_bot to choose a stream for this item",
      Markup.removeKeyboard()
    );
  } else {
    ctx.reply(`${_.capitalize(payload.itemType)} has alreay been saved`);
  }

  await deleteCallbackQueryMessage(ctx);
}

async function deleteCallbackQueryMessage(ctx: any) {
  await ctx.telegram.deleteMessage(
    ctx.chat?.id as any,
    ctx.update.callback_query.message?.message_id as any
  );
}

async function updateRecentBotItem(id: string, payload: any) {
  await db.collection(RECENT_BOT_ITEMS_COLLECTION).doc(id).update(payload);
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

async function getBackyarStreamId(userId: string) {
  const docs = (
    await db
      .collection(STREAMS_COLLECTION)
      .where("title", "==", "Backyard")
      .where("userId", "==", userId)
      .get()
  ).docs;

  if (!_.isEmpty(docs)) {
    return docs[0].id;
  } else {
    const saved = await saveStream({
      title: "Backyard",
      userId: userId,
    });
    return saved.data;
  }
}

async function getRecentBotItem(itemId: number) {
  return await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(itemId))
    .get();
}

async function clearExistingItem(
  ctx: NarrowedContext<
    SummonTelegramContext,
    Update.MessageUpdate<Record<"text", {}> & Message.TextMessage & {}>
  >
) {
  const telegramUserId = ctx.update.message.from.id;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  const doc = await getRecentBotItem(telegramUserId);
  if (doc.exists) {
    const item = doc.data() as RecentBotItem;
    const streamId = await getBackyarStreamId(telegramUser.userId);

    if (item.itemType) {
      if (item.itemType === "LINK") {
        await saveLink({ url: item.text, userId: telegramUser.userId });
      } else {
        let payload: UpdateStreamPayload = {
          userId: telegramUser.userId,
          streamId: streamId,
        };

        payload = createPayload(item, payload);
        await updateStream(streamId, payload);
      }
    } else {
      if (isUrl(item.text)) {
        await saveLink({ url: item.text, userId: telegramUser.userId });
      } else {
        await updateStream(streamId, {
          snippet: {
            chunks: [item.text],
            createdOn: Timestamp.now().toMillis(),
            sourceUrl: "try_summon_bot",
          },
          streamId: streamId,
          userId: telegramUser.userId,
        });
      }
    }

    await deleteRecentBotItem(telegramUserId);
  }
}

async function deleteRecentBotItem(telegramUserId: number) {
  await db
    .collection(RECENT_BOT_ITEMS_COLLECTION)
    .doc(String(telegramUserId))
    .delete();
}

export default bot;
