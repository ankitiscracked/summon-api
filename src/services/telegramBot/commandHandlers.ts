import { Telegraf } from "telegraf";
import { SummonTelegramContext } from "../../types/commonTypes";
import {
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_IMAGES_COLLECTION,
  STREAM_NOTES_COLLECTION,
  STREAM_SNIPPETS_COLLECTION,
} from "../../utils/constants";
import {
  getCurrentOffset,
  imageReplyPromise,
  linkmixesReplyPromise,
  linksReplyPromise,
  notesReplyPromise,
  replyWithRecentItemsAndOffset,
  snippetsReplyPromise,
  streamsReplyPromise,
} from "./botUtils";

function on_recentlinks(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentlinks", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      LINK_COLLECTION,
      linksReplyPromise,
      "links"
    );
  });
}

function on_links_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/links_with_offset_*/, async (ctx) => {
    const offset = getCurrentOffset(ctx.callbackQuery);

    await replyWithRecentItemsAndOffset(
      ctx.update.callback_query.from.id,
      ctx,
      LINK_COLLECTION,
      linksReplyPromise,
      "links",
      offset
    );
  });
}

function on_recentimages(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentimages", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      STREAM_IMAGES_COLLECTION,
      imageReplyPromise,
      "images"
    );
  });
}

function on_images_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/images_with_offset_*/, async (ctx) => {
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

function on_recentlinkmixes(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentlinkmixes", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      LINK_MIX_COLLECTION,
      linkmixesReplyPromise,
      "linkmixes"
    );
  });
}

function on_linkmixes_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/linkmixes_with_offset_*/, async (ctx) => {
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

function on_recentstreams(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentstreams", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      STREAMS_COLLECTION,
      streamsReplyPromise,
      "streams"
    );
  });
}

function on_streams_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/streams_with_offset_*/, async (ctx) => {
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

function on_recentsnippets(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentsnippets", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      STREAM_SNIPPETS_COLLECTION,
      snippetsReplyPromise,
      "snippets"
    );
  });
}

function on_snippets_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/snippets_with_offset_*/, async (ctx) => {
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

function on_recentnotes(bot: Telegraf<SummonTelegramContext>) {
  bot.command("recentnotes", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.update.message.from.id,
      ctx,
      STREAM_NOTES_COLLECTION,
      notesReplyPromise,
      "notes"
    );
  });
}

function on_notes_with_offset(bot: Telegraf<SummonTelegramContext>) {
  bot.action(/notes_with_offset_*/, async (ctx) => {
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

export const registerCommandHandlers = (
  bot: Telegraf<SummonTelegramContext>
) => {
  on_recentlinks(bot);

  on_links_with_offset(bot);

  on_recentimages(bot);

  on_images_with_offset(bot);

  on_recentsnippets(bot);

  on_snippets_with_offset(bot);

  on_recentnotes(bot);

  on_notes_with_offset(bot);

  on_recentstreams(bot);

  on_streams_with_offset(bot);

  on_recentlinkmixes(bot);

  on_linkmixes_with_offset(bot);
};
