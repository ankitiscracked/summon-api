import { FieldType } from "typesense/lib/Typesense/Collection";

export const linkSchema = {
  name: "links",
  fields: [
    { name: "title", type: "string" as FieldType },
    { name: "topic", type: "string" as FieldType },
    { name: "subTopic", type: "string" as FieldType },
    { name: "tag", type: "string" as FieldType },
    { name: "openCount", type: "int32" as FieldType },
  ],
  default_sorting_field: "openCount",
};

export const sessionSchema = {
  name: "sessions",
  fields: [
    { name: "title", type: "string" as FieldType },
    { name: "tag", type: "string" as FieldType },
    { name: "openCount", type: "int32" as FieldType },
  ],
};

export const projectSchema = {
  name: "projects",
  fields: [
    { name: "title", type: "string" as FieldType },
    { name: "tag", type: "string" as FieldType },
    { name: "openCount", type: "int32" as FieldType },
  ],
};
