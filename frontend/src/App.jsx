import React, { useEffect, useMemo, useState } from "react";
import {
  Orbit,
  LayoutGrid,
  Network,
  Route,
  NotebookPen,
  CalendarClock,
  ChartNoAxesCombined,
  Plus,
  ArrowUpRight,
  ArrowRight,
  Search,
  Check,
  Lock,
  BookOpen,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  X,
  Target,
  Sparkles,
  Clock,
  Layers,
  Minus,
  Maximize2,
  Trash2,
  Pencil,
  Link as LinkIcon,
  RefreshCw,
  Activity,
  Compass,
} from "lucide-react";
import { api, setToken, hasToken } from "./api.js";

const colors = {
  violet: "#a99af7",
  mint: "#76d8b6",
  amber: "#f3c47c",
  blue: "#82baf8",
  rose: "#ed98b8",
};
const nav = [
  ["Overview", LayoutGrid],
  ["Knowledge map", Network],
  ["Roadmaps", Route],
  ["Notes", NotebookPen],
  ["Review queue", CalendarClock],
  ["Insights", ChartNoAxesCombined],
];
const statusLabels = {
  planned: "Not started",
  learning: "In progress",
  mastered: "Mastered",
};
const unlocked = (c, all) =>
  c.prerequisites.every((id) =>
    all.some((x) => x.id === id && x.status === "mastered"),
  );
const due = (c) =>
  c.status === "mastered" && c.dueAt && new Date(c.dueAt) <= new Date();
const dateLabel = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })
    : "Not scheduled";
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const dateKey = (d) => new Date(d).toLocaleDateString("en-CA");
const progress = (cs) =>
  pct(cs.filter((c) => c.status === "mastered").length, cs.length);
