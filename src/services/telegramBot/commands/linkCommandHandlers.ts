import { Bot } from "grammy";
import { SummonContext } from "../../../types/commonTypes";
import {
  escapeMarkdown,
  getCurrentOffset,
  replyWithRecentItemsAndOffset,
} from "../botUtils";
import { LINK_COLLECTION } from "../../../utils/constants";
import { Link } from "../../../types/linkTypes";

const linksReplyPromise = async (
  ctx: SummonContext,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const links = docs.map((doc) => ({ id: doc.id, ...doc.data() })) as Link[];
  const message = links
    .map(
      (link) =>
        `[${escapeMarkdown(
          link.title ?? link.metadata?.title ?? link.url
        )}](${escapeMarkdown(link.url)})\n`
    )
    .join("\n");

  await ctx.reply(message, {
    parse_mode: "MarkdownV2",
    reply_markup: keyboard,
  });
};

function on_recentlinks(bot: Bot<SummonContext>) {
  bot.command("recentlinks", async (ctx) => {
    await replyWithRecentItemsAndOffset(
      ctx.from!.id,
      ctx,
      LINK_COLLECTION,
      linksReplyPromise,
      "links"
    );
  });
}

function on_links_with_offset(bot: Bot<SummonContext>) {
  bot.callbackQuery(/^links_with_offset_*/, async (ctx) => {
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

export const registerLinkCommandHandlers = (bot: Bot<SummonContext>) => {
  on_recentlinks(bot);

  on_links_with_offset(bot);
};
