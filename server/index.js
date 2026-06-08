import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const dataDir = path.join(rootDir, "data");
const stateFile = path.join(dataDir, "app-state.json");
const distDir = path.join(rootDir, "dist");
const publicDir = path.join(rootDir, "public");
const port = Number(process.env.PORT || 8787);

const app = express();

app.use(express.json({ limit: "2mb" }));

app.use((_, response, next) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET,PUT,DELETE,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (_.method === "OPTIONS") {
    response.status(204).end();
    return;
  }

  next();
});

app.get("/api/health", (_, response) => {
  response.json({
    ok: true,
    storagePath: stateFile,
  });
});

app.get("/api/state", async (_, response) => {
  try {
    const raw = await fs.readFile(stateFile, "utf8");
    response.json(JSON.parse(raw));
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      response.status(404).json({ message: "No saved state yet." });
      return;
    }

    response.status(500).json({ message: "Could not load saved state." });
  }
});

app.put("/api/state", async (request, response) => {
  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(stateFile, JSON.stringify(request.body, null, 2));
    response.json({ ok: true, storagePath: stateFile });
  } catch {
    response.status(500).json({ message: "Could not save state." });
  }
});

app.delete("/api/state", async (_, response) => {
  try {
    await fs.rm(stateFile, { force: true });
    response.status(204).end();
  } catch {
    response.status(500).json({ message: "Could not clear state." });
  }
});

app.use(express.static(publicDir));

try {
  await fs.access(distDir);
  app.use(express.static(distDir));

  app.get("*", (request, response, next) => {
    if (request.path.startsWith("/api/")) {
      next();
      return;
    }

    response.sendFile(path.join(distDir, "index.html"));
  });
} catch {
  // In dev, Vite serves the frontend separately.
}

app.listen(port, () => {
  console.log(`Bass Practice Control Centre server listening on http://127.0.0.1:${port}`);
  console.log(`Saved app data path: ${stateFile}`);
});
