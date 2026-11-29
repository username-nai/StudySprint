# 06 — New Tool / Technique Beyond Syllabus

## Selected Technique: Automated C++ Strict Static Warning Gate + `gcov` Coverage + GitHub Actions CI Pipeline

To go beyond manual local compilation and ad-hoc browser testing, we configured an **automated Continuous Integration (CI) & Static Quality Pipeline** combining:
1. **Strict Compiler Static Analysis (`make lint`):** Enforces `-std=c++17 -Wall -Wextra -Wpedantic -Werror -fsyntax-only` across all C++ implementation, CLI, and test files—turning any unused variable, implicit sign conversion, missing virtual destructor, or non-standard C++ extension into an immediate build failure.
2. **Automated Line Coverage Instrumentation (`make coverage`):** Compiles core C++ modules with `-O0 -g --coverage` and runs `gcov` to measure exact line execution percentages across all design patterns.
3. **Frontend JavaScript Syntax Gate (`node --check frontend/app.js`):** Validates the standalone browser script for syntax errors without requiring a heavy bundler.
4. **GitHub Actions Workflow (`.github/workflows/ci.yml`):** Automatically runs all four checks (`make lint`, `make coverage`, `make run`, and `node --check frontend/app.js`) in a clean Ubuntu runner on every `git push` and Pull Request targeting `main`.

---

## Why We Picked This Technique

In university group or sessional projects, two problems frequently break demos at the last minute:
- **"Works on my machine" compiler differences:** Code that compiles with permissive flags on one laptop may hide subtle bugs (unused parameters, signed/unsigned `size_t` mismatches, or missing header includes) on Linux/GCC.
- **Unverified edits to either C++ or Web UI files:** Having a single unified CI workflow ensures neither C++ OOP changes nor HTML/JS frontend edits can merge into `main` if any unit test, compiler warning, or JS syntax check fails.

---

## What It Caught & Verified in StudySprint

1. **Toolbar Toolchain Compatibility (`Makefile` + `gcov`):**
   When first running `make coverage` on macOS, GNU Make's built-in `CXX = c++` (Apple Clang) generated `.gcno` format `408*` while Homebrew `gcov-15` expected GCC `B52*`. Running the automated pipeline caught this mismatch immediately, prompting us to align `CXX := c++` with `GCOV := gcov` so coverage runs portably on both macOS and Ubuntu CI.
2. **Unused Parameter & Signed/Unsigned Cleanliness (`-Wall -Wextra -Werror`):**
   In `StatusSortStrategy::sort()` and `PrioritySortStrategy::sort()`, the `courses` parameter required by the polymorphic `ITopicSortStrategy` interface is intentionally unused. Strict `-Wextra -Werror` enforced explicit `const std::vector<Course>& /*courses*/` annotation and safe `std::size_t` loop indexing, resulting in **0 warnings and 0 errors**:
   ```text
   Static check passed: 0 warnings, 0 errors (-Wall -Wextra -Wpedantic -Werror).
   ```
3. **Verified Coverage & Syntax Metrics:**
   - Confirmed **6/6 C++ unit test suites passing** with **94.72% line coverage** (`395 / 417` lines).
   - Confirmed `frontend/app.js` passes static syntax verification cleanly.

