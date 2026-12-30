# Verification report

The initial project was checked on Linux with Node.js 24.24.0, npm 11.21.3, MongoDB 7.0.14 (temporary local database) and headless Chromium.

| Check | Result |
|---|---|
| npm install, dependency resolution | Passed |
| npm run build | Passed; production bundle generated |
| npm test | Passed: 7 domain tests, 0 failures |
| TEST_MONGODB_URI=... npm run test:integration | Passed: 1 end-to-end API test with real MongoDB, including persistence and account isolation |
| Browser registration and sample data loading | Passed |
| Knowledge map node selection, mastery update | Passed |
| Edit notes, reload, verify saved notes | Passed |
| Open due review, reveal notes, rate Good, verify queue update | Passed |
| Insights navigation | Passed |
| Mobile overview (390px viewport), no document-level horizontal overflow | Passed |
| Uncaught browser page errors during workflow | None observed |

Screenshots below are taken from the running application using a demo account and the built-in sample data. The screenshots show different points in the tested workflow.

## Registration
![Registration screen](screenshots/welcome.png)

## Overview
![Overview dashboard](screenshots/dashboard.png)

## Interactive knowledge map
![Knowledge map and concept detail](screenshots/knowledge-map.png)

## Insights
![Learning insights](screenshots/insights.png)

## Mobile
![Responsive overview](screenshots/mobile.png)

## Candidate checklist before publication

- [ ] Run with your own Atlas or local MongoDB.
- [ ] Register, log out and sign in.
- [ ] Create, edit, delete a subject and concept with non-sample data.
- [ ] Attempt invalid prerequisites and a circular dependency.
- [ ] Verify notes and progress after reloading.
- [ ] Check review scheduling and insight counts.
- [ ] Run domain and integration tests.
- [ ] Complete actual Code0 activities and document them.
- [ ] Verify that backend/.env and credentials are excluded from Git.
- [ ] Publish and verify the public GitHub repository.

Not verified: your local machine, your Atlas configuration, all browser/OS combinations, production deployment, or Code0 usage. No public repository or hosted demo was created.
