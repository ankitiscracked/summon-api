import { Timestamp } from "firebase-admin/firestore";
import { InlineKeyboard } from "grammy";
import { CallbackQuery, MessageOriginUser } from "grammy/types";
import _ from "lodash";
import { db } from "../../database/firebase";
import {
  GenericOption,
  SummonContext,
  SummonConversation,
  SummonTelegramUser,
} from "../../types/commonTypes";
import {
  Stream,
  StreamImage,
  StreamItemType,
  StreamLink,
  StreamNote,
  StreamSnippet,
  UpdateStreamPayload,
} from "../../types/streamTypes";
import { SummonError } from "../../utils/appUtils";
import {
  CALLBACK_IMAGE,
  CALLBACK_LINK,
  CALLBACK_NOTE,
  CALLBACK_SAVE_STANDALONE,
  CALLBACK_SAVE_TO_LINKMIX,
  CALLBACK_SAVE_TO_STREAM,
  CALLBACK_SNIPPET,
  GDRIVE,
  IMAGE,
  IMAGE_COLLECTION,
  INTEGRATIONS_COLLECTION,
  LINK,
  LINK_COLLECTION,
  LINK_MIX_COLLECTION,
  NOTES_COLLECTION,
  SNIPPET,
  SNIPPET_COLLECTION,
  STREAMS_COLLECTION,
} from "../../utils/constants";
import {
  getAllLinkMixOptionsAscByUpdated,
  getLinkMixOptions,
  updateLinkMix,
} from "../linkMixService";
import { saveLink } from "../linkService";
import {
  getAllStreamOptionsAscByUpdated,
  getStreamInfo,
  getStreamOptions,
  getStreamRefByTitle,
  updateStream,
} from "../streamsService";
import { isUrl } from "../../utils/appUtils";
import { NotePayload } from "../../types/commonTypes";
import { drive_v3, google } from "googleapis";
import { oauth2Client } from "../oauth2Client";
import axios from "axios";
import path from "path";
import fs from "fs";
import { file } from "googleapis/build/src/apis/file";

export async function replyWithRecentItemsAndOffset(
  telegramUserId: number,
  ctx: SummonContext,
  collection: string,
  replyPromise: (
    ctx: SummonContext,
    docs: any[],
    keyboard?: any
  ) => Promise<void>,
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

    const keyboard = InlineKeyboard.from([
      [InlineKeyboard.text("More", `${itemsLabel}_with_offset_${offset + 5}`)],
    ]);

    if (
      [LINK_COLLECTION, STREAMS_COLLECTION, LINK_MIX_COLLECTION].includes(
        collection
      )
    ) {
      await replyPromise(ctx, docs, keyboard);
    } else {
      await ctx.reply(`Here are the recent ${itemsLabel.split("_").join(" ")}`);

      const promises = _.initial(docs).map((doc) => replyPromise(ctx, [doc]));

      promises.concat(replyPromise(ctx, [_.last(docs)], keyboard));

      await Promise.all(promises);
    }
  } else {
    ctx.reply(`You haven seen all the ${itemsLabel.split("_").join(" ")}`);
  }
}

export const streamLinkReplyPromise = async (
  ctx: SummonContext,
  docs: any[],
  keyboard?: any
) => {
  const linkId = docs[0].data().linkId;
  const streamId = docs[0].data().streamId;
  const link = (
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(LINK_COLLECTION)
      .doc(linkId)
      .get()
  ).data() as StreamLink;
  const stream = (await getStreamInfo(streamId)).data as Stream;
  await ctx.reply(
    `${escapeMarkdown(link.url)}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    {
      parse_mode: "MarkdownV2",
      reply_markup: keyboard,
    }
  );
};

export const imageReplyPromise = async (
  ctx: SummonContext,
  docs: any[],
  keyboard?: any
) => {
  const imageId = docs[0].data().imageId;
  const streamId = docs[0].data().streamId;
  const image = (
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(IMAGE_COLLECTION)
      .doc(imageId)
      .get()
  ).data() as StreamImage;
  const stream = (await getStreamInfo(streamId)).data as Stream;
  await ctx.reply(
    `${escapeMarkdown(image.url)}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    {
      parse_mode: "MarkdownV2",
      reply_markup: keyboard,
    }
  );
};

