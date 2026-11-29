# ⚡ StudySprint — Semester Study & Exam Prep Tracker

**StudySprint** is a semester study and exam preparation tracker combining:
1. **Standalone Interactive Web Frontend (`index.html`, `frontend/styles.css`, `frontend/app.js`):** A clean, responsive, zero-dependency browser application persisting all data in `localStorage`—ready to open directly in any browser or deploy instantly to **GitHub Pages / Vercel**.
2. **Clean, Easy-to-Understand C++17 Core & TDD Suite (`include/`, `src/`, `tests/`):** Modular C++ implementations of the **3 GoF Design Patterns** (*Factory*, *Strategy*, and *SafeStorageDecorator*), `FocusTimer` (with `IClock` fake-timer mocking), `ReadinessCalculator`, and automated `gcov` code coverage (`94.72%`).

---

## 📂 Project Structure

```text
StudySprint/
├── index.html                      # Interactive Web App entry (open directly in browser!)
├── frontend/
│   ├── styles.css                  # Responsive Light/Dark + Comfortable/Compact CSS
│   └── app.js                      # 5 interactive frontend modules + localStorage engine
├── include/                        # Clean, commented C++17 headers (.hpp)
│   ├── AppConfig.hpp               # Shared app constants
│   ├── Models.hpp                  # Course, Topic, StudySession & CourseReadiness structs
│   ├── StudyEntityFactory.hpp      # Pattern 1 (Creational): Factory Pattern
│   ├── TopicSortStrategy.hpp       # Pattern 2 (Behavioral): Strategy Pattern
│   ├── StorageDecorator.hpp        # Pattern 3 (Structural): Decorator + Observer hook
│   ├── FocusTimer.hpp              # Countdown sprint timer with injectable IClock
│   └── ReadinessCalculator.hpp     # Completion % & exam day countdown calculator
├── src/                            # Readable C++17 implementations (.cpp) + CLI demo
├── tests/
│   └── test_studysprint.cpp        # TDD unit tests using MockStorage & FakeClock
├── Makefile                        # Build, test, gcov coverage & strict lint commands
├── .github/workflows/ci.yml        # Automated GitHub Actions CI pipeline
└── docs/                           # Complete SDLC documentation (01 through 06)
```

---

## 🚀 How to Run Locally

### A. Run the Interactive Web Frontend (Browser)
No build tools or servers are required! Choose either method:
```bash
# Option 1: Open index.html directly in your default browser (macOS)
open index.html

# Option 2: Serve over localhost using Python's built-in static server
python3 -m http.server 8000
# Then visit http://localhost:8000 in Chrome / Safari / Edge
```

### B. Compile, Test & Check Coverage of the C++17 Core
Requires standard `c++` (`clang++` or `g++`) and `make`:
```bash
# 1. Run unit tests (MockStorage + FakeClock)
make test

# 2. Run unit tests with gcov line coverage report
make coverage

# 3. Run strict C++17 static analysis (-Wall -Wextra -Wpedantic -Werror)
make lint

# 4. Run the C++17 console demo showcasing all 3 GoF patterns
make run

# 5. Clean build & coverage artifacts
make clean
```

---

## 🎬 How to Demo the 5 Frontend Features Live

1. **📊 Readiness Dashboard:** Open `index.html` — pre-loaded CSE courses (`CSE 3206`, `CSE 3201`, `CSE 3203`, `CSE 3209`) immediately show overall completion `%`, progress bars, logged hours, and upcoming exam countdown badges.
2. **📚 Course & Subject Manager:** Switch to **Courses** -> add a new course (e.g., `CSE 3207`, pick an exam date & color swatch), edit an existing course, or delete one to see cascading cleanup.
3. **✅ Topic & Syllabus Tracker:** Switch to **Syllabus** -> add a topic, click any status pill (`pending -> in-progress -> done`), filter by Course/Status/Search, and change the **Sort Strategy** dropdown between *Exam Urgency*, *Status*, and *Priority*.
4. **⏱ Focus Timer & Session Log:** Switch to **Focus Timer** -> choose `15 / 25 / 45 / 60 min`, test **Start**, **Pause**, and **Reset**, then click **Complete & Log** (or log manual minutes) to record a study session.
5. **⚙ Data & Settings Manager:** Switch to **Data & Settings** (or use the top-right buttons) -> toggle **Dark Mode** and **Compact View**, click **Export JSON Backup**, test **Clear All Workspace Data** (verifying clean `0%` empty states), and click **Import JSON Backup** or **Reset to Sample Semester Data**.

---

## 🌐 Minimal Static Deployment (GitHub Pages / Vercel)

Because `index.html` and `frontend/` are pure static files using `localStorage`, deployment requires **zero build configuration**:

### Deploy to GitHub Pages
1. Push this repository to GitHub.
2. Open **Settings -> Pages -> Build and deployment**.
3. Select **Deploy from a branch** -> Branch: `main` / Folder: `/ (root)` -> **Save**.
4. Your live **StudySprint** app will be published at `https://<your-username>.github.io/<repo-name>/`.

### Deploy to Vercel
1. Import the GitHub repository at [vercel.com/new](https://vercel.com/new).
2. Leave **Framework Preset** as `Other` (no build command needed; root directory `./`).
3. Click **Deploy** for an instant HTTPS URL.

---

## 📑 SDLC Documentation (`docs/`)

- [`docs/01_requirements.md`](docs/01_requirements.md) — Agile (Scrum/Kanban) justification, FRs, NFRs, and User Stories across 5 modules
- [`docs/02_mockup.md`](docs/02_mockup.md) — UI layout wireframes and prototype architecture diagram
- [`docs/03_architecture.md`](docs/03_architecture.md) — C++17 UML Class Diagram (Mermaid) & 3 GoF Design Patterns with rejected alternatives
- [`docs/04_testing_report.md`](docs/04_testing_report.md) — TDD approach, `MockStorage` & `FakeClock` mocks, and `gcov` Coverage Summary (`94.72%`)
- [`docs/05_git_workflow.md`](docs/05_git_workflow.md) — Branch graph, 2 simulated PRs (1 accepted, 1 revised), and real merge conflict resolution
- [`docs/06_new_technique.md`](docs/06_new_technique.md) — Strict C++ static warning gate + `gcov` + GitHub Actions CI workflow

