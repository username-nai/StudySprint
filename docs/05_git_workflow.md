# 05 — Configuration Management & Git Workflow

**StudySprint** uses a clean **Feature-Branch + Pull Request Workflow** with **Conventional Commits** (`chore:`, `feat:`, `fix:`, `test:`, `docs:`) so `main` stays working, tested, and ready to demo at every milestone.

---

## 1. Branch Naming & Commit Structure

### Repository Branches
- `main` — Stable integration branch receiving `--no-ff` merge commits.
- `feat/cpp-design-patterns` — C++17 implementations of Factory, Strategy, and SafeStorageDecorator (**Simulated PR #1**).
- `feat/timer-and-readiness` — `FocusTimer`, `ReadinessCalculator`, C++ CLI demo, PR review bug fixes, and unit tests (**Simulated PR #2**).
- `feat/web-frontend-and-settings` — Standalone HTML/CSS/JS StudySprint web UI (`localStorage`), backup/theme settings, and `AppConfig.hpp` update (**Merge Conflict Branch**).
- `docs/sdlc-reports-and-ci` — GitHub Actions CI pipeline (`.github/workflows/ci.yml`), SDLC reports (`docs/01`–`06`), and `README.md`.

### Git Branch & Merge Graph (`git log --graph --oneline --all`)
```text
* da2719f (docs/sdlc-reports-and-ci) chore: configure GitHub Actions CI for C++ lint, gcov coverage, and JS check
*   afde37d (main) Merge branch 'feat/web-frontend-and-settings' into main (resolve AppConfig conflict)
|\
| * 42aeb47 (feat/web-frontend-and-settings) feat: add standalone HTML/CSS/JS web frontend and backup settings
* |   114e192 Merge pull request #2 from feat/timer-and-readiness
|\ \
| |/
|/|
| * d3a9625 (feat/timer-and-readiness) fix: stop timer on reset, guard empty readiness math, and add C++ unit tests
| * 3d86e92 feat: implement FocusTimer engine, ReadinessCalculator, and C++ demo runner
|/
*   3fdf670 Merge pull request #1 from feat/cpp-design-patterns
|\
| * da081f0 (feat/cpp-design-patterns) feat: implement Factory, Strategy, and SafeStorageDecorator patterns in C++
|/
* 3c97414 chore: initialize StudySprint C++17 project structure and domain models
```

---

## 2. Two Simulated Pull Requests

### Pull Request #1 — **ACCEPTED** on First Review
- **Branch:** `feat/cpp-design-patterns` -> `main`
- **Commit:** `da081f0` (`feat: implement Factory, Strategy, and SafeStorageDecorator patterns in C++`)
- **Merge Commit:** `3fdf670` (`Merge pull request #1 from feat/cpp-design-patterns`)
- **Review Summary (`APPROVED ✅`):**
  - Verified clean C++17 header/implementation separation across `StudyEntityFactory`, `ITopicSortStrategy` (`ExamUrgencySortStrategy`, `StatusSortStrategy`, `PrioritySortStrategy`), and `SafeStorageDecorator`.
  - Confirmed exception-safe fallback to `InMemoryStorage` and clean polymorphic virtual destructors with zero compiler warnings.

---

### Pull Request #2 — **INITIALLY REJECTED (Changes Requested) -> REVISED & MERGED**
- **Branch:** `feat/timer-and-readiness` -> `main`
- **Initial Commit:** `3d86e92` (`feat: implement FocusTimer engine, ReadinessCalculator, and C++ demo runner`)
- **Initial Review Outcome (`CHANGES REQUESTED ❌`):**
  1. **Timer Reset Bug (`src/FocusTimer.cpp`):** `FocusTimer::reset()` restored `remainingSeconds_ = totalSeconds_` **without setting `running_ = false;`**. If a student clicked Reset while a sprint was actively ticking, the timer stayed in running state and continued subtracting elapsed seconds!
  2. **Missing Empty-State Guard (`src/ReadinessCalculator.cpp`):** `ReadinessCalculator::calculateOverallCompletionPercent()` divided `doneCount * 100.0 / topics.size()` without checking `if (topics.empty()) return 0;`, producing undefined division-by-zero behavior when a workspace had zero syllabus topics.
- **Follow-up Fix & Test Commit:** `d3a9625` (`fix: stop timer on reset, guard empty readiness math, and add C++ unit tests`)
  - Added `running_ = false;` inside `FocusTimer::reset()`.
  - Added `if (topics.empty()) return 0;` at the top of `calculateOverallCompletionPercent()`.
  - Added `tests/test_studysprint.cpp` with `FakeClock` and empty-vector regression assertions proving both bugs are permanently resolved.
- **Final Review Outcome (`APPROVED & MERGED ✅`):**
  - Merged cleanly into `main` at commit `114e192`.

---

## 3. Intentional Real Merge Conflict & Resolution

### How the Conflict Was Created
1. Both `feat/timer-and-readiness` and `feat/web-frontend-and-settings` branched off `main` at `3fdf670`.
2. `feat/timer-and-readiness` modified `include/AppConfig.hpp` to set `APP_VERSION = "1.1.0"`, `APP_TAGLINE = "Focused Study Sprints & Exam Readiness Engine"`, and `DEFAULT_SPRINT_MINUTES = 25`, merging into `main` at `114e192`.
3. Independently, `feat/web-frontend-and-settings` (`42aeb47`) modified the exact same lines in `include/AppConfig.hpp` to set `APP_VERSION = "1.2.0"` and `BACKUP_FILE_PREFIX = "studysprint-backup"`.
4. Merging `feat/web-frontend-and-settings` into `main` triggered a real Git merge conflict:
   ```text
   Auto-merging include/AppConfig.hpp
   CONFLICT (content): Merge conflict in include/AppConfig.hpp
   Automatic merge failed; fix conflicts and then commit the result.
   ```

### Exact Conflict Markers in `include/AppConfig.hpp`
```cpp
const std::string APP_NAME = "StudySprint";
<<<<<<< HEAD
const std::string APP_TAGLINE = "Focused Study Sprints & Exam Readiness Engine";
const std::string APP_VERSION = "1.1.0";
const int DEFAULT_SPRINT_MINUTES = 25;
=======
const std::string APP_TAGLINE = "Offline-First Web Frontend & C++17 Core";
const std::string APP_VERSION = "1.2.0";
const std::string BACKUP_FILE_PREFIX = "studysprint-backup";
>>>>>>> feat/web-frontend-and-settings
const std::string STORAGE_KEY = "studysprint_state_v1";
```

### Resolution Note (`afde37d`)
Both branches introduced distinct constants needed by the application (`DEFAULT_SPRINT_MINUTES` for the timer module and `BACKUP_FILE_PREFIX` for backup exports). Instead of discarding either side, we manually edited `include/AppConfig.hpp` to retain **both** constants alongside unified `APP_VERSION = "1.2.0"` and `APP_TAGLINE = "Semester Study Sprints, Exam Readiness & Offline Backup"`, verified compilation with `make lint` and `make test`, and committed merge commit `afde37d`.

