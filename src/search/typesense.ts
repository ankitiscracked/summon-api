import Typesense, { Client } from "typesense";
import { linkSchema, projectSchema, sessionSchema } from "./schema";

let client: Client;

exports.initTypesenseClient = () => {
  if (!client) {
    client = new Typesense.Client({
      nodes: [
        {
          host: "localhost",
          port: 8108,
          protocol: "http",
        },
      ],
      apiKey: "gbQpA7SRlW0a4fzDn5Pl2lch7haTiN0M9aWXouX0mimauDfU",
      connectionTimeoutSeconds: 2,
    });
  }
};

export const typesenseClient = client;

export const createLinksCollection = async (client: Client) => {
  const collection = await client.collections("links").retrieve();
  if (!collection) {
    const result = await client.collections().create(linkSchema);
  }
};

export const createSessionsCollection = async (client: Client) => {
  const collection = await client.collections("sessions").retrieve();
  if (!collection) {
    const result = await client.collections().create(sessionSchema);
  }
};

export const createProjectsCollection = async (client: Client) => {
  const collection = await client.collections("projects").retrieve();
  if (!collection) {
    const result = await client.collections().create(projectSchema);
  }
};
