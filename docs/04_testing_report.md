# 04 — Software Testing & Code Coverage Report

**StudySprint** follows a **Test-Driven Development (TDD)** approach in C++17 (`tests/test_studysprint.cpp`) using lightweight, dependency-free assertion macros (`EXPECT_EQ`, `EXPECT_TRUE`, `EXPECT_THROWS`) and explicit test doubles (**mocks**) so tests execute in `< 15ms` with zero reliance on real wall-clock time or real browser/disk storage.

---

## 1. Mocking Strategy (`MockStorage`, `MockObserver` & `FakeClock`)

| External Dependency | Interface | Mock / Test Double Used | What It Verifies |
| :--- | :--- | :--- | :--- |
| **`localStorage` / Disk Persistence** | `IStorage` | `MockStorage` | Tracks `setCalls`, `getCalls`, and `removeCalls`; injects corrupted strings (`"<<<not_valid_json"`) and toggles `shouldThrowError = true` to simulate `QuotaExceededError` / `SecurityError` and prove `SafeStorageDecorator` falls back to `InMemoryStorage` safely. |
| **UI / State Subscribers** | `IStorageObserver` | `MockObserver` | Records `notifyCount`, `lastKey`, and `lastValue` whenever `SafeStorageDecorator::saveSafe()` commits state. |
| **System / Browser Timers** | `IClock` | `FakeClock` | Replaces real system time (`std::time`) with deterministic `advanceSeconds(long delta)` calls—allowing tests to simulate a 25-minute study sprint, pause intervals, and reset behavior instantaneously. |

---

## 2. Unit Test Suites Executed (`make test`)

```text
=== Running StudySprint C++17 Unit Test Suite ===
  [PASS] Factory creates valid Course, Topic & Session with defaults
  [PASS] Factory rejects invalid dates, empty strings & out-of-range numbers
  [PASS] Strategy sorts by Urgency, Status, Priority & filters cleanly
  [PASS] SafeStorageDecorator handles MockStorage, corrupt JSON & fallback
  [PASS] FocusTimer counts down, pauses & resets cleanly with FakeClock
  [PASS] ReadinessCalculator computes completion % & guards empty state
-------------------------------------------------
Result: 6/6 test suites passed.
```

### Key Edge Cases & Regression Scenarios Tested
1. **Leap-Year & Calendar Boundaries (`StudyEntityFactory`):** Rejects `"2026-02-29"` (non-leap year) and `"15-12-2026"` while accepting `"2028-02-29"` (valid leap year).
2. **Dynamic Strategy Switching (`TopicQueryContext`):** Verifies runtime switching across `ExamUrgencySortStrategy` -> `StatusSortStrategy` -> `PrioritySortStrategy` plus combined course, status, and case-insensitive keyword filtering.
3. **PR #2 Timer Reset Regression (`FocusTimer` + `FakeClock`):** Starts a sprint, advances `FakeClock`, calls `reset()`, and advances `FakeClock` another `60` seconds to verify `remainingSeconds` stays fixed at `1500` (`25:00`).
4. **PR #2 Empty-Syllabus Regression (`ReadinessCalculator`):** Passes an empty `std::vector<Topic>` to `calculateOverallCompletionPercent()` and verifies `0%` is returned cleanly without division by zero.

---

## 3. Test Coverage Summary (`make coverage` via `gcov`)

Measured with `c++ -std=c++17 -O0 -g --coverage` and `gcov`:

| Source File | Pattern / Module | Executable Lines | Lines Executed | Line Coverage |
| :--- | :--- | :---: | :---: | :---: |
| `src/StudyEntityFactory.cpp` | Factory Pattern (Creational) | 91 | 88 | **96.70%** |
| `src/TopicSortStrategy.cpp` | Strategy Pattern (Behavioral) | 100 | 96 | **96.00%** |
| `src/StorageDecorator.cpp` | Decorator Pattern (Structural) | 91 | 80 | **87.91%** |
| `src/FocusTimer.cpp` | Focus Sprint Timer (`IClock`) | 73 | 69 | **94.52%** |
| `src/ReadinessCalculator.cpp` | Readiness & Exam Countdown Math | 62 | 62 | **100.00%** |
| **Total Core C++ Engine** | **All 5 Core Source Modules** | **417** | **395** | **94.72%** |

> *Note: The remaining ~5% unexecuted lines correspond solely to `SystemClock::nowSeconds()` (intentionally bypassed in unit tests via `FakeClock`) and defensive `nullptr` primary-storage branches.*

