# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Aluno** (primary): member of the Movimento gym, on the phone inside the gym, between sets. Opens the app to see which day of the ficha (A/B/C…) to do today, the loads/reps/rest, and to mark the workout as done. Only views and executes; never edits the ficha.
- **Professor**: trainer on the gym floor or at the front desk (phone, tablet or desktop). Finds any student by name or numeric ID (matrícula), applies a preset division or builds a custom one, and edits every exercise.
- **Dono** (owner): everything the professor does, plus the owner dashboard: mensalidades (monthly fees), revenue, delinquency, team management.

## Product Purpose

Movimento — Elite Fitness. One back-end (Express + Firestore) serving two apps:
the student app (`client/`, served at `/`) and the staff panel (`admin/`, served at `/admin`).
Success: a student always knows today's workout; a professor can find and change any student's ficha in under a minute.

## Capabilities and Constraints

- Roles: `aluno`, `professor`, `dono`. Only `dono` sees mensalidades and the owner dashboard (user's words: "o dono tem o dashboard").
- Every student has a short numeric ID (matrícula) used to search.
- Ficha presets are fixed system models (`data/presets.js`); applying one creates an independent copy. Professors can add/remove/reorder exercises, edit sets/reps/load/rest/notes, rename and add/remove days, change division (with confirmation that edits will be lost), or start from scratch ("Personalizado"). Defaults: 3 séries, 8–12 reps, 60–90 s.
- Firestore when `config/serviceAccountKey.json` is real; otherwise a local JSON store (`data/local-db.json`) so the system runs end to end in development.
- Portuguese (pt-BR) UI.

## Brand Commitments

- Name "Movimento", tagline "Elite Fitness".
- Red skull logo (`client/src/assets/logo-skull.png`), brand red `#e8001d`, near-black ground, Bebas Neue lettering for brand display.

## Evidence on Hand

- Demo data in `data/db.json` and generated seed (`scripts/seedData.js`) is synthetic: names, phones, payments are illustrative and must be replaced by real data.
- Exercise videos are expected in `client/public/videos/` (none shipped).

## Product Principles

1. Today's workout first: the student sees what to do now before anything else.
2. Find by name or ID, edit in place: no hunting through menus for the professor.
3. Money stays with the owner: financial data never reaches professor or student screens.
4. Presets are a starting point, never a cage.
