const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const { WebSocketServer } = require("ws");
const { runSharpPredict, validateSharpCli } = require("./sharpBridge");
const { renderSequenceFromCameraPath } = require("./renderJob");
const { parsePlyBuffer } = require("../common/ply");

const PORT = process.env.PORT || process.env.SHARP_AE_PORT || 3478;
const ROOT = path.resolve(__dirname, "..");
const DATA_ROOT = path.join(ROOT, ".sharp-ae-data");
const INPUT_ROOT = path.join(DATA_ROOT, "inputs");
const OUTPUT_ROOT = path.join(DATA_ROOT, "outputs");
const RENDER_ROOT = path.join(DATA_ROOT, "renders");

[DATA_ROOT, INPUT_ROOT, OUTPUT_ROOT, RENDER_ROOT].forEach((dir) => {
  fs.mkdirSync(dir, { recursive: true });
});

const upload = multer({ dest: INPUT_ROOT });
const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/renders", express.static(RENDER_ROOT));
app.use("/outputs", express.static(OUTPUT_ROOT));
app.use("/panel", express.static(path.join(ROOT, "panel")));
app.use("/common", express.static(path.join(ROOT, "common")));
app.use("/web", express.static(path.join(ROOT, "web")));

const clients = new Set();

function clampInteger(value, fallback, min, max) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }

  return Math.max(min, Math.min(max, parsed));
}

function broadcast(message) {
  const serialized = JSON.stringify(message);
  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(serialized);
    }
  }
}

app.get("/health", async (_req, res) => {
  const sharp = await validateSharpCli();
  res.json({
    ok: true,
    sharp,
    dataRoot: DATA_ROOT
  });
});

app.get("/api/ply", (req, res) => {
  const requestedPath = req.query.path;
  if (!requestedPath) {
    return res.status(400).json({ error: "Missing path query parameter." });
  }

  const normalized = path.resolve(String(requestedPath));
  const allowedRoot = OUTPUT_ROOT.endsWith(path.sep) ? OUTPUT_ROOT : OUTPUT_ROOT + path.sep;
  if (!(normalized === OUTPUT_ROOT || normalized.startsWith(allowedRoot))) {
    return res.status(403).json({ error: "PLY path is outside the SHARP output directory." });
  }

  if (!fs.existsSync(normalized)) {
    return res.status(404).json({ error: "PLY file not found." });
  }

  res.sendFile(normalized);
});

app.get("/api/scene-file", (req, res) => {
  const requestedPath = req.query.path;
  if (!requestedPath) {
    return res.status(400).json({ error: "Missing path query parameter." });
  }

  const normalized = path.resolve(String(requestedPath));
  const allowedRoot = OUTPUT_ROOT.endsWith(path.sep) ? OUTPUT_ROOT : OUTPUT_ROOT + path.sep;
  if (!(normalized === OUTPUT_ROOT || normalized.startsWith(allowedRoot))) {
    return res.status(403).json({ error: "Scene path is outside the SHARP output directory." });
  }

  if (!fs.existsSync(normalized)) {
    return res.status(404).json({ error: "Scene file not found." });
  }

  res.sendFile(normalized);
});

app.get("/api/preview-data", (req, res) => {
  try {
    const requestedPath = req.query.path;
    if (!requestedPath) {
      return res.status(400).json({ error: "Missing path query parameter." });
    }

    const normalized = path.resolve(String(requestedPath));
    const allowedRoot = OUTPUT_ROOT.endsWith(path.sep) ? OUTPUT_ROOT : OUTPUT_ROOT + path.sep;
    if (!(normalized === OUTPUT_ROOT || normalized.startsWith(allowedRoot))) {
      return res.status(403).json({ error: "PLY path is outside the SHARP output directory." });
    }

    if (!fs.existsSync(normalized)) {
      return res.status(404).json({ error: "PLY file not found." });
    }

    const maxPoints = clampInteger(req.query.maxPoints, 12000, 2000, 100000);
    const parsed = parsePlyBuffer(fs.readFileSync(normalized), { maxVertices: maxPoints });
    res.json({
      ok: true,
      path: normalized,
      maxPoints,
      vertexCount: parsed.header.vertexCount,
      sampleCount: parsed.vertices.length,
      points: parsed.vertices
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/generate", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Missing image upload." });
    }

    const shotId = `${Date.now()}`;
    const shotInputDir = path.join(INPUT_ROOT, shotId);
    const shotOutputDir = path.join(OUTPUT_ROOT, shotId);
    fs.mkdirSync(shotInputDir, { recursive: true });
    fs.mkdirSync(shotOutputDir, { recursive: true });

    const inputImagePath = path.join(shotInputDir, req.file.originalname);
    fs.renameSync(req.file.path, inputImagePath);

    broadcast({ type: "status", stage: "sharp:start", shotId });

    const result = await runSharpPredict({
      inputImagePath,
      outputDir: shotOutputDir,
      checkpoint: req.body.checkpoint || ""
    });

    broadcast({ type: "status", stage: "sharp:done", shotId, result });

    res.json({
      shotId,
      inputImagePath,
      outputDir: shotOutputDir,
      plyPath: result.plyPath,
      logs: result.logs
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

app.post("/api/import-scene", upload.single("scene"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Missing scene upload." });
    }

    const ext = path.extname(req.file.originalname || "").toLowerCase();
    if (![".ply", ".splat", ".spz"].includes(ext)) {
      return res.status(400).json({ error: "Unsupported scene file. Use .ply, .splat, or .spz." });
    }

    const shotId = `${Date.now()}`;
    const shotOutputDir = path.join(OUTPUT_ROOT, shotId);
    fs.mkdirSync(shotOutputDir, { recursive: true });

    const scenePath = path.join(shotOutputDir, req.file.originalname);
    fs.renameSync(req.file.path, scenePath);

    res.json({
      ok: true,
      shotId,
      outputDir: shotOutputDir,
      scenePath,
      sceneType: ext.slice(1),
      plyPath: ext === ".ply" ? scenePath : ""
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/render-sequence", async (req, res) => {
  try {
    const { shotId, plyPath, comp, renderQuality, imageFormat } = req.body;
    if (!shotId || !plyPath || !comp) {
      return res.status(400).json({ error: "shotId, plyPath, and comp are required." });
    }

    const renderDir = path.join(RENDER_ROOT, shotId);
    fs.mkdirSync(renderDir, { recursive: true });

    broadcast({ type: "status", stage: "render:start", shotId });

    const renderResult = await renderSequenceFromCameraPath({
      plyPath,
      renderDir,
      comp,
      renderQuality,
      imageFormat
    });

    broadcast({ type: "status", stage: "render:done", shotId, renderResult });

    res.json(renderResult);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/studio", (_req, res) => {
  res.sendFile(path.join(ROOT, "web", "index.html"));
});

app.get("/embed", (_req, res) => {
  res.sendFile(path.join(ROOT, "web", "embed.html"));
});

app.get("/", (_req, res) => {
  res.redirect("/studio");
});

const server = require("http").createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(0);
    return;
  }

  console.error(error);
  process.exit(1);
});

server.on("upgrade", (request, socket, head) => {
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit("connection", ws, request);
  });
});

wss.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use.`);
    process.exit(0);
    return;
  }

  console.error(error);
});

wss.on("connection", (socket) => {
  clients.add(socket);
  socket.send(JSON.stringify({ type: "ready" }));
  socket.on("close", () => clients.delete(socket));
});

server.listen(PORT, () => {
  console.log(`SHARP AE bridge listening on http://127.0.0.1:${PORT}`);
});
