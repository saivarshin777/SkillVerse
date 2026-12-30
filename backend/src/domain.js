import { randomUUID } from "node:crypto";

export class DomainError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const bad = (message, status) => {
  throw new DomainError(message, status);
};
const string = (value, label, max, required = false) => {
  if (typeof value !== "string") bad(label + " must be text.");
  const result = value.trim();
  if ((required && !result) || result.length > max)
    bad(
      label +
        " must be " +
        (required ? "1–" : "at most ") +
        max +
        " characters.",
    );
  return result;
};
export const COLORS = ["violet", "mint", "amber", "blue", "rose"];
export const STATUSES = ["planned", "learning", "mastered"];
export const DAY = 86400000;
export const initialWorkspace = () => ({
  subjects: [],
  concepts: [],
  activities: [],
});
const record = (state, kind, title, now) => {
  state.activities.unshift({
    id: randomUUID(),
    kind,
    title,
    at: now.toISOString(),
  });
  state.activities = state.activities.slice(0, 500);
};
const subject = (state, id) =>
  state.subjects.find((x) => x.id === id) || bad("Subject not found.", 404);
const concept = (state, id) =>
  state.concepts.find((x) => x.id === id) || bad("Concept not found.", 404);
export const isUnlocked = (state, item) =>
  item.prerequisites.every((id) =>
    state.concepts.some((x) => x.id === id && x.status === "mastered"),
  );

