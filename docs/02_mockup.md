# 02 — UI Layout Sketch & Interactive Prototype Map

**StudySprint** provides a clean, single-page browser layout (`index.html` + `frontend/styles.css` + `frontend/app.js`) where all 5 modules are reachable in one click, serving directly as the live interactive working prototype.

---

## 1. Desktop Wireframe Layout (`>= 1024px`)

```text
+-----------------------------------------------------------------------------------+
| [⚡ StudySprint]  Semester Study & Exam Prep Tracker     [Compact View] [🌙 Dark]  |
+-----------------------------------------------------------------------------------+
|  NAVIGATION TABS:                                                                 |
|  [📊 Dashboard]  [📚 Courses (4)]  [✅ Syllabus (8)]  [⏱ Focus Timer (3)]  [⚙ Data]|
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  +-----------------+ +-----------------+ +-----------------+ +-----------------+  |
|  | OVERALL READY   | | SYLLABUS TOPICS | | FOCUSED TIME    | | NEXT EXAM       |  |
|  |      38%        | |     3 / 8       | |    2.0 hrs      | |      5d         |  |
|  | [======-------] | | 3 in-progress   | | 3 sprints       | | CSE 3206        |  |
|  +-----------------+ +-----------------+ +-----------------+ +-----------------+  |
|                                                                                   |
|  +---------------------------------------------+ +-----------------------------+  |
|  | 📊 COURSE READINESS & EXAM COUNTDOWNS       | | 🔥 HIGHEST-URGENCY TOPICS   |  |
|  |                                             | |                             |  |
|  | ┃ CSE 3206 — Software Engineering    [5d!]  | | TDD Unit Testing with Mocks |  |
|  | ┃ [==========----------] 50% (2/4 topics)   | | [CSE 3206] [HIGH] ~45m      |  |
|  |                                             | |                             |  |
|  | ┃ CSE 3201 — Operating Systems      [11d]   | | Git Branches & PR Review    |  |
|  | ┃ [==========----------] 50% (1/2 topics)   | | [CSE 3206] [HIGH] ~40m      |  |
|  +---------------------------------------------+ +-----------------------------+  |
+-----------------------------------------------------------------------------------+
```

---

## 2. Interactive Module Views

### Module 1 & 2: Courses & Syllabus Tracker
```text
+-----------------------------------------------------------------------------------+
| Course Filter: [All Courses v]  Status: [All | Pending | In-Progress | Done]      |
| Sort Strategy: [Exam Urgency (Nearest Exam First) v]  Search: [Search topic... ]  |
+-----------------------------------------------------------------------------------+
| [in-progress] TDD Unit Testing with MockStorage   [CSE 3206] [HIGH] ~45m [Status] |
| [pending]     Git Feature Branches & PR Review    [CSE 3206] [HIGH] ~40m [Status] |
| [done]        C++ GoF Factory & Strategy Patterns [CSE 3206] [HIGH] ~50m [Status] |
+-----------------------------------------------------------------------------------+
```

### Module 3 & 5: Focus Sprint Timer & Data/Settings Manager
```text
+---------------------------------------+ +-----------------------------------------+
|       ⏱ FOCUS SPRINT TIMER            | |     💾 BACKUP, RESTORE & PREFERENCES    |
|                                       | |                                         |
|  Course: [CSE 3206 - Software Eng v]  | |  Theme:   [☀ Light]  [🌙 Dark]          |
|  Preset: [15m] [25m*] [45m] [60m]     | |  Density: [Comfortable] [Compact]       |
|                                       | |                                         |
|              25 : 00                  | |  [⬇ Export JSON Backup]                 |
|                                       | |  [⬆ Import JSON Backup (.json)]         |
|  [▶ Start] [↺ Reset] [✓ Complete]     | |  [↻ Reset to Sample Semester Data]      |
+---------------------------------------+ +-----------------------------------------+
```

---

## 3. Architecture Synchronization Diagram

```mermaid
flowchart LR
    subgraph Browser["Interactive Web Prototype (index.html + frontend/app.js)"]
        UI["5 Interactive UI Modules"]
        JSStore["Vanilla JS Store + SafeStorage"]
        LS[("Browser localStorage")]
        UI <--> JSStore <--> LS
    end

    subgraph CppCore["C++17 Core OOP & TDD Suite (include/ + src/ + tests/)"]
        Factory["StudyEntityFactory (Creational)"]
        Strategy["ITopicSortStrategy (Behavioral)"]
        Decorator["SafeStorageDecorator (Structural)"]
        Timer["FocusTimer + ReadinessCalculator"]
    end

    CppCore -. "Mirrored OOP Design & Verified via gcov" .-> JSStore
```

