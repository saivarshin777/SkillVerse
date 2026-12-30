# SkillVerse — Personal Knowledge Universe

SkillVerse is a MERN learning workspace that makes knowledge visible. Instead of managing scattered notes and static checklists, learners connect concepts through prerequisites, follow a learning roadmap, capture notes, track mastery, and revisit mastered concepts using spaced repetition.

## Features

- Private registration and login; passwords hashed using bcrypt, signed JWT sessions.
- Create, edit and delete learning subjects and concepts, with descriptions, color, notes and resource links.
- Interactive knowledge map with automatically positioned concept nodes, prerequisite edges, zoom, selection, and mastery/lock indicators.
- Prerequisite-aware roadmaps (topological ordering); cycle detection prevents impossible dependencies.
- Mastery workflow: Not started → In progress → Mastered. Concepts with unmet prerequisites cannot be started or mastered.
- Review queue: mastered concepts are initially due after one day; review ratings reset, double or triple the interval (maximum 90 days).
- Dashboard, next actions, due reviews, subject progress, and 70-day activity heatmap.
- Search all concepts, notes, and descriptions.
- Optional sample workspace: two subjects and twelve interconnected concepts. This is sample data, not user history.
- Responsive, original dark visual design with custom CSS orbital graphics.

## Technology

React 19, Vite, Lucide React, CSS; Node.js, Express 5, Mongoose 8, MongoDB; bcryptjs, jsonwebtoken, Helmet, express-rate-limit; Node's built-in test runner and Supertest.

## Quick start on macOS / Linux

Requirements: Node.js **22.12+** (or compatible newer LTS), npm, and a MongoDB server or MongoDB Atlas cluster.

1. Extract the ZIP and open the **SkillVerse** folder in VS Code. Open its integrated terminal.
2. Install dependencies from the root folder:

   ```bash
   npm ci
   cp backend/.env.example backend/.env
   ```

3. Configure MongoDB in `backend/.env`. If you already have MongoDB installed locally, start it and keep the example URI. If not, use Atlas:
   - Create a database cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
   - In Database Access, create a database user with read/write permission for the SkillVerse database (and the temporary test database if running integration tests).
   - In Network Access, allow your current IP address.
   - Click Connect → Drivers, copy the connection URI, substitute the database username/password, and include `skillverse` as the database name. Percent-encode reserved characters in the password (e.g. `@` → `%40`).
   - Set `MONGODB_URI` to that URI. Do not share it or commit it.

4. Generate a JWT signing secret:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

   Copy the output into the `JWT_SECRET` field of `backend/.env`. Set `PORT=4000`. Replace example values.

5. Start both applications:

   ```bash
   npm run dev
   ```

6. Open **http://localhost:5173**. Register a new account. Choose **Load sample workspace** on the Overview page to explore the sample, or create your own subject.

   API health: http://localhost:4000/api/health (returns 200 when MongoDB is connected).

If using Windows PowerShell, use `Copy-Item backend/.env.example backend/.env` instead of `cp`. The remaining commands work in both environments.

### Production-style local run

```bash
npm run build
npm start
```

Open http://localhost:4000. Express serves the React build and API together. Vite's development server proxies API requests to port 4000. If you change the backend port, also update the proxy in `frontend/vite.config.js`.

## Architecture

```
Browser (React + CSS)
  │  fetch /api/*, Bearer JWT, JSON
  ▼
Express (route handlers, auth middleware, validation, errors)
  │
  ├── domain.js: prerequisite graph, CRUD, review logic
  └── models.js: Mongoose user/workspace model
                  │
                  ▼
                MongoDB
```

The application uses one bounded personal-workspace document per user: embedded subjects, concepts, and recent activities. Concept prerequisites reference concept UUIDs in the same subject. The design allows cascading deletion and graph validation to be committed atomically in one document; optimistic concurrency rejects stale simultaneous writes. It is intentionally scoped for individual learning, not an unbounded team-scale platform.

```
SkillVerse/
├── frontend/
│   ├── src/App.jsx        # screens, dialogs, graph and interactions
│   ├── src/api.js         # fetch and session handling
│   ├── src/styles.css     # custom responsive design
│   └── vite.config.js
├── backend/
│   ├── src/server.js      # environment, MongoDB, HTTP server
│   ├── src/app.js         # Express API and middleware
│   ├── src/models.js      # MongoDB schema
│   ├── src/domain.js      # validated business logic
│   ├── test/              # domain and MongoDB API tests
│   └── .env.example
├── docs/
├── package.json          # npm workspaces and root commands
└── package-lock.json
```

### API overview

All workspace routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | MongoDB connection status |
| POST | /api/auth/register | Create account |
| POST | /api/auth/login | Sign in |
| GET | /api/workspace | Read authenticated workspace |
| POST | /api/workspace/sample | Populate empty workspace |
| POST | /api/subjects | Create subject |
| PUT / DELETE | /api/subjects/:id | Update / delete subject |
| POST | /api/concepts | Create concept |
| PUT / DELETE | /api/concepts/:id | Update / delete concept |
| PATCH | /api/concepts/:id/status | Change learning status |
| POST | /api/concepts/:id/review | Submit review rating |

Validation includes required fields, limits, allowed colors/statuses, duplicate subject names, safe resource URL schemes, prerequisites in the same subject, no cycles, and per-account isolation. Error responses use a JSON `message` field.

## Screenshots

![SkillVerse overview](docs/screenshots/dashboard.png)

![Interactive knowledge map](docs/screenshots/knowledge-map.png)

See [more screenshots and verification](docs/VERIFICATION.md), including registration, insights, and mobile views.

## Testing

```bash
npm test
```

Runs seven independent domain tests covering validation, CRUD, dependency unlocking, cycle prevention, review scheduling, edge cleanup and sample data.

For integration tests, use a real MongoDB connection. The suite creates and drops a uniquely named temporary database; use a dedicated testing cluster or local test server, not production credentials.

```bash
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm run test:integration
```

PowerShell:

```powershell
$env:TEST_MONGODB_URI="mongodb://127.0.0.1:27017"
npm run test:integration
```

The API test checks registration, invalid requests, password hashing, login, isolation, CRUD, graph restrictions, reviews, persistent reads and sample setup. Review [verification notes](docs/VERIFICATION.md) and execute the workflows on your own machine.

## Known limitations / next steps

- Single-user personal workspaces, limited to 40 subjects, 500 concepts, 500 recent activities and 30 prerequisites per concept.
- Layout is automatically derived from prerequisites; nodes are selected, not manually dragged; large maps require scrolling/zooming.
- Notes are plain text and resource links; no attachments, collaborative editing, AI-generated learning paths, or external AI service.
- Reviews use a simple deterministic interval heuristic, not a validated adaptive learning algorithm.
- Sessions expire after eight hours; no refresh tokens, email verification, password reset or server-side token revocation. HTTPS and stronger production auth/session infrastructure are recommended for deployment.
- Only sample and learner-entered data are used. No actual learning history is invented.
- No public hosted demo or GitHub repository is included; publish after configuration and independent verification.

## AI development experience — required before submission

This initial project was assisted by ChatGPT, not Code0. The assessment requires genuine Code0 use. Follow [the Code0 activity guide](docs/CODE0.md), complete and test 3–5 activities using the actual extension, and replace this section with your own verified results. Do not claim the suggested activities were already performed.

## License

No third-party application designs or copied artwork are included. Source is provided for the candidate's review, modification and assessment submission; dependencies retain their own licenses.
