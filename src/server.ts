import express, { Express, Request, Response } from "express";
import appRouter from "./routes/appRouter";
import linkRouter from "./routes/linkRouter";
import projectRouter from "./routes/projectRouter";
import recentObjectsRouter from "./routes/recentObjectRouter";
import integrationRouter from "./routes/integrationRouter";
import sessRouter from "./routes/sessRouter";
import searchRouter from "./routes/searchRouter";
import {
  createLinksCollection,
  createProjectsCollection,
  createSessionsCollection,
  getTypesenseClient,
} from "./search/typesense";

const cors = require("cors");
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
app.use("/sessions", sessRouter);
app.use("/links", linkRouter);
app.use("/projects", projectRouter);
app.use("/recent", recentObjectsRouter);
app.use("/integrations", integrationRouter);
app.use("/search", searchRouter);

app.post("/command_search", (req: Request, res: Response) => {
  const commandPayload = req.body;
});

app.listen(port, () => {
  console.log(`App is listening on ${port}`);
});
