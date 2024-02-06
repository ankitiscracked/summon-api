import cookieParser from "cookie-parser";
import cors from "cors";
import csurf from "csurf";
import "dotenv/config";
import express, { Express } from "express";
import asyncHandler from "express-async-handler";
import { BotError, webhookCallback } from "grammy";
import { registerEventListeners } from "./events/events";
import { logger } from "./logger";

import { requestUrlLogger } from "./middlewares/requestInfoMiddlewares";
import analyticsRouter from "./routes/analyticsRouter";
import appRouter from "./routes/appRouter";
import linkMixRouter from "./routes/linkMixRouter";
import linkRouter from "./routes/linkRouter";
import notesRouter from "./routes/notesRouter";
import projectRouter from "./routes/projectRouter";
import publicRouter from "./routes/publicRouter";
import sessRouter from "./routes/sessRouter";
import streamRouter from "./routes/streamsRouter";
import userRouter from "./routes/userRouter";
import telegramBot from "./services/telegramBot/telegramBotService";

const csrfMiddleware = csurf({ cookie: true });

const app: Express = express();
const port = 3001;

registerEventListeners();

// register middlewares
app.use(express.json());
app.use(cors());
app.use(cookieParser());

app.use("/public", publicRouter);
app.use("/bot", asyncHandler(webhookCallback(telegramBot, "express")));
// app.use(csrfMiddleware);
app.use(requestUrlLogger);


// register routers
app.use("/", appRouter);
app.use("/sess", sessRouter);
app.use("/links", linkRouter);
app.use("/projects", projectRouter);
app.use("/user", userRouter);
app.use("/analytics", analyticsRouter);
// app.use("/slack/events", slackAppRouter);
app.use("/notes", notesRouter);
app.use("/linkmixes", linkMixRouter);
app.use("/streams", streamRouter);

// global error handler
app.use((error, req, res, next) => {
  if (error instanceof BotError) {
    logger.error(
      error,
      "Failed while handling a request from the telegram bot"
    );
  } else {
    res.status(error.statusCode ?? 500);
    res.json({ error: error.message ?? "Internal server error" });
  }
});

let hostname = "127.0.0.1";
if (process.env.NODE_ENV === "production") {
  hostname = "0.0.0.0";
}

app.listen(port, hostname, () => {
  console.log(`App is listening on ${port}`);
});
