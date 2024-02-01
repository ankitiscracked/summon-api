import { Bot } from "grammy";
import {
  SummonContext,
  SummonConversation,
  SummonTelegramUser,
} from "../../../types/commonTypes";
import {
  escapeMarkdown,
  getCurrentOffset,
  getTelegramUser,
  imageReplyPromise,
  notesReplyPromise,
  replyWithRecentItemsAndOffset,
  snippetsReplyPromise,
  streamLinkReplyPromise,
} from "../botUtils";
import {
  IMAGE_COLLECTION,
  LINK_COLLECTION,
  NOTES_COLLECTION,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_IMAGES_COLLECTION,
  STREAM_LINKS_COLLECTION,
  STREAM_NOTES_COLLECTION,
  STREAM_SNIPPETS_COLLECTION,
} from "../../../utils/constants";
import { SaveStreamPayload, Stream } from "../../../types/streamTypes";
import { db } from "../../../database/firebase";
import { saveStream } from "../../streamsService";

const streamsReplyPromise = async (
  ctx: SummonContext,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const streams = docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Stream[];

  const promises = streams.map(async (stream) => {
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

    return `[*${stream.title}*](https://trysummon.vercel.app/streams/${
      stream.id
    })\n${linksCount} links ${escapeMarkdown(
      "|"
    )} ${imagesCount} images ${escapeMarkdown(
      "|"
    )} ${snippetsCount} snippets ${escapeMarkdown("|")} ${notesCount} notes`;
  });

  const message = (await Promise.all(promises)).join("\n\n");

  await ctx.reply(message, {
    parse_mode: "MarkdownV2",
    reply_markup: keyboard,
  });
};

function on_recentstreams(bot: Bot<SummonContext>) {
  bot.command("recentstreams", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      STREAMS_COLLECTION,
      streamsReplyPromise,
      "streams"
    );
  });
}

function on_streams_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/streams_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      STREAMS_COLLECTION,
      streamsReplyPromise,
      "streams",
      offset
    );
  });
}

function on_recentLinks(bot: Bot<SummonContext>) {
  bot.command("recentstreamlinks", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      STREAM_LINKS_COLLECTION,
      streamLinkReplyPromise,
      "stream_links"
    );
  });
}

function on_links_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/^stream_links_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      STREAM_LINKS_COLLECTION,
      streamLinkReplyPromise,
      "stream_links",
      offset
    );
  });
}

function on_recentimages(bot: Bot<SummonContext>) {
  bot.command("recentimages", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      STREAM_IMAGES_COLLECTION,
      imageReplyPromise,
      "images"
    );
  });
}

function on_images_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/images_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      STREAM_IMAGES_COLLECTION,
      imageReplyPromise,
      "images",
      offset
    );
  });
}

function on_recentsnippets(bot: Bot<SummonContext>) {
  bot.command("recentsnippets", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      STREAM_SNIPPETS_COLLECTION,
      snippetsReplyPromise,
      "snippets"
    );
  });
}

function on_snippets_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/snippets_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      STREAM_SNIPPETS_COLLECTION,
      snippetsReplyPromise,
      "snippets",
      offset
    );
  });
}

function on_recentnotes(bot: Bot<SummonContext>) {
  bot.command("recentnotes", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      STREAM_NOTES_COLLECTION,
      notesReplyPromise,
      "notes"
    );
  });
}

function on_notes_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/notes_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      STREAM_NOTES_COLLECTION,
      notesReplyPromise,
      "notes",
      offset
    );
  });
}

export async function handleCreateStream(
  convo: SummonConversation,
  ctx: SummonContext
) {
  await ctx.reply("Give me the title of this stream");

  const titleContext = await convo.waitFor("message:text", (ctx) =>
    ctx.reply("Invalid input")
  );

  await ctx.reply("Now give me a description");
  const descriptionContext = await convo.wait();

  const user = (await getTelegramUser(ctx.from?.id!)) as SummonTelegramUser;
  const payload: SaveStreamPayload = {
    title: titleContext.message.text,
    userId: user.userId,
  };

  if (descriptionContext) {
    payload.description = descriptionContext.message?.text;
  }

  await saveStream(payload);
  ctx.reply("Stream has been saved");
}

export const registerStreamCommandHandlers = (bot: Bot<SummonContext>) => {
  on_recentLinks(bot);

  on_links_with_offset(bot);

  on_recentimages(bot);

  on_images_with_offset(bot);

  on_recentsnippets(bot);

  on_snippets_with_offset(bot);

  on_recentnotes(bot);

  on_notes_with_offset(bot);

  on_recentstreams(bot);

  on_streams_with_offset(bot);

  bot.command("createstream", async (ctx) => {
    await ctx.conversation.enter("handleCreateStream");
  });
};
