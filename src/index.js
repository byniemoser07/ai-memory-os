import express from "express";
import cors from "cors";
import { prisma } from "./db.js";
import ingestRouter from "./routes/ingest.js";
import queryRouter from "./routes/query.js";
import chatRouter from "./routes/chat.js";
import { guard } from "./guard.js";

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("public"));
app.set("trust proxy", 1);
app.get("/ping", (req, res) => res.send("ok"));
app.use(guard);

app.use(ingestRouter);
app.use(queryRouter);
app.use(chatRouter);

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    res.status(500).json({ status: "error", message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));