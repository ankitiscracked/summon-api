export const LINK = "LINK";
export const SESSION = "SESSION";
export const TOPIC = "TOPIC";
export const TAG = "TAG";
export const LINKMIX = "LINKMIX";
export const LINKMIX_LINK = "LINKMIX_LINK";
export const STREAM_LINK = "STREAM_LINK";
export const IMAGE = "IMAGE";
export const NOTE = "NOTE";
export const SNIPPET = "SNIPPET";
export const STREAM = "STREAM";

export const LINK_COLLECTION = "links";
export const SESSION_COLLECTION = "sessions";
export const TOPIC_COLLECTION = "topics";
export const TAG_COLLECTION = "tags";
export const INBOX_COLLECTION = "inbox";
export const TOPICS_BY_ALPHABETS_COLLECTION = "topicsByAlphabets";
export const TAGS_BY_ALPHABETS_COLLECTION = "tagsByAlphabets";
export const PIN_COLLECTION = "pins";
export const USER_PREFRENCE_COLLECTION = "userPreferences";
export const ITEM_ACTION_COLLECTION = "itemActions";
export const COPIED_LINKS_COLLECTION = "copiedLinks";
export const NOTES_COLLECTION = "notes";
export const LINK_MIX_COLLECTION = "linkMixes";
export const STREAMS_COLLECTION = "streams";
export const WAITLIST_COLLECTION = "waitlist";
export const SNIPPET_COLLECTION = "snippets";
export const IMAGE_COLLECTION = "images";
export const PHOTO_COLLECTION = "photos";
export const TAB_GROUPS_COLLECTION = "tabGroups";
export const LINK_BUNDLE_COLLECTION = "linkBundles";
export const MISC_LINKS_COLLECTION = "miscLinks";
export const TELEGRAM_USERS_COLLECTION = "telegram_users";
export const RECENT_BOT_ITEMS_COLLECTION = "recent_bot_items";
export const STREAM_LINKS_COLLECTION = "stream_links";
export const STREAM_IMAGES_COLLECTION = "stream_images";
export const STREAM_SNIPPETS_COLLECTION = "stream_snippets";
export const STREAM_NOTES_COLLECTION = "stream_notes";
export const PUBLISHED_STREAMS_COLLECTION = "published_streams";
export const PUBLISHED_LINKMIXS_COLLECTION = "published_linkmixes";
export const PINNED_LINKS_COLLECTION = "pinned_links";
export const PINNED_SESSIONS_COLLECTION = "pinned_sessions";
export const INTEGRATIONS_COLLECTION = "integrations";

export const LINK_SAVED_EVENT = "linkSaved";
export const SESSION_SAVED_EVENT = "sessionSaved";
export const LINKMIX_LINK_SAVED_EVENT = "linkMixLinkSaved";
export const STREAM_LINK_SAVED_EVENT = "streamLinkSaved";
export const SESSION_LINK_SAVED_EVENT = "sessionLinkSaved";

export const INTERNAL_SERVER_ERROR = "Internal server error occured";

export const RECENT_BOT_ITEMS_TIMEOUT = 60000;
export const TRY_SUMMON_BOT = "@try_summon_bot";
export const CALLBACK_LINK = "callback_link";
export const CALLBACK_IMAGE = "callback_image";
export const CALLBACK_SNIPPET = "callback_snippet";
export const CALLBACK_NOTE = "callback_note";
export const CALLBACK_SAVE_STANDALONE = "callback_save_standalone";
export const CALLBACK_SAVE_TO_STREAM = "callback_save_to_stream";
export const CALLBACK_SAVE_TO_LINKMIX = "callback_save_to_linkmix";

export const CREATED_ON = "createdOn";
export const UPDATED_ON = "updatedOn";
export const USER_ID = "userId";
export const TOTAL_ITEMS = "totalItems";
export const TOTAL_LINKS = "totalLinks";
export const TELEGRAM_USER_ID = "telegramUserId";

export const GDRIVE = "GDRIVE";

const tagColors = [
  { bg: "#ffe6e2", fg: "#ca3214" },

  { bg: "#ffe5e5", fg: "#cd2b31" },

  { bg: "#fce5f0", fg: "#d31e66" },

  { bg: "#fce5f3", fg: "#cd1d8d" },

  { bg: "#f9e5f9", fg: "#9c2bad" },

  { bg: "#f3e7fc", fg: "#793aaf" },

  { bg: "#ede9fe", fg: "#5746af" },

  { bg: "#e6edfe", fg: "#3451b2" },

  { bg: "#e1f0ff", fg: "#006adc" },

  { bg: "#d8f3f6", fg: "#0c7792" },

  { bg: "#d9f3ee", fg: "#067a6f" },

  { bg: "#ddf3e4", fg: "#18794e" },

  { bg: "#dff3df", fg: "#297c3b" },

  { bg: "#ffe8d7", fg: "#bd4b00" },

  { bg: "#f4e9dd", fg: "#886349" },

  { bg: "#d5f4fd", fg: "#0078a1" },

  { bg: "#d2f7ed", fg: "#147d6f" },

  { bg: "#e4f7c7", fg: "#5d770d" },

  { bg: "#fff8bb", fg: "#946800" },

  { bg: "#ffecbc", fg: "#ad5700" },

  { bg: "#ededed", fg: "#6f6f6f" },

  { bg: "#eeedef", fg: "#6f6e77" },

  { bg: "#eceef0", fg: "#687076" },

  { bg: "#ecefed", fg: "#6a716e" },

  { bg: "#ecefec", fg: "#6b716a" },

  { bg: "#eeeeec", fg: "#706f6c" },

  { bg: "#eeeadd", fg: "#776750" },

  { bg: "#f2e8e4", fg: "#846358" },
];

export const getTagColors = () => {
  const shuffled = tagColors
    .map((color) => ({ color, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ color }) => color);
  return shuffled[Math.floor(Math.random() * shuffled.length)];
};
