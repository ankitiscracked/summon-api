import { FieldType } from "typesense/lib/Typesense/Collection";

export const linkSchema = {
  name: "links",
  enable_nested_fields: true,
  fields: [
    { name: "id", type: "string" as FieldType },
    { name: "title", type: "string" as FieldType },
    { name: "url", type: "string" as FieldType },
    { name: "topic", type: "string" as FieldType, optional: true },
    { name: "tags", type: "string[]" as FieldType, optional: true },
    { name: "metadata", type: "object" as FieldType, optional: true },
    { name: "openCount", type: "int32" as FieldType },
    { name: "createdOn", type: "int32" as FieldType },
    { name: "lastOpenedOn", type: "int32" as FieldType },
    { name: "userId", type: "string" as FieldType },
  ],
  default_sorting_field: "createdOn",
};

export const sessionSchema = {
  name: "sessions",
  enable_nested_fields: true,
  fields: [
    { name: "id", type: "string" as FieldType },
    { name: "title", type: "string" as FieldType },
    { name: "tags", type: "string[]" as FieldType, optional: true },
    { name: "tabGroups", type: "object[]" as FieldType, optional: true },
    { name: "openCount", type: "int32" as FieldType },
    { name: "createdOn", type: "int32" as FieldType },
    { name: "lastOpenedOn", type: "int32" as FieldType },
    { name: "userId", type: "string" as FieldType },
  ],
  default_sorting_field: "createdOn",
};

export const projectSchema = {
  name: "projects",
  fields: [
    { name: "id", type: "string" as FieldType },
    { name: "title", type: "string" as FieldType },
    { name: "tag", type: "string" as FieldType },
    { name: "openCount", type: "int32" as FieldType },
    { name: "createdOn", type: "int32" as FieldType },
    { name: "lastOpenedOn", type: "int32" as FieldType },
  ],
  default_sorting_field: "openCount",
};

export const topicSchema = {
  name: "topics",
  fields: [
    { name: "id", type: "string" as FieldType },
    { name: "title", type: "string" as FieldType },
    { name: "createdOn", type: "int32" as FieldType },
    { name: "lastOpenedOn", type: "int32" as FieldType },
    { name: "userId", type: "string" as FieldType },
  ],
  default_sorting_field: "createdOn",
};

export const tagSchema = {
  name: "tags",
  fields: [
    { name: "id", type: "string" as FieldType },
    { name: "title", type: "string" as FieldType },
    { name: "createdOn", type: "int32" as FieldType },
    { name: "lastOpenedOn", type: "int32" as FieldType },
    { name: "userId", type: "string" as FieldType },
  ],
  default_sorting_field: "createdOn",
};
