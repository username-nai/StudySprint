# 01 — Software Requirements Specification & Process Model

**Project:** StudySprint — Semester Study & Exam Prep Tracker  
**Architecture:** Standalone Web Frontend (`HTML5 / CSS3 / Vanilla JS + localStorage`) + Understandable **C++17** Core OOP Design Patterns & TDD Engine

---

## 1. Selected Software Process Model: Agile (Hybrid Scrum / Kanban)

### Justification for a Student SDLC Project
We selected an **Agile (Scrum + Kanban)** process model organized into short, vertical feature increments rather than a rigid Waterfall lifecycle:

1. **Early Interactive Browser Prototype:** Because **StudySprint** centers on student usability (progress bars, syllabus status chips, and countdown sprints), incremental iterations let us validate the live browser prototype (`index.html`) early instead of freezing UI specs upfront.
2. **Independent Feature Slicing (Kanban Flow):** The 5 core modules (*Course Manager*, *Topic Tracker*, *Focus Timer*, *Readiness Dashboard*, and *Data/Settings Manager*) map cleanly onto isolated Git feature branches (`feat/...`) moving across `Backlog -> In Progress -> In Review -> Done`.
3. **Continuous TDD & Regression Safety:** Pairing short C++ increments with automated unit tests (`make test`) and `gcov` coverage catches logic defects—such as timer reset state bugs or empty-vector division by zero—during pull request review before code reaches `main`.
4. **Adaptability to Academic Schedules:** University sessional timelines require maintaining a working, demo-ready application at the end of every sprint while progressively adding themes, JSON backups, and CI automation.

---

## 2. Functional Requirements (FR)

| ID | Module | Requirement Specification |
| :--- | :--- | :--- |
| **FR-01** | Course & Subject Manager | Users shall be able to add, edit, and delete semester courses containing a course code, title, exam date (`YYYY-MM-DD`), target study hours, and color accent, with cascade cleanup of linked topics and sessions upon course deletion. |
| **FR-02** | Topic & Syllabus Tracker | Users shall be able to add syllabus topics to any course with priority (`low`, `medium`, `high`) and estimated study minutes, and transition topic status across `pending`, `in-progress`, and `done`. |
| **FR-03** | Dynamic Filtering & Sorting | Users shall be able to filter syllabus topics by course, completion status, or search keyword and dynamically switch sorting strategies (*Exam Urgency*, *Completion Status*, or *Topic Priority*). |
| **FR-04** | Focus Timer & Session Log | Users shall be able to choose sprint presets (`15m`, `25m`, `45m`, `60m`), start, pause, and reset the countdown timer, and log completed or manual study sessions with notes. |
| **FR-05** | Readiness Dashboard & Summary | The system shall calculate and display overall syllabus completion `%`, total focused study hours, per-course progress bars, and upcoming exam day countdown badges. |
| **FR-06** | Persistent Local State | All courses, syllabus topics, study sessions, and preferences in the web app shall persist automatically in browser `localStorage` and reload cleanly across sessions. |
| **FR-07** | Backup, Restore & Sample Data | Users shall be able to export workspace data as a `.json` backup file, import and validate a `.json` backup, clear workspace data, or reset to sample CSE semester data. |
| **FR-08** | Theme & View Preferences | Users shall be able to toggle between **Light** and **Dark** themes and between **Comfortable** and **Compact** layout density. |

---

## 3. Non-Functional Requirements (NFR)

| ID | Category | Requirement Specification |
| :--- | :--- | :--- |
| **NFR-01** | **Usability** | Students shall be able to add a course, update a topic's status, or start a 25-minute sprint within 3 clicks, aided by clear empty-state guidance and inline error messages. |
| **NFR-02** | **Persistence & Fault Tolerance** | Storage wrappers (`SafeStorageDecorator` in C++ and `SafeStorage` in JS) must guard against corrupted JSON and storage quota/security errors by falling back to in-memory storage without crashing. |
| **NFR-03** | **Responsiveness** | The web interface shall adapt cleanly across mobile (`360px+`), tablet (`768px+`), and desktop (`1200px+`) screens using responsive CSS Grid and Flexbox. |
| **NFR-04** | **Maintainability & Extensibility** | Core domain creation, sorting/filtering algorithms, and storage safety shall be modularized in clean C++17 classes (`include/`, `src/`) using GoF design patterns with `>= 90%` line coverage. |
| **NFR-05** | **Minimal Deployment** | The web frontend (`index.html`, `frontend/styles.css`, `frontend/app.js`) shall run as pure static files with zero server dependencies, ready for instant deployment on GitHub Pages or Vercel. |

---

## 4. User Stories & Acceptance Criteria Across 5 Modules

### Module 1: Course & Subject Manager
> **US-01:** *As a student, I want to add, edit, and delete my semester courses and exam dates so that all my subjects are organized in one tracker.*
- **AC-1.1:** Valid course code (e.g., `CSE 3206`), title, and `YYYY-MM-DD` exam date create and persist a normalized course immediately.
- **AC-1.2:** Empty course titles or invalid calendar dates (e.g., `2026-02-29`) are rejected with a clear validation message.
- **AC-1.3:** Deleting a course removes the course along with its associated syllabus topics and study sessions.

### Module 2: Topic & Syllabus Tracker
> **US-02:** *As a student preparing for exams, I want to track syllabus topics (`pending`, `in-progress`, `done`) and sort/filter them by exam urgency or priority so I focus on the most important topics first.*
- **AC-2.1:** Clicking a topic status pill or dropdown updates its status and immediately refreshes readiness progress bars.
- **AC-2.2:** Filtering by course, status, or keyword displays matching topics or a helpful empty-state message when none match.
- **AC-2.3:** Switching to *Exam Urgency* orders topics from the nearest upcoming course exam ahead of later exams.

### Module 3: Focus Timer & Session Log
> **US-03:** *As a learner using time-boxed study sprints, I want to start, pause, and reset a countdown timer and log completed sessions so I can measure real study hours.*
- **AC-3.1:** Selecting `15m`, `25m`, `45m`, or `60m` updates the timer clock (`MM:SS`), and `Start` / `Pause` control countdown ticks accurately.
- **AC-3.2:** Clicking `Reset` stops an active sprint immediately and restores the full preset time without continuing to count down.
- **AC-3.3:** Completing a sprint or logging manual minutes appends a timestamped `StudySession` record to the session log.

### Module 4: Readiness Dashboard & Summary
> **US-04:** *As an exam candidate, I want a visual dashboard of completion percentages, progress bars, and exam countdowns so I can spot under-prepared courses early.*
- **AC-4.1:** Summary KPI cards display overall completion `%`, topics done, total focused study hours, and next exam countdown.
- **AC-4.2:** Empty topic lists or courses with `0` topics safely display `0%` readiness without division-by-zero errors.
- **AC-4.3:** Exams within `7` days display an urgent badge style distinct from later exams.

### Module 5: Data & Settings Manager
> **US-05:** *As a student studying across devices, I want to export/import JSON backups, reset sample data, and toggle dark/compact modes.*
- **AC-5.1:** Clicking **Export JSON Backup** downloads a timestamped `.json` file containing courses, topics, sessions, and settings.
- **AC-5.2:** Importing valid JSON restores the workspace, while malformed JSON shows an error alert without corrupting existing state.
- **AC-5.3:** Toggling **Light/Dark** theme and **Comfortable/Compact** view updates the UI immediately and persists in `localStorage`.