export const snippetsReplyPromise = async (
  ctx: SummonContext,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  ctx.callbackQuery;
  const snippetId = docs[0].data().snippetId;
  const streamId = docs[0].data().streamId;
  const snippet = (
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(SNIPPET_COLLECTION)
      .doc(snippetId)
      .get()
  ).data() as StreamSnippet;
  const stream = (await getStreamInfo(streamId)).data as Stream;
  await ctx.reply(
    `${escapeMarkdown(snippet.chunks.join("\n"))}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    {
      parse_mode: "MarkdownV2",
      reply_markup: keyboard,
    }
  );
};

export const notesReplyPromise = async (
  ctx: SummonContext,
  docs: FirebaseFirestore.QueryDocumentSnapshot<FirebaseFirestore.DocumentData>[],
  keyboard: any
) => {
  const noteId = docs[0].data().noteId;
  const streamId = docs[0].data().streamId;
  const note = (
    await db
      .collection(STREAMS_COLLECTION)
      .doc(streamId)
      .collection(NOTES_COLLECTION)
      .doc(noteId)
      .get()
  ).data() as StreamNote;
  const stream = (await getStreamInfo(streamId)).data as Stream;
  await ctx.reply(
    `${escapeMarkdown(note.chunks.join("\n"))}\n\n via stream [${
      stream.title
    }](https://trysummon.vercel.app/streams/${stream.id})`,
    {
      parse_mode: "MarkdownV2",
      reply_markup: keyboard,
    }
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
  const dataSplit = callbackQuery.data!.split("_");
  const offset = dataSplit[dataSplit.length - 1]!;
  return parseInt(offset);
}

export async function handleForwardedMessageInput(
  convo: SummonConversation,
  ctx: SummonContext
) {
  const telegramUserId = ctx.from?.id!;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;

  await replyWithInlineKeyboard(
    ctx,
    [["Pass", "pass"]],
    "Add a note or click pass to save the item"
  );

  const noteContext = await convo.wait();

  let note: NotePayload | undefined;
  if (noteContext.message) {
    note = {
      chunks: noteContext.message.text!.split("\n"),
      ...createdOnAndUpdatedOn(),
    };
  }

  const sender = ctx.message?.forward_origin as MessageOriginUser;
  const senderName = sender.sender_user.first_name;
  const receiverName = ctx.from?.first_name;

  const streamRef = await getStreamRefByTitle(
    `${senderName} <> ${receiverName}`,
    telegramUser.userId
  );

  let payload: UpdateStreamPayload;
  if (isUrl(ctx.message?.text!)) {
    payload = {
      link: { url: ctx.message?.text! },
      userId: telegramUser.userId,
    };
    if (note) payload.link!.note = note;
  } else {
    const message = ctx.message?.text!;
    payload = {
      snippet: {
        chunks: message.split("\n"),
        ...createdOnAndUpdatedOn(),
        sourceUrl: `${senderName} said`,
      },
      userId: telegramUser.userId,
    };
    if (note) payload.snippet!.note = note;
  }

  await updateStream(streamRef?.id!, {
    title: `${senderName} <> ${receiverName}`,
    ...payload,
  });
  ctx.reply(`Item has been saved to stream: ${senderName} <> ${receiverName}`);
  return;
}

export async function handleLinkInput(
  convo: SummonConversation,
  ctx: SummonContext
) {
  await replyWithInlineKeyboard(
    ctx,
    [
      ["This is a link", CALLBACK_LINK],
      ["This is an image link", CALLBACK_IMAGE],
    ],
    "What kind of link is this?"
  );

  const linkTypeContext = await convo.wait();
  if (linkTypeContext.callbackQuery) {
    const telegramUserId = linkTypeContext.callbackQuery.from.id;
    const telegramUser = (await getTelegramUser(
      telegramUserId
    )) as SummonTelegramUser;

    if (linkTypeContext.callbackQuery.data === CALLBACK_LINK) {
      await replyWithInlineKeyboard(
        ctx,
        [
          ["Save link as standalone", CALLBACK_SAVE_STANDALONE],
          ["Save link to stream", CALLBACK_SAVE_TO_STREAM],
          ["Save link to linkmix", CALLBACK_SAVE_TO_LINKMIX],
        ],
        "Where do you want to save this link?"
      );

      const linkSourceContext = await convo.wait();
      if (linkSourceContext.callbackQuery) {
        const source = linkSourceContext.callbackQuery.data;

        if (source === CALLBACK_SAVE_STANDALONE) {
          await saveLink({
            url: ctx.message?.text!,
            userId: telegramUser.userId,
          });
          await ctx.reply("Link has been saved");
          return;
        } else if (source === CALLBACK_SAVE_TO_LINKMIX) {
          const selectedLinkmixContext = await getSelectedLinkmixContext(
            ctx,
            convo,
            telegramUser
          );

          if (selectedLinkmixContext.callbackQuery) {
            const choosenMixId =
              selectedLinkmixContext.callbackQuery.data?.split("_")[1]!;

            await updateLinkMix(
              choosenMixId,
              {
                link: { url: ctx.message?.text! },
              },
              telegramUser.userId
            );

            await ctx.reply("Link has been saved to the linkmix");
            return;
          }
        } else if (source === CALLBACK_SAVE_TO_STREAM) {
          const selectedStreamContext = await getSelectedStreamContext(
            ctx,
            convo,
            telegramUser
          );

          if (selectedStreamContext.callbackQuery) {
            await addStreamItemWithOptionalNote(
              selectedStreamContext.callbackQuery,
              convo,
              ctx,
              LINK,
              { url: ctx.message?.text! },
              telegramUser
            );
            return;
          }
        }
      }
    }

    if (linkTypeContext.callbackQuery.data === CALLBACK_IMAGE) {
      const selectedStreamContext = await getSelectedStreamContext(
        ctx,
        convo,
        telegramUser
      );

      if (selectedStreamContext.callbackQuery) {
        const image = {
          url: ctx.message?.text!,
          sourceUrl: ctx.message?.text!,
          createdOn: Timestamp.now().toMillis(),
        };

        await addStreamItemWithOptionalNote(
          selectedStreamContext.callbackQuery,
          convo,
          ctx,
          IMAGE,
          image,
          telegramUser
        );
        return;
      }
    }
  }

  await ctx.reply("Leaving the conversation. Start again.");
  return;
}

export async function handleTextInput(
  convo: SummonConversation,
  ctx: SummonContext
) {
  await replyWithInlineKeyboard(
    ctx,
    [
      ["This is a web snippet", CALLBACK_SNIPPET],
      ["This is an note", CALLBACK_NOTE],
    ],
    "What kind of text is this?"
  );

  const textTypeContext = await convo.wait();
  if (textTypeContext.callbackQuery) {
    const telegramUserId = textTypeContext.callbackQuery.from.id;
    const telegramUser = (await getTelegramUser(
      telegramUserId
    )) as SummonTelegramUser;

    if (textTypeContext.callbackQuery.data === CALLBACK_SNIPPET) {
      const selectedStreamContext = await getSelectedStreamContext(
        ctx,
        convo,
        telegramUser
      );

      if (selectedStreamContext.callbackQuery) {
        const snippet: StreamSnippet = {
          chunks: ctx.message?.text?.split("\n")!,
          sourceUrl: "@try_summon_bot",
          createdOn: Timestamp.now().toMillis(),
        };

        await addStreamItemWithOptionalNote(
          selectedStreamContext.callbackQuery,
          convo,
          ctx,
          SNIPPET,
          snippet,
          telegramUser
        );
        return;
      }
    }

    if (textTypeContext.callbackQuery.data === CALLBACK_NOTE) {
      const selectedStreamContext = await getSelectedStreamContext(
        ctx,
        convo,
        telegramUser
      );

      if (selectedStreamContext.callbackQuery) {
        const choosenStreamId =
          selectedStreamContext.callbackQuery.data?.split("_")[1]!;

        let payload: UpdateStreamPayload = {
          userId: telegramUser.userId,
          note: {
            chunks: ctx.message?.text?.split("\n")!,
            ...createdOnAndUpdatedOn(),
          },
        };

        await updateStream(choosenStreamId, payload);
        await ctx.reply("Note has been saved to the stream");
        return;
      }
    }
  }

  await ctx.reply("Leaving the conversation. Start again.");
  return;
}

export async function handleImageInput(
  convo: SummonConversation,
  ctx: SummonContext
) {
  const telegramUserId = ctx.from!.id;
  const telegramUser = (await getTelegramUser(
    telegramUserId
  )) as SummonTelegramUser;
  const selectedStreamContext = await getSelectedStreamContext(
    ctx,
    convo,
    telegramUser
  );

  if (selectedStreamContext.callbackQuery) {
    await replyWithInlineKeyboard(
      ctx,
      [["Pass", "pass"]],
      "Add a note or click pass to save the photo"
    );

    const noteContext = await convo.wait();

    const integrationDetails: any = (
      await db
        .collection(INTEGRATIONS_COLLECTION)
        .doc(telegramUser.userId)
        .get()
    ).data();

    const folderId = integrationDetails[GDRIVE].folder_id;
    const driveClient = getDriveClient(integrationDetails[GDRIVE]);

    const tempImagePath = await saveTempImage(ctx);

    const fileId = await uploadToGoogleDrive(
      driveClient,
      folderId,
      "ImageFromTelegram.jpg",
      "image/jpeg",
      tempImagePath
    );

    fs.unlinkSync(tempImagePath);

    let payload: UpdateStreamPayload = {
      photo: { storageProvider: GDRIVE, fileId: fileId! },
      userId: telegramUser.userId,
    };

    if (noteContext.message) {
      payload.note = {
        chunks: [noteContext.message.text!],
      };
    }

    const choosenStreamId =
      selectedStreamContext.callbackQuery?.data?.split("_")[1]!;
    console.log("choosen stream id: ", choosenStreamId);
    await updateStream(choosenStreamId, payload);

    ctx.reply("Photo has been saved to the stream");
    return;
  }

  await ctx.reply("Leaving the conversation. Start again.");
  return;
}

async function saveTempImage(ctx: SummonContext) {
  const fileId = ctx.message!.photo!.pop()!.file_id;
  const fileUrl = (await ctx.api.getFile(fileId)).file_path;

  const response = await axios.get(
    `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${fileUrl}`,
    { responseType: "stream" }
  );
  if (!response.data) throw new Error("Failed to fetch image");

  // Save the image temporarily
  const filePath = path.join(__dirname, "tempImage.jpg");
  const writer = fs.createWriteStream(filePath);

  response.data.pipe(writer);

  await new Promise((resolve, reject) => {
    writer.on("finish", resolve);
    writer.on("error", reject);
  });
  return filePath;
}

function getDriveClient(metadata: any) {
  const client = oauth2Client;
  client.setCredentials({

  });

  const drive = google.drive({
    version: "v3",
    auth: client, // This should be an OAuth2 client or service account
  });
  return drive;
}

export function createdOnAndUpdatedOn() {
  return {
    createdOn: Timestamp.now().toMillis(),
    updatedOn: Timestamp.now().toMillis(),
  };
}

async function addStreamItemWithOptionalNote(
  chooseStreamCallback: CallbackQuery,
  convo: SummonConversation,
  ctx: SummonContext,
  itemType: StreamItemType,
  item: any,
  user: SummonTelegramUser
) {
  const choosenStreamId = chooseStreamCallback.data?.split("_")[1]!;

  await replyWithInlineKeyboard(
    ctx,
    [["Pass", "pass"]],
    "Add a note or click pass to save the image"
  );

  const noteContext = await convo.wait();

  if (noteContext.message) {
    item.note = {
      chunks: [noteContext.message.text!],
      ...createdOnAndUpdatedOn(),
    };
  }

  let itemPatch: any;

  switch (itemType) {
    case "LINK":
      itemPatch = { link: item as StreamLink };
      break;
    case "SNIPPET":
      itemPatch = { snippet: item as StreamSnippet };
      break;
    case "IMAGE":
      itemPatch = { image: item as StreamImage };
      break;
    case "NOTE":
      throw new SummonError("Adding note to a note is not supported");
    default:
      throw new SummonError("Item type is not supported");
  }

  let payload: UpdateStreamPayload = {
    userId: user.userId,
    ...itemPatch,
  };

  await updateStream(choosenStreamId, payload);
  await ctx.reply(
    `${_.capitalize(itemType.toLocaleLowerCase())} has been saved`
  );
}

async function replyWithInlineKeyboard(
  ctx: SummonContext,
  buttons: string[][],
  replyText: string
) {
  const butttons = buttons.map((button) => [
    InlineKeyboard.text(button[0], button[1]),
  ]);

  const keyboard = InlineKeyboard.from(butttons);
  await ctx.reply(replyText, { reply_markup: keyboard });
}

async function getSelectedStreamContext(
  ctx: SummonContext,
  convo: SummonConversation,
  telegramUser: SummonTelegramUser
) {
  const streamOptions = (await getAllStreamOptionsAscByUpdated(
    telegramUser.userId
  )) as GenericOption[];

  const buttons = streamOptions.map((option) => [
    option.value,
    `stream_${option.id}`,
  ]);

  await replyWithInlineKeyboard(
    ctx,
    buttons,
    "Select the stream you want to save this item into"
  );

  return await convo.wait();
}

async function getSelectedLinkmixContext(
  ctx: SummonContext,
  convo: SummonConversation,
  telegramUser: SummonTelegramUser
) {
  const linkmixOptions = (await getAllLinkMixOptionsAscByUpdated(
    telegramUser.userId
  )) as GenericOption[];

  const buttons = linkmixOptions.map((option) => [
    option.value,
    `stream_${option.id}`,
  ]);

  await replyWithInlineKeyboard(
    ctx,
    buttons,
    "Select the linkmix you want to save this item into"
  );

  return await convo.wait();
}

async function uploadToGoogleDrive(
  drive: drive_v3.Drive,
  folderId: string,
  fileName: string,
  mimeType: string,
  filePath: fs.PathLike
) {
  const fileMetadata = {
    name: fileName,
    parents: [folderId],
  };
  const media = {
    mimeType: mimeType,
    body: fs.createReadStream(filePath),
  };

  try {
    const file = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: "id",
    });
    return file.data.id;
    console.log("Uploaded file ID:", file.data.id);
  } catch (error) {
    console.error("Error uploading file:", error);
  }
}
