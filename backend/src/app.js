import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { User } from "./models.js";
import {
  DomainError,
  initialWorkspace,
  mutate,
  starterWorkspace,
} from "./domain.js";

export function createApp(secret) {
  if (typeof secret !== "string" || secret.length < 32)
    throw Error("JWT_SECRET must be at least 32 characters.");
  const app = express();
  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: "256kb" }));
  app.get("/api/health", (_req, res) =>
    res
      .status(mongoose.connection.readyState === 1 ? 200 : 503)
      .json({
        status:
          mongoose.connection.readyState === 1 ? "ok" : "database unavailable",
      }),
  );
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Try again later." },
  });
  const profile = (u) => ({ id: u.id, name: u.name, email: u.email });
  const session = (u, res, status = 200) =>
    res
      .status(status)
      .json({
        user: profile(u),
        token: jwt.sign({ sub: u.id }, secret, {
          expiresIn: "8h",
          algorithm: "HS256",
        }),
      });
  app.post("/api/auth/register", authLimit, async (req, res) => {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 60)
      throw new DomainError("Name must contain 1–60 characters.");
    if (
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    )
      throw new DomainError("Enter a valid email address.");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      throw new DomainError(
        "Password must be at least 8 characters and at most 72 UTF-8 bytes.",
      );
    const u = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 12),
      workspace: initialWorkspace(),
    });
    session(u, res, 201);
  });
  app.post("/api/auth/login", authLimit, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof password !== "string" ||
    Buffer.byteLength(password) > 72
  ) {
    throw new DomainError("Invalid email or password.", 401);
  }

  const u = await User.findOne(
    { email: email.trim().toLowerCase() },
    { name: 1, email: 1, passwordHash: 1 }
  );

  if (
    !u ||
    typeof u.passwordHash !== "string" ||
    !(await bcrypt.compare(password, u.passwordHash))
  ) {
    throw new DomainError("Invalid email or password.", 401);
  }

  session(u, res);
});

  app.use("/api", async (req, res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    let id;
    try {
      id = jwt.verify(token, secret, { algorithms: ["HS256"] }).sub;
    } catch {
      throw new DomainError("Please sign in again.", 401);
    }
    if (!mongoose.isValidObjectId(id))
      throw new DomainError("Invalid session.", 401);
    req.user = await User.findById(id);
    if (!req.user) throw new DomainError("Account not found.", 401);
    next();
  });
  app.get("/api/workspace", (req, res) =>
    res.json({ user: profile(req.user), ...req.user.workspace }),
  );
  const save = async (req, res, action, status = 200) => {
    const w = structuredClone(req.user.workspace);
    if (action === "seed") {
      if (w.subjects.length || w.concepts.length)
        throw new DomainError(
          "Sample data can only be added to an empty workspace.",
          409,
        );
      req.user.workspace = starterWorkspace();
    } else
      req.user.workspace = mutate(w, action, req.params.id, req.body ?? {});
    req.user.markModified("workspace");
    await req.user.save();
    res.status(status).json({ user: profile(req.user), ...req.user.workspace });
  };
  for (const [method, route, action, status] of [
    ["post", "/api/workspace/sample", "seed", 201],
    ["post", "/api/subjects", "subjectCreate", 201],
    ["put", "/api/subjects/:id", "subjectUpdate"],
    ["delete", "/api/subjects/:id", "subjectDelete"],
    ["post", "/api/concepts", "conceptCreate", 201],
    ["put", "/api/concepts/:id", "conceptUpdate"],
    ["delete", "/api/concepts/:id", "conceptDelete"],
    ["patch", "/api/concepts/:id/status", "status"],
    ["post", "/api/concepts/:id/review", "review"],
  ])
    app[method](route, (req, res) => save(req, res, action, status));
  app.use("/api", (_req, res) =>
    res.status(404).json({ message: "API endpoint not found." }),
  );
  const dist = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
  if (existsSync(path.join(dist, "index.html"))) {
    app.use(express.static(dist));
    app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
  }
  app.use((err, _req, res, _next) => {
    if (err.code === 11000)
      return res
        .status(409)
        .json({ message: "This email is already registered." });
    if (err.name === "VersionError")
      return res
        .status(409)
        .json({
          message:
            "Workspace changed in another request. Refresh and try again.",
        });
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ message: "Invalid JSON body." });
    if (err.type === "entity.too.large")
      return res.status(413).json({ message: "Request too large." });
    if (err instanceof DomainError)
      return res.status(err.status).json({ message: err.message });
    console.error(err.name, err.message);
    res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  });
  return app;
}
