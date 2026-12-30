import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../src/app.js";
import { User } from "../src/models.js";

const uri = process.env.TEST_MONGODB_URI;
if (!uri)
  throw new Error(
    "Set TEST_MONGODB_URI to a dedicated test MongoDB server or Atlas cluster. A uniquely named temporary database will be used and dropped.",
  );
const dbName = "skillverse_test_" + Date.now() + "_" + process.pid;
const app = createApp("test-only-secret-not-for-production-123456789");
before(async () => {
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
  await User.init();
});
after(async () => {
  if (mongoose.connection.readyState === 1)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
const auth = (r, t) => r.set("Authorization", "Bearer " + t);
test("complete API workflow with MongoDB: validation, login, isolation, CRUD, revision and persistence", async () => {
  await request(app).get("/api/health").expect(200);
  await request(app).get("/api/workspace").expect(401);
  await request(app)
    .post("/api/auth/register")
    .send({ name: "", email: "bad", password: "x" })
    .expect(400);
  const creds = {
    name: "Test Learner",
    email: "learner@example.test",
    password: "test-password",
  };
  const registered = await request(app)
    .post("/api/auth/register")
    .send(creds)
    .expect(201);
  const token = registered.body.token;
  assert.ok(token);
  assert.equal(registered.body.user.passwordHash, undefined);
  await request(app).post("/api/auth/register").send(creds).expect(409);
  await request(app)
    .post("/api/auth/login")
    .send({ ...creds, password: "bad-password" })
    .expect(401);
  const logged = await request(app)
    .post("/api/auth/login")
    .send(creds)
    .expect(200);
  assert.ok(logged.body.token);
  const doc = await User.findOne({ email: creds.email }).select(
    "+passwordHash",
  );
  assert.notEqual(doc.passwordHash, creds.password);
  const created = await auth(request(app).post("/api/subjects"), token)
    .send({ name: "Systems", color: "mint" })
    .expect(201);
  const subjectId = created.body.subjects[0].id;
  const first = await auth(request(app).post("/api/concepts"), token)
    .send({
      subjectId,
      title: "Processes",
      notes: "A process is a program in execution.",
    })
    .expect(201);
  const id = first.body.concepts[0].id;
  const second = await auth(request(app).post("/api/concepts"), token)
    .send({ subjectId, title: "Threads", prerequisites: [id] })
    .expect(201);
  const id2 = second.body.concepts[1].id;
  await auth(request(app).patch("/api/concepts/" + id2 + "/status"), token)
    .send({ status: "learning" })
    .expect(400);
  await auth(request(app).put("/api/concepts/" + id), token)
    .send({ ...first.body.concepts[0], prerequisites: [id2] })
    .expect(400);
  await auth(request(app).patch("/api/concepts/" + id + "/status"), token)
    .send({ status: "mastered" })
    .expect(200);
  const reviewed = await auth(
    request(app).post("/api/concepts/" + id + "/review"),
    token,
  )
    .send({ rating: "good" })
    .expect(200);
  assert.equal(reviewed.body.concepts[0].interval, 2);
  await auth(request(app).patch("/api/concepts/" + id2 + "/status"), token)
    .send({ status: "learning" })
    .expect(200);
  const fetched = await auth(
    request(app).get("/api/workspace"),
    logged.body.token,
  ).expect(200);
  assert.equal(
    fetched.body.concepts[0].notes,
    "A process is a program in execution.",
  );
  assert.equal(fetched.body.concepts[1].status, "learning");
  const other = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Other",
      email: "other@example.test",
      password: "test-password",
    })
    .expect(201);
  const empty = await auth(
    request(app).get("/api/workspace"),
    other.body.token,
  ).expect(200);
  assert.equal(empty.body.concepts.length, 0);
  await auth(
    request(app).delete("/api/concepts/" + id),
    other.body.token,
  ).expect(404);
  const del = await auth(
    request(app).delete("/api/concepts/" + id),
    token,
  ).expect(200);
  assert.deepEqual(del.body.concepts[0].prerequisites, []);
  await auth(request(app).delete("/api/subjects/" + subjectId), token).expect(
    200,
  );
  const sample = await auth(
    request(app).post("/api/workspace/sample"),
    token,
  ).expect(201);
  assert.equal(sample.body.concepts.length, 12);
  await auth(request(app).post("/api/workspace/sample"), token).expect(409);
});

