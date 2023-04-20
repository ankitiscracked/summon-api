import Typesense, { Client } from "typesense";
import { logger } from "../logger";
import {
  linkSchema,
  projectSchema,
  sessionSchema,
  tagSchema,
  topicSchema,
} from "./schema";

let client: Client;

export const getTypesenseClient = () => {
  if (!client) {
    try {
      client = new Typesense.Client({
        nodes: [
          {
            host: process.env.TYPESENSE_HOST as string,
            port: process.env.TYPESENSE_PORT as unknown as number,
            protocol: process.env.TYPESENSE_PROTOCOL as string,
          },
        ],
        apiKey: "gbQpA7SRlW0a4fzDn5Pl2lch7haTiN0M9aWXouX0mimauDfU",
        connectionTimeoutSeconds: 60,
      });
    } catch (err) {
      logger.error(err, "Couldn't connect to the Typesense server.");
    }
  }

  return client;
};

export const createLinksCollection = async (client: Client) => {
  try {
    await client.collections("links").retrieve();
  } catch (err) {
    console.log("Creating the Links collection in Typesense");
    await client.collections().create(linkSchema);
    console.log("Links collection created in Typesense");
  }
};

export const createSessionsCollection = async (client: Client) => {
  try {
    await client.collections("sessions").retrieve();
  } catch (err) {
    console.log("Creating the Sessions collection in Typesense");
    await client.collections().create(sessionSchema);
    console.log("Sessions collection created in Typesense");
  }
};

export const createTopicsCollection = async (client: Client) => {
  try {
    await client.collections("topics").retrieve();
  } catch (err) {
    console.log("Creating the Topics collection in Typesense");
    await client.collections().create(topicSchema);
    console.log("Topics collection created in Typesense");
  }
};

export const createTagsCollection = async (client: Client) => {
  try {
    await client.collections("tags").retrieve();
  } catch (err) {
    console.log("Creating the Tags collection in Typesense");
    await client.collections().create(tagSchema);
    console.log("Tags collection created in Typesense");
  }
};
