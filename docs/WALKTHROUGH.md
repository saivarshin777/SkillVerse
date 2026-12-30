# Candidate walkthrough

## Understand the implementation

1. **React** renders the active page from state. Every create/edit/delete/status/review calls the API and replaces the displayed workspace with the server response. The frontend does not use mock storage. Only the auth token is kept in sessionStorage.
2. **Express** authenticates the Bearer JWT, retrieves the account using its signed subject ID, and applies a domain operation to a cloned workspace. It saves the complete changed document with optimistic concurrency.
3. **MongoDB** stores the password hash and embedded workspace. Each concept has a UUID, subject ID, status, notes, prerequisites and revision fields.
4. **Prerequisites:** Edges are prerequisite → dependent. To validate an added edge, traverse the proposed prerequisite's own prerequisites; if you reach the concept being edited, adding the edge would create a cycle. Active concepts require mastered prerequisites.
5. **Roadmap:** Visit prerequisites before each concept (depth-first traversal). The map uses the longest prerequisite depth as the horizontal layer and distributes nodes vertically.
6. **Reviews:** On mastery, schedule 1 day. Again → 1 day, Good → interval ×2, Easy → interval ×3, with a 90-day cap. Reviews record activity and update MongoDB.
7. **Analytics:** Mastered count / total × 100, due dates, and counts of stored activities by local calendar day.

## Demo in about two minutes

- Register; load the sample workspace.
- Overview → Knowledge map → Machine Learning → Linear regression.
- Mark the concept mastered, then open an unlocked or still-locked dependent.
- Edit its notes and add a safe HTTP(S) resource, reload and verify persistence.
- Open Review queue; reveal notes and rate Good. Check due date changed.
- Open Insights and observe counts, then demonstrate creating a subject and concept.
- Show a deliberately rejected cycle and explain the algorithm.
- Run npm test and show the results.

## Publish to GitHub

1. Inspect git status and make sure backend/.env, node_modules, and frontend/dist are not included.
2. Create a new public repository named skillverse on GitHub, without initializing a README.
3. In the SkillVerse folder:

```bash
git init
git add .
git status
git commit -m "Build SkillVerse MERN knowledge workspace"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/skillverse.git
git push -u origin main
```

4. Open the repository in your browser, verify the README and screenshots, then submit your actual public URL. Complete your Code0 log before publishing.
