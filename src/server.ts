import express, { Express, Request, Response } from "express";
const cors = require("cors");
import {
  getTypesenseClient,
  createLinksCollection,
  createSessionsCollection,
  createProjectsCollection,
} from "./search/typesense";
import linkRouter from "./routes/linkRouter";
import sessionRouter from "./routes/sessionRouter";
import projectRouter from "./routes/projectRouter";
import recentObjectsRouter from "./routes/recentObjectRouter";
import appRouter from "./routes/appRouter";
import { authMiddleware } from "./middlewares/authMiddleware";

const app: Express = express();
const port = 3001;

const typesenseClient = getTypesenseClient();
createLinksCollection(typesenseClient);
createSessionsCollection(typesenseClient);
createProjectsCollection(typesenseClient);

// register middlewares
app.use(express.json());
app.use(cors());
// app.use(authMiddleware);

app.use("/", appRouter);
app.use("/links", linkRouter);
app.use("/sessions", sessionRouter);
app.use("/projects", projectRouter);
app.use("/recent", recentObjectsRouter);

app.post("/", (req: Request, res: Response) => {
  res.status(200).json({ data: "hello, world" });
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
