import test from "node:test";
import assert from "node:assert/strict";
import {
  initialWorkspace,
  mutate,
  starterWorkspace,
  isUnlocked,
  DAY,
} from "../src/domain.js";
const now = new Date("2026-01-01T00:00:00Z");
function setup() {
  const w = initialWorkspace();
  mutate(w, "subjectCreate", null, { name: "Math", color: "mint" }, now);
  const subjectId = w.subjects[0].id;
  const add = (title, prerequisites = []) => {
    mutate(w, "conceptCreate", null, { subjectId, title, prerequisites }, now);
    return w.concepts.at(-1);
  };
  return { w, subjectId, add };
}
test("create, update and delete subject; cascade concepts", () => {
  const { w, subjectId, add } = setup();
  add("Vectors");
  mutate(
    w,
    "subjectUpdate",
    subjectId,
    { name: "Linear Algebra", color: "blue" },
    now,
  );
  assert.equal(w.subjects[0].name, "Linear Algebra");
  mutate(w, "subjectDelete", subjectId, {}, now);
  assert.equal(w.subjects.length, 0);
  assert.equal(w.concepts.length, 0);
});
test("subject field validation and duplicate names", () => {
  const { w } = setup();
  assert.throws(
    () => mutate(w, "subjectCreate", null, { name: " math ", color: "mint" }),
    /already exists/,
  );
  assert.throws(
    () => mutate(w, "subjectCreate", null, { name: "", color: "mint" }),
    /characters/,
  );
  assert.throws(
    () =>
      mutate(w, "subjectCreate", null, { name: "Science", color: "invalid" }),
    /color/,
  );
});
test("prerequisites unlock only after mastery; active dependents prevent reset", () => {
  const { w, add } = setup();
  const a = add("Vectors"),
    b = add("Matrices", [a.id]);
  assert.equal(isUnlocked(w, b), false);
  assert.throws(
    () => mutate(w, "status", b.id, { status: "learning" }),
    /prerequisites/,
  );
  mutate(w, "status", a.id, { status: "mastered" }, now);
  assert.equal(isUnlocked(w, b), true);
  mutate(w, "status", b.id, { status: "learning" }, now);
  assert.throws(
    () => mutate(w, "status", a.id, { status: "planned" }),
    /dependent/,
  );
});
test("reject circular, self and cross-subject prerequisites", () => {
  const { w, add } = setup();
  const a = add("A"),
    b = add("B", [a.id]),
    c = add("C", [b.id]);
  assert.throws(
    () => mutate(w, "conceptUpdate", a.id, { ...a, prerequisites: [c.id] }),
    /circular/,
  );
  assert.throws(
    () => mutate(w, "conceptUpdate", a.id, { ...a, prerequisites: [a.id] }),
    /other concepts/,
  );
  mutate(w, "subjectCreate", null, { name: "Other", color: "blue" }, now);
  assert.throws(
    () =>
      mutate(w, "conceptCreate", null, {
        subjectId: w.subjects[1].id,
        title: "D",
        prerequisites: [a.id],
      }),
    /same|subject/,
  );
});
test("review intervals double, triple, reset and cap", () => {
  const { w, add } = setup();
  const a = add("A");
  assert.throws(
    () => mutate(w, "review", a.id, { rating: "good" }, now),
    /Master/,
  );
  mutate(w, "status", a.id, { status: "mastered" }, now);
  assert.equal(a.dueAt, new Date(+now + DAY).toISOString());
  mutate(w, "review", a.id, { rating: "good" }, now);
  assert.equal(a.interval, 2);
  mutate(w, "review", a.id, { rating: "easy" }, now);
  assert.equal(a.interval, 6);
  a.interval = 60;
  mutate(w, "review", a.id, { rating: "easy" }, now);
  assert.equal(a.interval, 90);
  mutate(w, "review", a.id, { rating: "again" }, now);
  assert.equal(a.interval, 1);
});
test("delete concept cleans edges; unsafe link rejected", () => {
  const { w, add } = setup();
  const a = add("A"),
    b = add("B", [a.id]);
  assert.throws(
    () =>
      mutate(w, "conceptUpdate", b.id, {
        ...b,
        resource: "javascript:alert(1)",
      }),
    /valid HTTP/,
  );
  mutate(w, "conceptDelete", a.id, {}, now);
  assert.deepEqual(b.prerequisites, []);
});
test("sample is valid, includes mastered and learning items and due review", () => {
  const w = starterWorkspace(now);
  assert.equal(w.subjects.length, 2);
  assert.equal(w.concepts.length, 12);
  assert.equal(w.activities.length, 0);
  assert.ok(
    w.concepts.some(
      (c) => c.status === "mastered" && c.dueAt === now.toISOString(),
    ),
  );
  assert.ok(
    w.concepts
      .filter((c) => c.status !== "planned")
      .every((c) => isUnlocked(w, c)),
  );
});
