# 03 — Software Architecture & C++17 Design Patterns

All core domain creation, sorting/filtering algorithms, storage fault tolerance, and countdown timer logic are implemented in clean, easy-to-understand **C++17** (`include/` and `src/`), implementing **3 Gang-of-Four (GoF) Design Patterns** across **all 3 categories** (*Creational*, *Behavioral*, and *Structural*).

---

## 1. Summary of Implemented Design Patterns

| # | Pattern Name | GoF Category | C++ Files | Purpose in StudySprint |
| :- | :--- | :--- | :--- | :--- |
| **1** | **Factory Pattern** (`StudyEntityFactory`) | **Creational** | `include/StudyEntityFactory.hpp`<br>`src/StudyEntityFactory.cpp` | Creates standardized `Course`, `Topic`, and `StudySession` structs with whitespace trimming, uppercase code formatting, defaults, and `std::invalid_argument` validation. |
| **2** | **Strategy Pattern** (`ITopicSortStrategy` + `TopicQueryContext`) | **Behavioral** | `include/TopicSortStrategy.hpp`<br>`src/TopicSortStrategy.cpp` | Switches topic sorting algorithms at runtime (*Exam Urgency*, *Completion Status*, *Topic Priority*) cleanly via polymorphism (`virtual ... override`). |
| **3** | **Decorator Pattern** (`SafeStorageDecorator` + `IStorageObserver`) | **Structural** *(+ Observer hook)* | `include/StorageDecorator.hpp`<br>`src/StorageDecorator.cpp` | Wraps any `IStorage` implementation with `try/catch` safety, JSON structure verification, observer notifications, and automatic fallback to `InMemoryStorage`. |

---

## 2. Mermaid.js UML Class Diagram (C++17 Core)

```mermaid
classDiagram
    class Course {
        +string id
        +string code
        +string title
        +string examDate
        +string color
        +int targetHours
    }

    class Topic {
        +string id
        +string courseId
        +string title
        +TopicStatus status
        +TopicPriority priority
        +int estimatedMinutes
    }

    class StudySession {
        +string id
        +string courseId
        +string topicId
        +int durationMinutes
        +string notes
    }

    %% 1. Creational: Factory Pattern
    class StudyEntityFactory {
        +createCourse(code, title, examDate, targetHours, color, customId)$ Course
        +createTopic(courseId, title, status, priority, estimatedMinutes, customId)$ Topic
        +createSession(courseId, durationMinutes, notes, topicId, customId)$ StudySession
        +isValidIsoDate(dateStr)$ bool
    }

    StudyEntityFactory ..> Course : creates & validates
    StudyEntityFactory ..> Topic : creates & validates
    StudyEntityFactory ..> StudySession : creates & validates

    %% 2. Behavioral: Strategy Pattern
    class ITopicSortStrategy {
        <<interface>>
        +getName()* string
        +sort(topics, courses)* vector~Topic~
    }

    class ExamUrgencySortStrategy {
        +getName() string
        +sort(topics, courses) vector~Topic~
    }

    class StatusSortStrategy {
        +getName() string
        +sort(topics, courses) vector~Topic~
    }

    class PrioritySortStrategy {
        +getName() string
        +sort(topics, courses) vector~Topic~
    }

    class TopicQueryContext {
        -const ITopicSortStrategy* strategy_
        +setStrategy(strategy) void
        +getActiveStrategyName() string
        +query(topics, courses, courseIdFilter, statusFilter, keyword) vector~Topic~
    }

    ITopicSortStrategy <|.. ExamUrgencySortStrategy
    ITopicSortStrategy <|.. StatusSortStrategy
    ITopicSortStrategy <|.. PrioritySortStrategy
    TopicQueryContext o--> ITopicSortStrategy : delegates sort

    %% 3. Structural: Decorator Pattern (+ Observer)
    class IStorage {
        <<interface>>
        +setItem(key, value)* void
        +getItem(key, outValue)* bool
        +removeItem(key)* void
    }

    class InMemoryStorage {
        -map~string, string~ memory_
        +setItem(key, value) void
        +getItem(key, outValue) bool
        +removeItem(key) void
    }

    class IStorageObserver {
        <<interface>>
        +onStorageUpdated(key, value)* void
    }

    class SafeStorageDecorator {
        -IStorage* primary_
        -InMemoryStorage fallback_
        -bool usingFallback_
        -vector~IStorageObserver*~ observers_
        +addObserver(observer) void
        +saveSafe(key, jsonPayload) bool
        +loadSafe(key, defaultJson) string
        +isUsingFallback() bool
    }

    IStorage <|.. InMemoryStorage
    IStorage <|.. SafeStorageDecorator
    SafeStorageDecorator o--> IStorage : wraps primary_
    SafeStorageDecorator *--> InMemoryStorage : fallback_
    SafeStorageDecorator o--> IStorageObserver : notifies

    %% Timer & Clock Abstraction
    class IClock {
        <<interface>>
        +nowSeconds()* long
    }

    class SystemClock {
        +nowSeconds() long
    }

    class FocusTimer {
        -const IClock* clock_
        -int totalSeconds_
        -int remainingSeconds_
        -bool running_
        +start() void
        +pause() void
        +reset() void
        +getRemainingSeconds() int
    }

    IClock <|.. SystemClock
    FocusTimer o--> IClock : reads time
```

