# src/legacy — the old "classic mode", unwired

These files are **not imported by the app** and are not part of the build. They're
the role-picker prep hub that shipped before the app became a single-purpose
**AI Interview Coach**. They're parked here rather than deleted because this
project isn't in version control yet — delete the folder whenever you're sure.

| File | What it was |
| ---- | ----------- |
| `JobSelector.jsx` | Old landing page: role grid + custom-role input |
| `RoleHub.jsx` | Pop-up hub for a picked role (name, level, links to the tools below) |
| `QuestionCard.jsx` | Question display for the classic interview |
| `Feedback.jsx` | Single-score feedback card |
| `ScoreTracker.jsx` | Per-session score bar |
| `RoleNotes.jsx` | Curated study notes per role |
| `Tutor.jsx` | Ask-anything chat (Gemini) |
| `McqTest.jsx` | Multiple-choice mock test |
| `Notebook.jsx` | Page-turning notebook with pen / highlighter / eraser |
| `categories.js` | Preset role list |
| `roleNotes.js` | Study-notes content |
| `mcqBank.js` | MCQ question bank |
| `legacy-api.js` | The three fetch helpers these screens used |
| `notebook.css` | Styles for `Notebook.jsx` (was in `src/index.css`) |

## Reviving a screen

1. Move the component back into `src/components/`.
2. Repoint its imports — data files moved (`../data/categories` → wherever you
   put it), and API calls now live in `./legacy/legacy-api.js`, not `../api`.
3. Mount the matching server route: in `server/index.js` add
   `import { classic } from './legacy/classic.js'` and `app.use('/api', classic)`.
4. `Notebook.jsx` needs `notebook.css` imported somewhere (or pasted back into
   `src/index.css`).
5. Render it from `src/App.jsx`, which is now just a shell around `<Coach />`.

The Coach does not depend on anything in this folder.