const label = (c) => statusLabels[c.status];
const initials = (n) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");
function Logo() {
  return (
    <div className="brand">
      <span className="brand-icon">
        <Orbit size={24} />
      </span>
      <span>
        skill<span className="brand-accent">verse.</span>
      </span>
    </div>
  );
}
function Pill({ c, all }) {
  const locked = c.status === "planned" && !unlocked(c, all);
  return (
    <span className={"pill " + (locked ? "locked" : c.status)}>
      {locked ? (
        <Lock size={12} />
      ) : c.status === "mastered" ? (
        <Check size={12} />
      ) : (
        <span className="dot" />
      )}
      {locked ? "Prerequisite locked" : label(c)}
    </span>
  );
}
function Empty({ icon: Icon = BookOpen, title, body, action }) {
  return (
    <div className="empty">
      <span>
        <Icon size={28} />
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action}
    </div>
  );
}
function Button({
  children,
  onClick,
  variant = "",
  disabled = false,
  type = "button",
  className = "",
}) {
  return (
    <button
      type={type}
      className={"btn " + variant + " " + className}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
function Auth({ onLogin }) {
  const [mode, setMode] = useState("register"),
    [form, setForm] = useState({ name: "", email: "", password: "" }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api("/auth/" + mode, "POST", form);
      setToken(r.token);
      onLogin(r.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth">
      <div className="auth-art">
        <Logo />
        <div className="auth-orbits">
          <div className="ring r1" />
          <div className="ring r2" />
          <div className="ring r3" />
          <div className="planet center">
            <Orbit size={52} />
          </div>
          <div className="planet p1">
            <Network size={25} />
          </div>
          <div className="planet p2">
            <BookOpen size={25} />
          </div>
          <div className="planet p3">
            <Target size={25} />
          </div>
          <div className="planet p4">
            <Sparkles size={22} />
          </div>
        </div>
        <div className="auth-copy">
          <div className="eyebrow">
            <span className="dot" /> YOUR KNOWLEDGE, CONNECTED
          </div>
          <h1>
            Learning is a<br /> universe.
            <br />
            <em>Explore yours.</em>
          </h1>
          <p>
            Map concepts, discover connections and turn your curiosity into
            lasting knowledge.
          </p>
        </div>
        <div className="auth-footer">
          A personal atlas for lifelong learners.
        </div>
      </div>
      <div className="auth-form">
        <div className="mobile-brand">
          <Logo />
        </div>
        <div className="auth-card">
          <span className="eyebrow">YOUR LEARNING SPACE</span>
          <h2>
            {mode === "register" ? "Start your universe." : "Welcome back."}
          </h2>
          <p>
            {mode === "register"
              ? "Create your own private knowledge atlas."
              : "Continue where your curiosity left off."}
          </p>
          <form onSubmit={submit}>
            {mode === "register" && (
              <label>
                Full name
                <input
                  autoComplete="name"
                  required
                  maxLength={60}
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
            )}
            <label>
              Email address
              <input
                autoComplete="email"
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              Password
              <input
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                type="password"
                minLength={mode === "register" ? 8 : 1}
                required
                placeholder="At least 8 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            {error && (
              <div role="alert" className="error">
                {error}
              </div>
            )}
            <Button type="submit" disabled={busy} className="wide">
              {busy
                ? "Connecting…"
                : mode === "register"
                  ? "Create my universe"
                  : "Sign in"}{" "}
              <ArrowRight size={17} />
            </Button>
          </form>
          <p className="auth-switch">
            {mode === "register"
              ? "Already have an account?"
              : "New to SkillVerse?"}{" "}
            <button
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setError("");
              }}
            >
              {mode === "register" ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
function Modal({ title, children, onClose }) {
  useEffect(() => {
    const f = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div
      className="overlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header>
          <h2>{title}</h2>
          <button
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function SubjectForm({ item, save, close }) {
  const [f, setF] = useState(
      item || { name: "", description: "", color: "violet" },
    ),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  return (
    <Modal title={item ? "Edit subject" : "Create a subject"} onClose={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            await save(
              item ? "/subjects/" + item.id : "/subjects",
              item ? "PUT" : "POST",
              f,
            );
            close();
          } catch (e) {
            setErr(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Subject name
          <input
            autoFocus
            required
            maxLength={60}
            value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            placeholder="e.g. Distributed Systems"
          />
        </label>
        <label>
          Description
          <textarea
            maxLength={300}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            placeholder="What will you explore?"
          />
        </label>
        <label>Subject color</label>
        <div className="swatches">
          {Object.entries(colors).map(([key, value]) => (
            <button
              type="button"
              aria-label={key}
              key={key}
              className={f.color === key ? "selected" : ""}
              style={{ background: value }}
              onClick={() => setF({ ...f, color: key })}
            >
              {f.color === key && <Check size={18} />}
            </button>
          ))}
        </div>
        {err && (
          <div className="error" role="alert">
            {err}
          </div>
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button disabled={busy} type="submit">
            {busy ? "Saving…" : "Save subject"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function ConceptForm({ item, subjectId, w, save, close }) {
  const [f, setF] = useState(
      item || {
        title: "",
        description: "",
        subjectId: subjectId || w.subjects[0]?.id || "",
        prerequisites: [],
        notes: "",
        resource: "",
      },
    ),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  const opts = w.concepts.filter(
    (c) => c.subjectId === f.subjectId && c.id !== item?.id,
  );
  return (
    <Modal title={item ? "Edit concept" : "Add a concept"} onClose={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr("");
          try {
            await save(
              item ? "/concepts/" + item.id : "/concepts",
              item ? "PUT" : "POST",
              f,
            );
            close();
          } catch (e) {
            setErr(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Subject
          <select
            disabled={!!item}
            required
            value={f.subjectId}
            onChange={(e) =>
              setF({ ...f, subjectId: e.target.value, prerequisites: [] })
            }
          >
            {w.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Concept name
          <input
            autoFocus
            required
            maxLength={80}
            value={f.title}
            placeholder="e.g. Gradient descent"
            onChange={(e) => setF({ ...f, title: e.target.value })}
          />
        </label>
        <label>
          Short description
          <textarea
            maxLength={500}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
          />
        </label>
        <label>
          Prerequisites{" "}
          <small>Master these before starting this concept.</small>
        </label>
        <div className="checks">
          {opts.length ? (
            opts.map((c) => (
              <label className="check" key={c.id}>
                <input
                  type="checkbox"
                  checked={f.prerequisites.includes(c.id)}
                  onChange={(e) =>
                    setF({
                      ...f,
                      prerequisites: e.target.checked
                        ? [...f.prerequisites, c.id]
                        : f.prerequisites.filter((p) => p !== c.id),
                    })
                  }
                />
                {c.title}
              </label>
            ))
          ) : (
            <p className="muted">No other concepts in this subject yet.</p>
          )}
        </div>
        <label>
          Resource URL (optional)
          <input
            type="url"
            maxLength={500}
            value={f.resource}
            onChange={(e) => setF({ ...f, resource: e.target.value })}
            placeholder="https://…"
          />
        </label>
        <label>
          Notes
          <textarea
            rows={4}
            maxLength={12000}
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
            placeholder="Capture what you learned…"
          />
        </label>
        {err && (
          <div className="error" role="alert">
            {err}
          </div>
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save concept"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function Graph({ cs, all, selected, onSelect, compact = false }) {
  const [zoom, setZoom] = useState(1);
  const layout = useMemo(() => {
    const depth = new Map();
    const calc = (c, seen = new Set()) => {
      if (depth.has(c.id)) return depth.get(c.id);
      if (seen.has(c.id)) return 0;
      const next = new Set(seen).add(c.id);
      const d = Math.max(
        0,
        ...c.prerequisites.map((id) => {
          const p = cs.find((x) => x.id === id);
          return p ? calc(p, next) + 1 : 0;
        }),
      );
      depth.set(c.id, d);
      return d;
    };
    cs.forEach((c) => calc(c));
    const groups = [];
    cs.forEach((c) => (groups[depth.get(c.id)] ??= []).push(c));
    const count = Math.max(1, ...groups.map((g) => g.length));
    const height = Math.max(compact ? 300 : 390, count * 104 + 50),
      width = Math.max(740, groups.length * 230 + 50);
    const positions = {};
    groups.forEach((g, i) =>
      g.forEach(
        (c, j) =>
          (positions[c.id] = {
            x: 110 + i * ((width - 220) / Math.max(1, groups.length - 1)),
            y: height / 2 + (j - (g.length - 1) / 2) * 104,
          }),
      ),
    );
    return { groups, height, width, positions };
  }, [cs, compact]);
  return (
    <div className={"graph " + (compact ? "compact" : "")}>
      <div className="graph-toolbar">
        <div className="legend">
          <span>
            <i className="legend-dot mastered" />
            Mastered
          </span>
          <span>
            <i className="legend-dot learning" />
            Learning
          </span>
          <span>
            <i className="legend-dot planned" />
            Planned / locked
          </span>
        </div>
        <div className="zoom">
          <button
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
          >
            <Minus size={16} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))}
          >
            <Plus size={16} />
          </button>
          <button aria-label="Reset zoom" onClick={() => setZoom(1)}>
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
      {!cs.length ? (
        <Empty
          icon={Network}
          title="Your universe is waiting"
          body="Add a concept to begin mapping this subject."
        />
      ) : (
        <div className="graph-scroll">
          <div
            style={{ width: layout.width * zoom, height: layout.height * zoom }}
          >
            <div
              className="graph-stage"
              style={{
                width: layout.width,
                height: layout.height,
                transform: "scale(" + zoom + ")",
              }}
            >
              {cs.flatMap((c) =>
                c.prerequisites
                  .filter((p) => layout.positions[p])
                  .map((p) => {
                    const a = layout.positions[p],
                      b = layout.positions[c.id],
                      dx = b.x - a.x,
                      dy = b.y - a.y;
                    return (
                      <div
                        key={p + "-" + c.id}
                        className={
                          "edge " +
                          (all.find((x) => x.id === p)?.status === "mastered"
                            ? "active"
                            : "")
                        }
                        style={{
                          left: a.x,
                          top: a.y,
                          width: Math.hypot(dx, dy),
                          transform: "rotate(" + Math.atan2(dy, dx) + "rad)",
                        }}
                      />
                    );
                  }),
              )}
              {cs.map((c) => {
                const p = layout.positions[c.id],
                  locked = c.status === "planned" && !unlocked(c, all);
                return (
                  <button
                    key={c.id}
                    onClick={() => onSelect(c.id)}
                    title={c.title}
                    className={
                      "graph-node " +
                      c.status +
                      (locked ? " is-locked" : "") +
                      (selected === c.id ? " selected" : "")
                    }
                    style={{ left: p.x, top: p.y }}
                  >
                    <span className="node-symbol">
                      {c.status === "mastered" ? (
                        <Check size={17} />
                      ) : locked ? (
                        <Lock size={15} />
                      ) : c.status === "learning" ? (
                        <Activity size={17} />
                      ) : (
                        <span className="node-hollow" />
                      )}
                    </span>
                    <span>
                      <strong>{c.title}</strong>
                      <small>{locked ? "Locked" : label(c)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
function App() {
  const [w, setW] = useState(null),
    [user, setUser] = useState(null),
    [loading, setLoading] = useState(hasToken()),
    [loadError, setLoadError] = useState(""),
    [page, setPage] = useState("Overview"),
    [subjectId, setSubjectId] = useState(""),
    [selected, setSelected] = useState(""),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(""),
    [searchOpen, setSearchOpen] = useState(false),
    [reviewAll, setReviewAll] = useState(false);
  const logout = () => {
    setToken("");
    setUser(null);
    setW(null);
    setPage("Overview");
    setSubjectId("");
    setSelected("");
    setError("");
    setLoadError("");
    setSearch("");
    setSearchOpen(false);
    setModal(null);
    setLoading(false);
  };
  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await api("/workspace");
      setW(data);
      setUser(data.user);
    } catch (e) {
      if (e.status === 401) logout();
      else setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (hasToken()) load();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const save = async (path, method, body) => {
    try {
      const data = await api(path, method, body);
      setW(data);
      setToast("Workspace saved");
      setError("");
      return data;
    } catch (e) {
      if (e.status === 401) logout();
      throw e;
    }
  };
  const act = async (path, method, body) => {
    setPending(true);
    setError("");
    try {
      await save(path, method, body);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  };
  const subjects = w?.subjects || [],
    all = w?.concepts || [],
    subject = subjects.find((s) => s.id === subjectId) || subjects[0],
    cs = all.filter((c) => c.subjectId === subject?.id),
    chosen = all.find((c) => c.id === selected),
    dueItems = all.filter(due),
    mastered = all.filter((c) => c.status === "mastered"),
    learning = all.filter((c) => c.status === "learning"),
    next = all.filter((c) => c.status === "planned" && unlocked(c, all));
  function go(p, s) {
    setPage(p);
    if (s) {
      setSubjectId(s);
      setSelected("");
    }
    setMenu(false);
    setSearchOpen(false);
  }
  function openConcept(c) {
    setSubjectId(c.subjectId);
    setSelected(c.id);
    go("Knowledge map");
  }
  function selectSubject(s) {
    setSubjectId(s.id);
    setSelected("");
    go("Knowledge map");
  }
  function addConcept() {
    setModal(
      subjects.length
        ? { type: "concept", subjectId: subject?.id }
        : { type: "subject" },
    );
  }
  const subjectCards = subjects.map((s) => {
    const list = all.filter((c) => c.subjectId === s.id),
      percent = progress(list);
    return (
      <button
        className="subject-card"
        key={s.id}
        onClick={() => selectSubject(s)}
        style={{ "--accent": colors[s.color] }}
      >
        <div className="subject-card-top">
          <div className="subject-icon">
            <Layers size={20} />
          </div>
          <ArrowUpRight size={18} />
        </div>
        <h3>{s.name}</h3>
        <p>{s.description || "Your personal learning path"}</p>
        <div className="subject-meta">
          <span>{list.length} concepts</span>
          <strong>{percent}%</strong>
        </div>
        <div className="progress">
          <i style={{ width: percent + "%" }} />
        </div>
      </button>
    );
  });
  if (loading)
    return (
      <div className="loading">
        <Logo />
        <span className="spinner" />
        Opening your universe…
      </div>
    );
  if (loadError)
    return (
      <div className="loading">
        <Logo />
        <p role="alert">{loadError}</p>
        <Button onClick={load}>
          <RefreshCw size={16} /> Retry
        </Button>
        <Button variant="secondary" onClick={logout}>
          Sign out
        </Button>
      </div>
    );
  if (!user || !w) return <Auth onLogin={() => load()} />;
  const first = user.name.split(" ")[0],
    today = new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  const searchResults = all
    .filter((c) =>
      (c.title + " " + c.description + " " + c.notes)
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .slice(0, 8);
  const stats = [
    [
      "Mastered concepts",
      mastered.length,
      Check,
      "mint",
      all.length + " total concepts",
    ],
    ["In progress", learning.length, Activity, "violet", "Keep your momentum"],
    [
      "Reviews due",
      dueItems.length,
      CalendarClock,
      "amber",
      "Ready to revisit",
    ],
    [
      "Knowledge mastery",
      progress(all) + "%",
      Target,
      "blue",
      "Across your subjects",
    ],
  ];
  return (
    <div className="app-shell">
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <Logo />
        <div className="workspace-label">
          <div className="workspace-mark">
            <Orbit size={18} />
          </div>
          <div>
            <strong>Personal universe</strong>
            <small>Learning workspace</small>
          </div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              className={page === name ? "active" : ""}
              key={name}
              onClick={() => go(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
              {name === "Review queue" && dueItems.length > 0 && (
                <b>{dueItems.length}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="nav-label subject-nav-label">
          YOUR SUBJECTS{" "}
          <button
            className="tiny-icon"
            aria-label="New subject"
            onClick={() => setModal({ type: "subject" })}
          >
            <Plus size={17} />
          </button>
        </div>
        <div className="subject-nav">
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => selectSubject(s)}
              className={
                page === "Knowledge map" && subject?.id === s.id
                  ? "current"
                  : ""
              }
            >
              <i style={{ background: colors[s.color] }} />
              {s.name}
            </button>
          ))}
          {!subjects.length && (
            <p className="muted small">Add your first subject</p>
          )}
        </div>
        <div className="sidebar-bottom">
          <div className="profile">
            <span className="avatar">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>Personal workspace</small>
            </div>
            <button className="icon-btn" aria-label="Sign out" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button
            className="icon-btn mobile-menu"
            aria-label="Toggle navigation"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <span className="breadcrumb">
            Workspace <ChevronRight size={14} /> <strong>{page}</strong>
          </span>
          <div className="top-actions">
            <div className="search-wrap">
              <button
                className="search-trigger"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <Search size={17} /> <span>Find a concept</span>
              </button>
              {searchOpen && (
                <div className="search-popup">
                  <input
                    autoFocus
                    placeholder="Search all concepts…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {searchResults.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        openConcept(c);
                        setSearchOpen(false);
                        setSearch("");
                      }}
                    >
                      <BookOpen size={15} />
                      {c.title}
                      <ChevronRight size={14} />
                    </button>
                  ))}
                  {!searchResults.length && (
                    <p className="muted">No matching concepts.</p>
                  )}
                </div>
              )}
            </div>
            <Button onClick={addConcept}>
              <Plus size={17} /> <span>New concept</span>
            </Button>
          </div>
        </header>
        <main className="content">
          {error && (
            <div className="error global-error" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Dismiss error">
                <X size={16} />
              </button>
            </div>
          )}
          {page === "Overview" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <span className="dot" /> {today}
                  </div>
                  <h1>
                    Good to see you, {first}
                    <span className="accent">.</span>
                  </h1>
                  <p>Your knowledge universe is yours to explore.</p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setModal({ type: "subject" })}
                >
                  <Plus size={17} /> New subject
                </Button>
              </div>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <Compass size={15} /> YOUR NEXT DISCOVERY
                  </div>
                  <h2>
                    Connect the dots.
                    <br />
                    <em>See yourself grow.</em>
                  </h2>
                  <p>
                    Every concept you master creates a new connection. Pick up
                    where you left off and expand your universe.
                  </p>
                  <Button
                    onClick={() =>
                      subject
                        ? go("Knowledge map", subject.id)
                        : setModal({ type: "subject" })
                    }
                  >
                    Explore your map <ArrowRight size={17} />
                  </Button>
                </div>
                <div className="hero-visual" aria-hidden="true">
                  <div className="orbit orbit1" />
                  <div className="orbit orbit2" />
                  <div className="orbit orbit3" />
                  <div className="orbit orbit4" />
                  <div className="hero-core">
                    <Orbit size={65} />
                  </div>
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <i className={"star star" + n} key={n} />
                  ))}
                </div>
              </section>
              <div className="stats-grid">
                {stats.map(([name, value, Icon, color, sub]) => (
                  <div className="stat" key={name}>
                    <div className="stat-top">
                      <span>{name}</span>
                      <span className={"stat-icon " + color}>
                        <Icon size={17} />
                      </span>
                    </div>
                    <strong>{value}</strong>
                    <small>{sub}</small>
                  </div>
                ))}
              </div>
              <div className="section-head">
                <div>
                  <h2>Your subjects</h2>
                  <p>Each subject is a world of connected ideas.</p>
                </div>
                <button className="text-btn" onClick={() => go("Roadmaps")}>
                  View roadmaps <ArrowRight size={16} />
                </button>
              </div>
              {subjects.length ? (
                <div className="subject-grid">
                  {subjectCards}
                  <button
                    className="add-card"
                    onClick={() => setModal({ type: "subject" })}
                  >
                    <Plus size={26} />
                    <strong>Add a subject</strong>
                  </button>
                </div>
              ) : (
                <div className="panel">
                  <Empty
                    icon={Orbit}
                    title="Start with a blank universe"
                    body="Create your first subject or explore a curated sample workspace."
                  />
                  <div className="empty-actions">
                    <Button onClick={() => setModal({ type: "subject" })}>
                      <Plus size={17} /> Create subject
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={pending}
                      onClick={() => act("/workspace/sample", "POST")}
                    >
                      Load sample workspace
                    </Button>
                  </div>
                </div>
              )}
              <div className="bottom-grid">
                <section className="panel">
                  <div className="section-head inside">
                    <div>
                      <h2>Next steps</h2>
                      <p>Concepts ready to explore</p>
                    </div>
                    <Sparkles size={21} className="accent" />
                  </div>
                  {[...learning, ...next].slice(0, 4).map((c) => (
                    <button
                      className="list-row"
                      key={c.id}
                      onClick={() => openConcept(c)}
                    >
                      <span className="list-icon">
                        <BookOpen size={17} />
                      </span>
                      <span>
                        <strong>{c.title}</strong>
                        <small>
                          {subjects.find((s) => s.id === c.subjectId)?.name}
                        </small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  ))}
                  {!learning.length && !next.length && (
                    <p className="panel-message">
                      Add concepts to see recommendations here.
                    </p>
                  )}
                </section>
                <section className="panel">
                  <div className="section-head inside">
                    <div>
                      <h2>Review queue</h2>
                      <p>Make knowledge stick.</p>
                    </div>
                    <Clock size={21} className="accent" />
                  </div>
                  {dueItems.slice(0, 3).map((c) => (
                    <button
                      key={c.id}
                      className="list-row"
                      onClick={() => go("Review queue")}
                    >
                      <span className="list-icon amber">
                        <CalendarClock size={17} />
                      </span>
                      <span>
                        <strong>{c.title}</strong>
                        <small>Due {dateLabel(c.dueAt)}</small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                  ))}
                  {!dueItems.length && (
                    <p className="panel-message">
                      You're all caught up. Master more concepts to schedule
                      reviews.
                    </p>
                  )}
                  <button
                    className="text-btn footer-link"
                    onClick={() => go("Review queue")}
                  >
                    Open review queue <ArrowRight size={16} />
                  </button>
                </section>
              </div>
            </>
          )}
          {page === "Knowledge map" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <Network size={14} /> INTERACTIVE ATLAS
                  </div>
                  <h1>
                    Knowledge map<span className="accent">.</span>
                  </h1>
                  <p>Explore connections, prerequisites and mastery.</p>
                </div>
                <Button onClick={addConcept}>
                  <Plus size={17} /> Add concept
                </Button>
              </div>
              {!subject ? (
                <section className="panel">
                  <Empty
                    icon={Network}
                    title="Build your first map"
                    body="Create a subject to begin."
                    action={
                      <Button onClick={() => setModal({ type: "subject" })}>
                        Create subject
                      </Button>
                    }
                  />
                </section>
              ) : (
                <>
                  <div className="subject-switch">
                    <select
                      aria-label="Select subject"
                      value={subject.id}
                      onChange={(e) => {
                        setSubjectId(e.target.value);
                        setSelected("");
                      }}
                    >
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <span className="muted">
                      {cs.length} concepts · {progress(cs)}% mastered
                    </span>
                    <button
                      className="icon-btn"
                      aria-label="Edit subject"
                      onClick={() =>
                        setModal({ type: "subject", item: subject })
                      }
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      className="icon-btn danger"
                      aria-label="Delete subject"
                      onClick={() =>
                        setModal({
                          type: "delete",
                          kind: "subject",
                          item: subject,
                        })
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  <div className="map-layout">
                    <section className="panel graph-panel">
                      <Graph
                        cs={cs}
                        all={all}
                        selected={selected}
                        onSelect={setSelected}
                      />
                    </section>
                    <section className="panel detail">
                      {chosen && chosen.subjectId === subject.id ? (
                        <>
                          <span className="eyebrow">CONCEPT DETAILS</span>
                          <h2>{chosen.title}</h2>
                          <Pill c={chosen} all={all} />
                          <p>{chosen.description || "No description yet."}</p>
                          <h4>Prerequisites</h4>
                          {chosen.prerequisites.length ? (
                            chosen.prerequisites.map((id) => {
                              const c = all.find((x) => x.id === id);
                              return (
                                c && (
                                  <button
                                    className="prereq"
                                    key={id}
                                    onClick={() => setSelected(id)}
                                  >
                                    {c.status === "mastered" ? (
                                      <Check size={15} />
                                    ) : (
                                      <Lock size={15} />
                                    )}{" "}
                                    {c.title}
                                    <ChevronRight size={14} />
                                  </button>
                                )
                              );
                            })
                          ) : (
                            <p className="muted">None — start anytime.</p>
                          )}
                          <h4>Learning status</h4>
                          <div className="status-actions">
                            {Object.entries(statusLabels).map(([key, name]) => (
                              <Button
                                key={key}
                                variant={
                                  chosen.status === key ? "" : "secondary"
                                }
                                disabled={
                                  pending ||
                                  chosen.status === key ||
                                  (key !== "planned" && !unlocked(chosen, all))
                                }
                                onClick={() =>
                                  act(
                                    "/concepts/" + chosen.id + "/status",
                                    "PATCH",
                                    { status: key },
                                  )
                                }
                              >
                                {name}
                              </Button>
                            ))}
                          </div>
                          <h4>Notes</h4>
                          <p className="note-preview">
                            {chosen.notes || "No notes yet."}
                          </p>
                          {chosen.resource && (
                            <a
                              href={chosen.resource}
                              target="_blank"
                              rel="noreferrer"
                              className="text-btn"
                            >
                              <LinkIcon size={15} /> Open resource
                            </a>
                          )}
                          <div className="detail-actions">
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setModal({ type: "concept", item: chosen })
                              }
                            >
                              <Pencil size={16} /> Edit / notes
                            </Button>
                            <button
                              className="icon-btn danger"
                              aria-label="Delete concept"
                              onClick={() =>
                                setModal({
                                  type: "delete",
                                  kind: "concept",
                                  item: chosen,
                                })
                              }
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <Empty
                          icon={Compass}
                          title="Select a concept"
                          body="Click any node to discover its prerequisites, update mastery or edit notes."
                        />
                      )}
                    </section>
                  </div>
                </>
              )}
            </>
          )}
          {page === "Roadmaps" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <Route size={14} /> YOUR LEARNING PATHS
                  </div>
                  <h1>
                    Roadmaps<span className="accent">.</span>
                  </h1>
                  <p>See what to learn, in the right order.</p>
                </div>
                <Button onClick={() => setModal({ type: "subject" })}>
                  <Plus size={17} /> New subject
                </Button>
              </div>
              {subjects.length ? (
                subjects.map((s) => {
                  const list = all.filter((c) => c.subjectId === s.id);
                  const ordered = [];
                  const seen = new Set();
                  const visit = (c) => {
                    if (seen.has(c.id)) return;
                    seen.add(c.id);
                    c.prerequisites.forEach((id) => {
                      const p = list.find((x) => x.id === id);
                      if (p) visit(p);
                    });
                    ordered.push(c);
                  };
                  list.forEach(visit);
                  return (
                    <section
                      className="panel roadmap"
                      key={s.id}
                      style={{ "--accent": colors[s.color] }}
                    >
                      <div className="section-head inside">
                        <div>
                          <h2>{s.name}</h2>
                          <p>
                            {list.length} concepts · {progress(list)}% mastered
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setSubjectId(s.id);
                            setModal({ type: "concept", subjectId: s.id });
                          }}
                        >
                          <Plus size={16} /> Add
                        </Button>
                      </div>
                      <div className="progress">
                        <i style={{ width: progress(list) + "%" }} />
                      </div>
                      {ordered.map((c, i) => (
                        <button
                          key={c.id}
                          className="roadmap-row"
                          onClick={() => openConcept(c)}
                        >
                          <span className={"step " + c.status}>
                            {c.status === "mastered" ? (
                              <Check size={16} />
                            ) : (
                              i + 1
                            )}
                          </span>
                          <span>
                            <strong>{c.title}</strong>
                            <small>
                              {c.prerequisites.length
                                ? c.prerequisites
                                    .map(
                                      (id) =>
                                        all.find((p) => p.id === id)?.title,
                                    )
                                    .filter(Boolean)
                                    .join(" · ")
                                : "Foundation concept"}
                            </small>
                          </span>
                          <Pill c={c} all={all} />
                          <ChevronRight size={18} />
                        </button>
                      ))}
                      {!list.length && (
                        <p className="panel-message">
                          Add concepts to this roadmap.
                        </p>
                      )}
                    </section>
                  );
                })
              ) : (
                <div className="panel">
                  <Empty
                    title="No roadmaps yet"
                    body="Create a subject and connect concepts."
                    action={
                      <Button onClick={() => setModal({ type: "subject" })}>
                        New subject
                      </Button>
                    }
                  />
                </div>
              )}
            </>
          )}
          {page === "Notes" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <NotebookPen size={14} /> KNOWLEDGE WORKSPACE
                  </div>
                  <h1>
                    Notes<span className="accent">.</span>
                  </h1>
                  <p>Keep the ideas and resources worth remembering.</p>
                </div>
                <Button onClick={addConcept}>
                  <Plus size={17} /> New concept
                </Button>
              </div>
              <div className="notes-grid">
                {all.map((c) => (
                  <article className="panel note-card" key={c.id}>
                    <div className="note-top">
                      <span
                        className="eyebrow"
                        style={{
                          color:
                            colors[
                              subjects.find((s) => s.id === c.subjectId)?.color
                            ],
                        }}
                      >
                        {subjects.find((s) => s.id === c.subjectId)?.name}
                      </span>
                      <button
                        className="icon-btn"
                        aria-label={"Edit notes for " + c.title}
                        onClick={() => setModal({ type: "concept", item: c })}
                      >
                        <Pencil size={17} />
                      </button>
                    </div>
                    <h3>{c.title}</h3>
                    <p>{c.notes || "No notes yet. Add your first thought."}</p>
                    {c.resource && (
                      <a
                        className="text-btn"
                        href={c.resource}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <LinkIcon size={15} /> Resource
                      </a>
                    )}
                    <button
                      className="text-btn"
                      onClick={() => setModal({ type: "concept", item: c })}
                    >
                      Edit notes <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
              {!all.length && (
                <div className="panel">
                  <Empty
                    icon={NotebookPen}
                    title="Nothing to note yet"
                    body="Create a concept to start writing."
                    action={<Button onClick={addConcept}>Add concept</Button>}
                  />
                </div>
              )}
            </>
          )}
          {page === "Review queue" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <CalendarClock size={14} /> SPACED REPETITION
                  </div>
                  <h1>
                    Review queue<span className="accent">.</span>
                  </h1>
                  <p>Revisit concepts before they fade.</p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setReviewAll(!reviewAll)}
                >
                  {reviewAll ? "Show due only" : "Show all scheduled"}
                </Button>
              </div>
              <div className="review-banner">
                <CalendarClock size={30} />
                <div>
                  <h2>{dueItems.length} concepts due</h2>
                  <p>
                    Recall the idea first, then rate how easily you remembered
                    it.
                  </p>
                </div>
              </div>
              {(reviewAll ? mastered : dueItems).map((c) => (
                <ReviewCard
                  key={c.id}
                  c={c}
                  subject={subjects.find((s) => s.id === c.subjectId)}
                  pending={pending}
                  onRate={(rating) =>
                    act("/concepts/" + c.id + "/review", "POST", { rating })
                  }
                />
              ))}
              {!(reviewAll ? mastered : dueItems).length && (
                <div className="panel">
                  <Empty
                    icon={Check}
                    title="You're all caught up"
                    body="Master concepts to start their revision schedule."
                    action={
                      <Button onClick={() => go("Knowledge map")}>
                        Explore knowledge map
                      </Button>
                    }
                  />
                </div>
              )}
            </>
          )}
          {page === "Insights" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">
                    <ChartNoAxesCombined size={14} /> YOUR LEARNING SIGNALS
                  </div>
                  <h1>
                    Insights<span className="accent">.</span>
                  </h1>
                  <p>See how your knowledge is developing over time.</p>
                </div>
              </div>
              <div className="stats-grid">
                {stats.map(([name, value, Icon, color, sub]) => (
                  <div className="stat" key={name}>
                    <div className="stat-top">
                      <span>{name}</span>
                      <span className={"stat-icon " + color}>
                        <Icon size={17} />
                      </span>
                    </div>
                    <strong>{value}</strong>
                    <small>{sub}</small>
                  </div>
                ))}
              </div>
              <section className="panel analytics">
                <h2>Learning activity</h2>
                <p className="muted">
                  Last 70 days · concept creation, status updates and reviews
                </p>
                <Heatmap activities={w.activities} />
              </section>
              <div className="bottom-grid">
                <section className="panel analytics">
                  <h2>Subject mastery</h2>
                  {subjects.map((s) => (
                    <div
                      className="bar-row"
                      key={s.id}
                      style={{ "--accent": colors[s.color] }}
                    >
                      <div>
                        <span>{s.name}</span>
                        <strong>
                          {progress(all.filter((c) => c.subjectId === s.id))}%
                        </strong>
                      </div>
                      <div className="progress">
                        <i
                          style={{
                            width:
                              progress(
                                all.filter((c) => c.subjectId === s.id),
                              ) + "%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  {!subjects.length && (
                    <p className="muted">No subject data yet.</p>
                  )}
                </section>
                <section className="panel analytics">
                  <h2>Recent activity</h2>
                  {w.activities.slice(0, 8).map((a) => (
                    <div className="activity-row" key={a.id}>
                      <span className="list-icon">
                        <Activity size={16} />
                      </span>
                      <div>
                        <strong>{a.title}</strong>
                        <small>
                          {a.kind} · {dateLabel(a.at)}
                        </small>
                      </div>
                    </div>
                  ))}
                  {!w.activities.length && (
                    <p className="muted">
                      Your learning activity will appear here.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
        </main>
        <footer className="app-footer">
          <span>SkillVerse</span>
          <span>Make knowledge visible.</span>
        </footer>
      </div>
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
        </div>
      )}
      {modal?.type === "subject" && (
        <SubjectForm
          item={modal.item}
          save={save}
          close={() => setModal(null)}
        />
      )}
      {modal?.type === "concept" && (
        <ConceptForm
          item={modal.item}
          subjectId={modal.subjectId}
          w={w}
          save={save}
          close={() => setModal(null)}
        />
      )}
      {modal?.type === "delete" && (
        <Modal
          title={"Delete " + modal.kind + "?"}
          onClose={() => setModal(null)}
        >
          <p>
            Delete <strong>{modal.item.title || modal.item.name}</strong>?{" "}
            {modal.kind === "subject"
              ? "All its concepts and notes will also be removed."
              : "Connections to this concept will be removed."}{" "}
            This cannot be undone.
          </p>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button
              variant="danger-btn"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                try {
                  await save(
                    "/" +
                      (modal.kind === "subject" ? "subjects" : "concepts") +
                      "/" +
                      modal.item.id,
                    "DELETE",
                  );
                  setModal(null);
                  setSelected("");
                } catch (e) {
                  setError(e.message);
                  setModal(null);
                } finally {
                  setPending(false);
                }
              }}
            >
              Delete permanently
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
function ReviewCard({ c, subject, pending, onRate }) {
  const [reveal, setReveal] = useState(false);
  return (
    <section className="panel review-card">
      <div className="section-head inside">
        <div>
          <span className="eyebrow">{subject?.name}</span>
          <h2>{c.title}</h2>
          <p>
            Next review: {dateLabel(c.dueAt)} · interval {c.interval} day(s)
          </p>
        </div>
        <span className={"pill " + (due(c) ? "learning" : "mastered")}>
          {due(c) ? "Due now" : "Scheduled"}
        </span>
      </div>
      {reveal ? (
        <>
          <div className="review-note">
            {c.notes || c.description || "No notes saved for this concept."}
          </div>
          <div className="rating-buttons">
            {[
              ["again", "Again · 1 day"],
              ["good", "Good · ×2"],
              ["easy", "Easy · ×3"],
            ].map(([r, l]) => (
              <Button
                key={r}
                variant="secondary"
                disabled={pending}
                onClick={() => {
                  onRate(r);
                  setReveal(false);
                }}
              >
                {l}
              </Button>
            ))}
          </div>
        </>
      ) : (
        <Button variant="secondary" onClick={() => setReveal(true)}>
          Reveal notes <ChevronDown size={16} />
        </Button>
      )}
    </section>
  );
}
function Heatmap({ activities }) {
  const counts = {};
  activities.forEach((a) => {
    const k = dateKey(a.at);
    counts[k] = (counts[k] || 0) + 1;
  });
  const days = Array.from({ length: 70 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 69 + i);
    return d;
  });
  return (
    <>
      <div className="heatmap">
        {days.map((d) => {
          const n = counts[dateKey(d)] || 0;
          return (
            <div
              key={dateKey(d)}
              title={dateLabel(d) + ": " + n + " activities"}
              aria-label={dateLabel(d) + ": " + n + " activities"}
              className={"heat h" + Math.min(n, 4)}
            />
          );
        })}
      </div>
      <div className="heat-legend">
        Less{" "}
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} className={"heat h" + i} />
        ))}{" "}
        More
      </div>
    </>
  );
}
export default App;
