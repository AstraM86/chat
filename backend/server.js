import { randomUUID } from "node:crypto";
import http from "node:http";
import bodyParser from "body-parser";
import cors from "cors";
import express from "express";
import pino from "pino";
import pinoPretty from "pino-pretty";
import WebSocket, { WebSocketServer } from "ws";

const app = express();
const logger = pino(pinoPretty());

app.use(cors());
app.use(bodyParser.json({
  type(req) { return true; },
  encoding: 'utf8'
}));
app.use((req, res, next) => {
  res.setHeader("Content-Type", "application/json");
  next();
});

const userState = [];
app.post("/new-user", async (request, response) => {
  if (Object.keys(request.body).length === 0) {
    return response.status(400).send(JSON.stringify({ status: "error", message: "This name is already taken!" })).end();
  }
  const { name } = request.body;
  const isExist = userState.find((user) => user.name === name);
  if (!isExist) {
    const newUser = { id: randomUUID(), name: name };
    userState.push(newUser);
    logger.info(`New user created: ${JSON.stringify(newUser)}`);
    return response.send(JSON.stringify({ status: "ok", user: newUser })).end();
  } else {
    logger.error(`User with name "${name}" already exist`);
    return response.status(409).send(JSON.stringify({ status: "error", message: "This name is already taken!" })).end();
  }
});

const server = http.createServer(app);
const wsServer = new WebSocketServer({ server });

wsServer.on("connection", (ws) => {
  ws.on("message", (msg, isBinary) => {
    const receivedMSG = JSON.parse(msg.toString('utf8'));
    logger.info(`Message received: ${JSON.stringify(receivedMSG)}`);
    if (receivedMSG.type === "exit") {
      const idx = userState.findIndex((user) => user.name === receivedMSG.user.name);
      userState.splice(idx, 1);
      [...wsServer.clients].filter((o) => o.readyState === WebSocket.OPEN)
        .forEach((o) => o.send(JSON.stringify(userState)));
      logger.info(`User with name "${receivedMSG.user.name}" has been deleted`);
      return;
    }
    if (receivedMSG.type === "send") {
      [...wsServer.clients].filter((o) => o.readyState === WebSocket.OPEN)
        .forEach((o) => o.send(msg, { binary: isBinary }));
      logger.info("Message sent to all users");
    }
  });
  [...wsServer.clients].filter((o) => o.readyState === WebSocket.OPEN)
    .forEach((o) => o.send(JSON.stringify(userState)));
});

const port = process.env.PORT || 3000;
server.listen(port, () => logger.info(`Server started on http://localhost:${port}`));
