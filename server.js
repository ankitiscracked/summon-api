const express = require("express");
const cors = require("cors");
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getTypesenseClient, createLinksCollection } = require("./typesense");

const app = express();
const port = 3001;

const serviceAccount = require("./fiveyears-39601-firebase-adminsdk-21ljx-dd07991017.json");
const { json } = require("express");
initializeApp({
  credential: cert(serviceAccount),
});

const typesenseClient = getTypesenseClient();
createLinksCollection(typesenseClient);

const db = getFirestore();

app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  console.log("received request");
  res.json({ data: "Hello, world!" });
});

app.post("/", (req, res) => {
  const body = req.body.hello;
  res.send(JSON.stringify(body));
});

app.get("/links", (req, res) => {
  console.log("fetching the links data from firebase");
  let linksRes = [];
  const linksRef = db.collection("links");
  linksRef
    .get()
    .then((snapshot) => {
      snapshot.forEach((doc) => {
        console.log(doc.id);
        console.log(doc.data());
        linksRes.push(doc.data());
      });

      res.json(linksRes);
    })
    .catch((error) => {
      console.log(error);
    });
});

app.post("/links", (req, res) => {
  const linkData = req.body;
  db.collection("links")
    .add(linkData)
    .then((res) => {
      console.log(`Added a new link with doc id: ${res.id}`);
      typesenseClient.collections("links").documents().create(linkData);
    });
  res.status(200).send("Link has been added.");
});

app.post("/command_search", (req, res) => {
  const commandPayload = req.body;
});

app.post("/fuzzy_search", (req, res) => {
  const query = req.body;
  let searchParams = {
    q: query,
    query_by: "title, topic, subTopic, tag",
  };

  const searchResult = typesenseClient
    .collections("links")
    .documents()
    .search(searchParams);
  const hits = searchResult.hits;
  if (hits) {
    const links = hits.map((hit) => hit.document);
    res.status(200).send(JSON.stringify(links));
  } else {
    res.status(200).send("No links found.");
  }
});

app.post("/sessions", (req, res) => {
  console.log(sessionData);
  const sessionData = req.body;

  res.status(200).send("Session has been saved.");
});
app.listen(port, () => {
  console.log(`App is listening on ${port}`);
});