test("login works after logout: register, then sign in with same credentials", async () => {
  const creds = {
    name: "Returning Learner",
    email: "Return@Example.Test",
    password: "return-password",
  };
  const registered = await request(app)
    .post("/api/auth/register")
    .send(creds)
    .expect(201);
  assert.ok(registered.body.token);

  // Case-insensitive email login after logout
  const logged = await request(app)
    .post("/api/auth/login")
    .send({ email: "return@example.test", password: creds.password })
    .expect(200);
  assert.ok(logged.body.token);
  assert.equal(logged.body.user.email, creds.email.toLowerCase());
  assert.equal(logged.body.user.passwordHash, undefined);

  // Wrong password still rejected
  await request(app)
    .post("/api/auth/login")
    .send({ ...creds, password: "wrong-password" })
    .expect(401);

  // Invalid email rejected
  await request(app)
    .post("/api/auth/login")
    .send({ email: "not-an-email", password: creds.password })
    .expect(401);

  // Stored hash is a real bcrypt hash that compares true
  const doc = await User.findOne({ email: creds.email }).select(
    "+passwordHash",
  );
  assert.ok(doc.passwordHash);
  assert.ok(await bcrypt.compare(creds.password, doc.passwordHash));
});

test("72-byte password boundary accepted via login", async () => {
  const longPassword = "a".repeat(72);
  await request(app)
    .post("/api/auth/register")
    .send({ name: "Boundary", email: "boundary@example.test", password: longPassword })
    .expect(201);
  await request(app)
    .post("/api/auth/login")
    .send({ email: "boundary@example.test", password: longPassword })
    .expect(200);
});

test("revision scheduling via API: interval progression, cap, and reset", async () => {
  const creds = {
    name: "Revision Tester",
    email: "revision@example.test",
    password: "revision-password",
  };
  const registered = await request(app)
    .post("/api/auth/register")
    .send(creds)
    .expect(201);
  const token = registered.body.token;

  const subj = await auth(request(app).post("/api/subjects"), token)
    .send({ name: "Test", color: "mint" })
    .expect(201);
  const subjectId = subj.body.subjects[0].id;

  const concept = await auth(request(app).post("/api/concepts"), token)
    .send({ subjectId, title: "Test Concept" })
    .expect(201);
  const conceptId = concept.body.concepts[0].id;

  // Master the concept
  await auth(request(app).patch("/api/concepts/" + conceptId + "/status"), token)
    .send({ status: "mastered" })
    .expect(200);

  // Initial review interval should be 1 day
  let ws = await auth(request(app).get("/api/workspace"), token).expect(200);
  let c = ws.body.concepts.find((x) => x.id === conceptId);
  assert.equal(c.interval, 1);

  // "good" rating -> interval doubles to 2
  await auth(request(app).post("/api/concepts/" + conceptId + "/review"), token)
    .send({ rating: "good" })
    .expect(200);
  ws = await auth(request(app).get("/api/workspace"), token).expect(200);
  c = ws.body.concepts.find((x) => x.id === conceptId);
  assert.equal(c.interval, 2);

  // "easy" rating -> interval triples to 6
  await auth(request(app).post("/api/concepts/" + conceptId + "/review"), token)
    .send({ rating: "easy" })
    .expect(200);
  ws = await auth(request(app).get("/api/workspace"), token).expect(200);
  c = ws.body.concepts.find((x) => x.id === conceptId);
  assert.equal(c.interval, 6);

  // Cap at 90: set interval to 60, "easy" -> 90 (not 180)
  await auth(
  request(app).post("/api/concepts/" + conceptId + "/review"),
  token
)
  .send({ rating: "easy" })
  .expect(200);

// Increase interval from 18 to 54
await auth(
  request(app).post("/api/concepts/" + conceptId + "/review"),
  token
)
  .send({ rating: "easy" })
  .expect(200);

  await auth(request(app).post("/api/concepts/" + conceptId + "/review"), token)
    .send({ rating: "easy" })
    .expect(200);
  ws = await auth(request(app).get("/api/workspace"), token).expect(200);
  c = ws.body.concepts.find((x) => x.id === conceptId);
  assert.equal(c.interval, 90);

  // "again" rating -> resets to 1
  await auth(request(app).post("/api/concepts/" + conceptId + "/review"), token)
    .send({ rating: "again" })
    .expect(200);
  ws = await auth(request(app).get("/api/workspace"), token).expect(200);
  c = ws.body.concepts.find((x) => x.id === conceptId);
  assert.equal(c.interval, 1);
});
