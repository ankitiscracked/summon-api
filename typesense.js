const Typesense = require("typesense");

let client = null;

const linksSchema = {
  name: "links",
  fields: [
    { name: "title", type: "string" },
    { name: "topic", type: "string" },
    { name: "subTopic", type: "string" },
    { name: "tag", type: "string" },
    { name: "openCount", type: "int32" },
  ],
  default_sorting_field: "openCount",
};

exports.getTypesenseClient = () => {
  if (!client) {
    client = new Typesense.client({
      nodes: [
        {
          host: "localhost",
          port: 8108,
          protocol: "http",
        },
      ],
      connectionTimeoutSeconds: 2,
    });
  }
  return client;
};

exports.createLinksCollection = (client) => {
  client
    .collections()
    .create(linksSchema)
    .then((data) => {
      console.log(data);
    });
};
