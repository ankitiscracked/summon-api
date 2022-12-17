import express, { Express, Request, Response } from "express";
const cors = require("cors");
const { getTypesenseClient, createLinksCollection } = require("./typesense");

const app: Express = express();
const port = 3001;

const typesenseClient = getTypesenseClient();
createLinksCollection(typesenseClient);

// register middlewares
app.use(express.json());
app.use(cors());

app.get("/", (req: Request, res: Response) => {
  console.log("received request");
  res.json({ data: "Hello, world!" });
});

app.post("/", (req: Request, res: Response) => {
  const body = req.body.hello;
  res.send(JSON.stringify(body));
});

app.get("/links", (req: Request, res: Response) => {
  let linksRes = [];
  const linksRef = db.collection("links");
  linksRef
    .get()
    .then((snapshot) => {
      snapshot.forEach((doc) => {
        linksRes.push(doc.data());
      });

      res.json(linksRes);
    })
    .catch((error) => {
      console.log(error);
    });
});

app.post("/links", (req: Request, res: Response) => {
  const linkData = req.body;
  db.collection("links")
    .add(linkData)
    .then((res) => {
      console.log(`Added a new link with doc id: ${res.id}`);
      typesenseClient
        .collections("links")
        .documents()
        .create(linkData)
        .then((result) => {
          console.log("added a document to the links colelction:\n", result);
        });
    });
  res.status(200).send("Link has been added.");
});

app.post("/command_search", (req: Request, res: Response) => {
  const commandPayload = req.body;
});

app.post("/sessions", (req: Request, res: Response) => {
  const sessionData = req.body;
  console.log(sessionData);

  res.status(200).send("Session has been saved.");
});
app.listen(port, () => {
  console.log(`App is listening on ${port}`);
});
