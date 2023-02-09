export const services = {
  zoom: {},
  meet: {},
  github: {},
  figma: {},
  teams: {},
  twitter: {},
  youtube: {},
  instagram: {},
};

export const regexes = {
  "^((?:https?:)?//)?((?:www|m).)?((?:youtube.com|youtu.be))(/(?:[w-]+?v=|embed/|v/)?)([w-]+)(S+)?$":
    "youtube",
  "https://[w-]*.?zoom.us/(j|my)/[dw?=-]+": "zoom",
};
