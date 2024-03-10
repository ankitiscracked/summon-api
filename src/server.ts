import cookieParser from "cookie-parser";
import cors from "cors";
import csurf from "csurf";
import "dotenv/config";
import express, { Express, NextFunction, Request, Response } from "express";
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
import searchRouter from "./routes/searchRouter";
import integrationRouter from "./routes/integrationRouter";
import telegramBot from "./services/telegramBot/telegramBotService";
import { ZodError } from "zod";

const app: Express = express();
const port = 3001;

registerEventListeners();

// request level middlewares
app.use(express.json());
app.use(cors());
app.use(cookieParser());
app.use(requestUrlLogger);

app.use("/public", publicRouter);
app.use("/bot", asyncHandler(webhookCallback(telegramBot, "express")));


app.use("/integration", integrationRouter);

// authenticated routes
app.use(appRouter);
app.use("/sess", sessRouter);
app.use("/links", linkRouter);
app.use("/projects", projectRouter);
app.use("/user", userRouter);
app.use("/analytics", analyticsRouter);
// app.use("/slack/events", slackAppRouter);
app.use("/notes", notesRouter);
app.use("/linkmixes", linkMixRouter);
app.use("/streams", streamRouter);
app.use("/search", searchRouter);

// global error handler
app.use((error: any, req: Request, res: Response, next: NextFunction) => {
  if (error instanceof ZodError) {
    logger.error(error, "Validation failed for request");

    res.status(400).json({
      error: error.errors
        .map((e) => {
          if (e.code == "invalid_type") {
            return `${e.path} contains an invalid value: ${e.received}`;
          }
        })
        .join("\n"),
    });
  } else if (error instanceof BotError) {
    logger.error(
      error,
      "Failed while handling a request from the telegram bot"
    );
    res.status(500).send();
  } else {
    logger.error(error, "Failed while handling a request");
    res
      .status(error.statusCode ?? 500)
      .json({ error: error.message ?? "Internal server error" });
  }
});

let hostname = "127.0.0.1";
if (process.env.NODE_ENV === "production") {
  hostname = "0.0.0.0";
}

app.listen(port, hostname, () => {
  console.log(`App is listening on ${port}`);
});