---

## 3. Problem Solved & Rejected Alternatives

### 1. Factory Pattern — `StudyEntityFactory` (Creational)
- **What Problem It Solves:**
  Without a factory, constructing `Course`, `Topic`, and `StudySession` structs across forms, sample data, and JSON imports leads to duplicated input checks, untrimmed strings (`"  cse 3206 "`), missing default values (`TopicStatus::Pending`, `30` estimated minutes), and invalid calendar dates like `"2026-02-29"` slipping into state. `StudyEntityFactory` guarantees every entity created anywhere in the system is normalized and valid—or throws a clear `std::invalid_argument`.
- **Rejected Alternative:** *Fluent Builder Pattern (`CourseBuilder().setCode(...).setTitle(...).build()`)*  
  - **Reason Rejected:** Our domain structs have 5–6 straightforward fields rather than deeply nested optional sub-objects. A multi-step Builder class per entity would double C++ boilerplate without adding clarity over clean factory methods with default parameters.

### 2. Strategy Pattern — `ITopicSortStrategy` & `TopicQueryContext` (Behavioral)
- **What Problem It Solves:**
  Students switch how they view syllabus topics depending on their study goal: sorting by **Exam Urgency** before finals, **Completion Status** (`in-progress` first) during daily sprints, or **Topic Priority** (`high` first) when triaging hard chapters. Putting all sorting comparators inside one giant `if / else if` function violates the **Open/Closed Principle (OCP)**. Polymorphic subclasses of `ITopicSortStrategy` allow `TopicQueryContext::setStrategy()` to swap algorithms cleanly at runtime and make adding new strategies effortless.
- **Rejected Alternative:** *Hardcoded `enum SortMode` with a monolithic `switch` block inside the query function*  
  - **Reason Rejected:** A monolithic `switch` couples every sorting algorithm and course-lookup helper into one growing function, requiring modification of existing tested code whenever a new sort rule is added.

### 3. Decorator Pattern — `SafeStorageDecorator` (Structural)
- **What Problem It Solves:**
  External key-value persistence (such as browser `localStorage` or disk storage) can throw runtime errors when storage quota is full (`QuotaExceededError`), when privacy mode blocks access (`SecurityError`), or when saved JSON is corrupted. `SafeStorageDecorator` implements the same `IStorage` interface as the underlying storage while transparently wrapping reads/writes in `try/catch` guards, verifying JSON delimiters, notifying `IStorageObserver` listeners, and failing over automatically to an internal `InMemoryStorage` backup.
- **Rejected Alternative:** *Inheritance Subclassing (`SafeFileStorage : public FileStorage`)*  
  - **Reason Rejected:** Inheritance locks fault-tolerance logic to a single concrete storage class. Using object composition via Decorator lets us wrap *any* `IStorage` implementation—including `MockStorage` in unit tests—with identical fallback behavior.

