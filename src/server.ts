import express, { Express } from "express";
import { authMiddleware } from "./middlewares/authMiddleware";
import analyticsRouter from "./routes/analyticsRouter";
import appRouter from "./routes/appRouter";
import integrationRouter from "./routes/integrationRouter";
import linkRouter from "./routes/linkRouter";
import projectRouter from "./routes/projectRouter";
import recentItemsRouter from "./routes/recentItemsRouter";
import searchRouter from "./routes/searchRouter";
import sessRouter from "./routes/sessRouter";
import slackAppRouter from "./routes/slackAppRouter";
import userRouter from "./routes/userRouter";
import notesRouter from "./routes/notesRouter";
import linkMixRouter from "./routes/linkMixRouter";
import streamRouter from "./routes/streamsRouter";
import publicRouter from "./routes/publicRouter";

import {
  createLinksCollection,
  createSessionsCollection,
  createTagsCollection,
  createTopicsCollection,
  getTypesenseClient,
} from "./search/typesense";

import cookieParser from "cookie-parser";
import cors from "cors";
import csurf from "csurf";

const csrfMiddleware = csurf({ cookie: true });

const app: Express = express();
const port = 3001;

const typesenseClient = getTypesenseClient();
if (typesenseClient) {
  createLinksCollection(typesenseClient);
  createSessionsCollection(typesenseClient);
  createTopicsCollection(typesenseClient);
  createTagsCollection(typesenseClient);
}

// register middlewares
app.use(express.json());
app.use(cors());
app.use(cookieParser());
app.use("/public", publicRouter);
// app.use(csrfMiddleware);
app.use(authMiddleware);

// register routers
app.use("/", appRouter);
app.use("/sess", sessRouter);
app.use("/links", linkRouter);
app.use("/projects", projectRouter);
app.use("/recent", recentItemsRouter);
app.use("/integrations", integrationRouter);
app.use("/search", searchRouter);
app.use("/user", userRouter);
app.use("/analytics", analyticsRouter);
// app.use("/slack/events", slackAppRouter);
app.use("/notes", notesRouter);
app.use("/linkmixes", linkMixRouter);
app.use("/streams", streamRouter);

let hostname = "127.0.0.1";
if (process.env.NODE_ENV === "production") {
  hostname = "0.0.0.0";
}

app.listen(port, hostname, () => {
  console.log(`App is listening on ${port}`);
});
