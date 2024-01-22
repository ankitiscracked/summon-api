import _ from "lodash";
import { Markup } from "telegraf";
import { CallbackQuery } from "telegraf/typings/core/types/typegram";
import { db } from "../../database/firebase";
import { SummonTelegramUser } from "../../types/commonTypes";
import { Link } from "../../types/linkTypes";
import { Stream, StreamSnippet } from "../../types/streamTypes";
import {
  IMAGE_COLLECTION,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  NOTES_COLLECTION,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
  STREAM_LINKS_COLLECTION,
} from "../../utils/constants";
import { getStreamInfo } from "../streamsService";
import { LinkMix } from "../../types/linkMixTypes";

export async function replyWithRecentItemsAndOffset(
  telegramUserId: number,
  ctx: any,
  collection: string,
  replyPromise: (ctx: any, docs: any[], keyboard?: any) => Promise<void>,
  itemsLabel: string,
  offset = 0
) {
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  const snapshot = await db
    .collection(collection)
    .where("userId", "==", telegramUser.userId)
    .offset(offset)
    .limit(5)
    .orderBy("createdOn", "desc")
    .get();

  if (!snapshot.empty) {
    const docs = snapshot.docs;

    const keyboard = Markup.inlineKeyboard([
      Markup.button.callback("More", `${itemsLabel}_with_offset_${offset + 5}`),
    ]);

    if (
      [
        LINK_COLLECTION,
        STREAMS_COLLECTION,
        LINK_MIX_COLLECTION,
        STREAM_LINKS_COLLECTION,
      ].includes(collection)
    ) {
      await replyPromise(ctx, docs, keyboard);
    } else {
      await ctx.reply(`Here are the recent ${itemsLabel}`);

      const promises = _.slice(docs, 0, docs.length - 1).map((doc) =>
        replyPromise(ctx, [doc])
      );

      promises.concat(replyPromise(ctx, [_.last(docs)], keyboard));

      await Promise.all(promises);
    }
  } else {
    ctx.reply(`You haven seen all the ${itemsLabel}`);
  }
}

//todo: prepare reply promises for all the items
export const imageReplyPromise = async (
  ctx: any,
  docs: any[],
  keyboard?: any
) => {
  const image = docs[0].data();
  const stream = (await getStreamInfo(image.streamId)).data as Stream;
  await ctx.replyWithMarkdownV2(
    `${escapeMarkdown(image.url)}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    keyboard
  );
};

export const linksReplyPromise = async (
  ctx: any,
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

  await ctx.replyWithMarkdownV2(message, keyboard);
};

export const linkmixesReplyPromise = async (
  ctx: any,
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

  await ctx.replyWithMarkdownV2(message, keyboard);
};

export const streamsReplyPromise = async (
  ctx: any,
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

  await ctx.replyWithMarkdownV2(message, keyboard);
};

export const snippetsReplyPromise = async (
  ctx: any,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const snippet = docs[0].data();
  const stream = (await getStreamInfo(snippet.streamId)).data as Stream;
  await ctx.replyWithMarkdownV2(
    `${escapeMarkdown(snippet.chunks.join("\n"))}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    keyboard
  );
};

export const notesReplyPromise = async (
  ctx: any,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const note = docs[0].data();
  const stream = (await getStreamInfo(note.streamId)).data as Stream;
  await ctx.replyWithMarkdownV2(
    `${escapeMarkdown(note.chunks.join("\n"))}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    keyboard
  );
};

export async function getTelegramUser(telegramUserId: number) {
  return (
    await db
      .collection("telegram_users")
      .where("telegramUserId", "==", telegramUserId)
      .get()
  ).docs[0].data();
}

export function escapeMarkdown(text: string) {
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

export function getCurrentOffset(callbackQuery: CallbackQuery) {
  const dataSplit = (<CallbackQuery.DataQuery>callbackQuery).data.split("_");
  const offset = dataSplit[dataSplit.length - 1]!;
  return parseInt(offset);
}
