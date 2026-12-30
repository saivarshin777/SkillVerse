import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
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