function subjectFields(input) {
  const name = string(input.name, "Subject name", 60, true);
  const description = string(input.description ?? "", "Description", 300);
  if (!COLORS.includes(input.color)) bad("Choose a valid subject color.");
  return { name, description, color: input.color };
}
function conceptFields(state, input, id) {
  subject(state, input.subjectId);
  const title = string(input.title, "Concept title", 80, true);
  const description = string(input.description ?? "", "Description", 500);
  const notes = string(input.notes ?? "", "Notes", 12000);
  const resource = string(input.resource ?? "", "Resource URL", 500);
  if (resource) {
    try {
      if (!["https:", "http:"].includes(new URL(resource).protocol))
        throw Error();
    } catch {
      bad("Enter a valid HTTP or HTTPS resource URL.");
    }
  }
  const prerequisites = input.prerequisites ?? [];
  if (
    !Array.isArray(prerequisites) ||
    prerequisites.length > 30 ||
    prerequisites.some((x) => typeof x !== "string")
  )
    bad("Invalid prerequisites.");
  const unique = [...new Set(prerequisites)];
  for (const p of unique) {
    if (p === id || concept(state, p).subjectId !== input.subjectId)
      bad("Prerequisites must be other concepts in this subject.");
  }
  // A depth-first search from each proposed prerequisite detects a cycle.
  const reaches = (current, seen = new Set()) => {
    if (current === id) return true;
    if (seen.has(current)) return false;
    seen.add(current);
    return (
      state.concepts.find((x) => x.id === current)?.prerequisites ?? []
    ).some((p) => reaches(p, seen));
  };
  if (unique.some((p) => reaches(p)))
    bad("This connection would create a circular prerequisite.");
  return {
    title,
    description,
    notes,
    resource,
    subjectId: input.subjectId,
    prerequisites: unique,
  };
}
export function mutate(state, action, id, input = {}, now = new Date()) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    bad("Expected a JSON object.");
  switch (action) {
    case "subjectCreate": {
      if (state.subjects.length >= 40) bad("Maximum 40 subjects.");
      const fields = subjectFields(input);
      if (
        state.subjects.some(
          (s) => s.name.toLowerCase() === fields.name.toLowerCase(),
        )
      )
        bad("A subject with this name already exists.", 409);
      state.subjects.push({
        id: randomUUID(),
        ...fields,
        createdAt: now.toISOString(),
      });
      record(state, "subject", fields.name, now);
      break;
    }
    case "subjectUpdate": {
      const item = subject(state, id);
      const fields = subjectFields(input);
      if (
        state.subjects.some(
          (s) =>
            s.id !== id && s.name.toLowerCase() === fields.name.toLowerCase(),
        )
      )
        bad("A subject with this name already exists.", 409);
      Object.assign(item, fields);
      break;
    }
    case "subjectDelete":
      subject(state, id);
      state.subjects = state.subjects.filter((x) => x.id !== id);
      state.concepts = state.concepts.filter((x) => x.subjectId !== id);
      break;
    case "conceptCreate": {
      if (state.concepts.length >= 500) bad("Maximum 500 concepts.");
      const newId = randomUUID();
      const fields = conceptFields(state, input, newId);
      state.concepts.push({
        id: newId,
        ...fields,
        status: "planned",
        mastery: 0,
        dueAt: null,
        interval: 0,
        createdAt: now.toISOString(),
      });
      record(state, "concept", fields.title, now);
      break;
    }
    case "conceptUpdate": {
      const item = concept(state, id);
      if (input.subjectId !== item.subjectId)
        bad("Moving concepts between subjects is not supported.");
      const fields = conceptFields(state, input, id);
      if (
        item.status !== "planned" &&
        fields.prerequisites.some(
          (p) => concept(state, p).status !== "mastered",
        )
      )
        bad("An active concept cannot have incomplete prerequisites.");
      Object.assign(item, fields);
      break;
    }
    case "conceptDelete":
      concept(state, id);
      state.concepts = state.concepts.filter((x) => x.id !== id);
      state.concepts.forEach((x) => {
        x.prerequisites = x.prerequisites.filter((p) => p !== id);
      });
      break;
    case "status": {
      const item = concept(state, id);
      if (!STATUSES.includes(input.status)) bad("Invalid learning status.");
      if (input.status !== "planned" && !isUnlocked(state, item))
        bad("Master the prerequisites first.");
      if (
        item.status === "mastered" &&
        input.status !== "mastered" &&
        state.concepts.some(
          (x) => x.status !== "planned" && x.prerequisites.includes(id),
        )
      )
        bad("Reset dependent active concepts first.");
      if (item.status === input.status) break;
      item.status = input.status;
      item.mastery = { planned: 0, learning: 50, mastered: 100 }[input.status];
      item.interval = input.status === "mastered" ? 1 : 0;
      item.dueAt = item.interval
        ? new Date(now.getTime() + DAY).toISOString()
        : null;
      record(state, input.status, item.title, now);
      break;
    }
    case "review": {
      const item = concept(state, id);
      if (item.status !== "mastered")
        bad("Master this topic before scheduling reviews.");
      if (!["again", "good", "easy"].includes(input.rating))
        bad("Invalid review rating.");
      item.interval =
        input.rating === "again"
          ? 1
          : Math.min(
              90,
              Math.max(1, item.interval) * (input.rating === "easy" ? 3 : 2),
            );
      item.dueAt = new Date(now.getTime() + item.interval * DAY).toISOString();
      record(state, "review", item.title, now);
      break;
    }
    default:
      bad("Unknown action.", 404);
  }
  return state;
}
export function starterWorkspace(now = new Date()) {
  const s = initialWorkspace();
  mutate(
    s,
    "subjectCreate",
    null,
    {
      name: "Machine Learning",
      description: "From mathematical foundations to intelligent systems.",
      color: "violet",
    },
    now,
  );
  mutate(
    s,
    "subjectCreate",
    null,
    {
      name: "Full-stack Engineering",
      description: "Build reliable products from interface to database.",
      color: "mint",
    },
    now,
  );
  const a = s.subjects[0].id,
    b = s.subjects[1].id;
  const add = (
    subjectId,
    title,
    description,
    prerequisites = [],
    status = "planned",
    notes = "",
  ) => {
    mutate(
      s,
      "conceptCreate",
      null,
      { subjectId, title, description, prerequisites, notes },
      now,
    );
    const id = s.concepts.at(-1).id;
    if (status !== "planned") mutate(s, "status", id, { status }, now);
    return id;
  };
  const l = add(
    a,
    "Linear algebra",
    "Vectors, matrices and transformations.",
    [],
    "mastered",
    "A matrix is a linear transformation. Practice matrix multiplication and eigenvectors.",
  );
  const p = add(
    a,
    "Probability",
    "Uncertainty, distributions and Bayes rule.",
    [],
    "mastered",
    "Review conditional probability and expectation.",
  );
  const py = add(
    a,
    "Python & NumPy",
    "Numerical computing and vectorization.",
    [],
    "mastered",
  );
  const r = add(
    a,
    "Linear regression",
    "Fit a line by minimizing prediction error.",
    [l, py],
    "learning",
  );
  const c = add(
    a,
    "Classification",
    "Predict discrete labels with supervised learning.",
    [p, py],
  );
  const g = add(
    a,
    "Gradient descent",
    "Iteratively optimize a differentiable objective.",
    [l],
  );
  add(a, "Neural networks", "Combine learned representations in layers.", [
    r,
    c,
    g,
  ]);
  const j = add(
    b,
    "JavaScript",
    "Core syntax, async functions and modules.",
    [],
    "mastered",
  );
  const react = add(
    b,
    "React",
    "Components, state and composition.",
    [j],
    "learning",
  );
  const api = add(
    b,
    "REST APIs",
    "Design resource endpoints and HTTP responses.",
    [j],
    "learning",
  );
  add(b, "MongoDB", "Document modelling and persistence.", [api]);
  add(b, "Full-stack project", "Connect UI, APIs and persistent data.", [
    react,
    api,
  ]);
  // Seed one due review, with explicit sample data rather than fabricated user history.
  s.concepts[0].dueAt = now.toISOString();
  s.activities = [];
  return s;
}
