# Code0 development log — complete before submission

The recruiter specifically requires using Frigga Code0, not merely using another AI assistant. Install the extension from:
https://marketplace.visualstudio.com/items?itemName=frigga.code0

Open the project folder in VS Code and complete at least three, ideally four or five, of the following activities. The prompts below are suggestions, not claims that Code0 has been used. Record actual suggestions, your decisions, and actual test results. Keep screenshots of your own interaction if appropriate. Do not disclose passwords, tokens or connection strings to the extension.

| Activity | Suggested task / prompt | Independent verification |
|---|---|---|
| 1. Database model | Review backend/src/models.js and explain embedded workspace design, ownership and optimistic concurrency. Suggest one specific improvement. | Explain why a document belongs to one user, inspect database records, and run integration tests. |
| 2. Graph logic | Review prerequisites in backend/src/domain.js and look for self/circular edges or invalid cross-subject dependencies. Propose a targeted test or fix. | Run npm test and try an invalid edge through the UI. |
| 3. API validation | Inspect backend/src/app.js and recommend a validation/test improvement. | Test invalid inputs and verify 400/401/404/409 responses. |
| 4. React usability | Inspect frontend/src/App.jsx and styles.css. Suggest a specific accessibility or responsive improvement, then review the patch. | Use keyboard navigation and a narrow mobile viewport. Test the affected workflow. |
| 5. Revision testing | Suggest additional boundary tests for review interval calculations. | Run the tests and manually calculate expected due dates. |

## Fill in your actual log

Repeat for 3–5 activities and summarize the results in README.md.

### Activity 1 — [actual task]
- Date:
- Exact Code0 prompt:
- Code0's suggestion:
- Change accepted/rejected and why:
- What I independently verified:
- Test command / actual output:
- Outcome:
- Commit ID or file(s) changed:

## Honest discussion in interview

Explain which parts were generated with assistance, which changes you personally reviewed, what you tested, and what remains a limitation. If an AI suggestion is incorrect, show how you identified the issue.
