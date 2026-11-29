#include "FocusTimer.hpp"
#include "Models.hpp"
#include "ReadinessCalculator.hpp"
#include "StorageDecorator.hpp"
#include "StudyEntityFactory.hpp"
#include "TopicSortStrategy.hpp"

#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

using namespace StudySprint;

// ============================================================================
// Minimal, Easy-to-Understand Unit Testing Macros (Zero External Dependencies)
// ============================================================================
static int g_testsRun = 0;
static int g_testsPassed = 0;

#define EXPECT_TRUE(cond)                                                      \
    do {                                                                       \
        if (!(cond)) {                                                         \
            throw std::runtime_error(std::string("Assertion failed at line ") +\
                                     std::to_string(__LINE__) + ": " #cond);   \
        }                                                                      \
    } while (0)

#define EXPECT_EQ(actual, expected)                                            \
    do {                                                                       \
        if (!((actual) == (expected))) {                                       \
            throw std::runtime_error(std::string("Equality failed at line ") + \
                                     std::to_string(__LINE__) + ": " #actual   \
                                     " != " #expected);                        \
        }                                                                      \
    } while (0)

#define EXPECT_THROWS(expr)                                                    \
    do {                                                                       \
        bool caught = false;                                                   \
        try {                                                                  \
            expr;                                                              \
        } catch (const std::exception&) {                                      \
            caught = true;                                                     \
        }                                                                      \
        if (!caught) {                                                         \
            throw std::runtime_error(std::string("Expected exception at ") +   \
                                     std::to_string(__LINE__) + ": " #expr);   \
        }                                                                      \
    } while (0)

static void runTest(const std::string& name, void (*testFn)()) {
    ++g_testsRun;
    try {
        testFn();
        ++g_testsPassed;
        std::cout << "  [PASS] " << name << "\n";
    } catch (const std::exception& ex) {
        std::cerr << "  [FAIL] " << name << " -> " << ex.what() << "\n";
    }
}

// ============================================================================
// Test Doubles / Mocks (MockStorage for localStorage & FakeClock for Timers)
// ============================================================================

class MockStorage : public IStorage {
public:
    bool shouldThrowError = false;
    int setCalls = 0;
    int getCalls = 0;
    int removeCalls = 0;
    std::map<std::string, std::string> data;

    void setItem(const std::string& key, const std::string& value) override {
        ++setCalls;
        if (shouldThrowError) {
            throw std::runtime_error("QuotaExceededError: Mock storage full");
        }
        data[key] = value;
    }

    bool getItem(const std::string& key, std::string& outValue) const override {
        const_cast<MockStorage*>(this)->getCalls++;
        if (shouldThrowError) {
            throw std::runtime_error("SecurityError: Mock storage blocked");
        }
        auto it = data.find(key);
        if (it == data.end()) return false;
        outValue = it->second;
        return true;
    }

    void removeItem(const std::string& key) override {
        ++removeCalls;
        if (shouldThrowError) {
            throw std::runtime_error("SecurityError: Mock storage blocked");
        }
        data.erase(key);
    }
};

class MockObserver : public IStorageObserver {
public:
    int notifyCount = 0;
    std::string lastKey;
    std::string lastValue;

    void onStorageUpdated(const std::string& key, const std::string& value) override {
        ++notifyCount;
        lastKey = key;
        lastValue = value;
    }
};

class FakeClock : public IClock {
public:
    long currentSec = 10000;

    void advanceSeconds(long delta) {
        currentSec += delta;
    }

    long nowSeconds() const override {
        return currentSec;
    }
};

// ============================================================================
// 1. Factory Pattern Tests
// ============================================================================

void testFactoryCreatesValidEntitiesWithDefaults() {
    Course c = StudyEntityFactory::createCourse(
        "  cse 3206  ", "  Software Engineering Sessional ", "2026-12-15"
    );
    EXPECT_EQ(c.code, "CSE 3206");
    EXPECT_EQ(c.title, "Software Engineering Sessional");
    EXPECT_EQ(c.examDate, "2026-12-15");
    EXPECT_EQ(c.targetHours, 10);
    EXPECT_EQ(c.color, "#4f46e5");
    EXPECT_TRUE(!c.id.empty());

    Topic t = StudyEntityFactory::createTopic(c.id, "  GoF Design Patterns  ");
    EXPECT_EQ(t.courseId, c.id);
    EXPECT_EQ(t.title, "GoF Design Patterns");
    EXPECT_TRUE(t.status == TopicStatus::Pending);
    EXPECT_TRUE(t.priority == TopicPriority::Medium);
    EXPECT_EQ(t.estimatedMinutes, 30);

    StudySession s = StudyEntityFactory::createSession(c.id, 25, "  Pomodoro sprint  ", t.id);
    EXPECT_EQ(s.courseId, c.id);
    EXPECT_EQ(s.topicId, t.id);
    EXPECT_EQ(s.durationMinutes, 25);
    EXPECT_EQ(s.notes, "Pomodoro sprint");
}

void testFactoryRejectsInvalidInputs() {
    // Blank / short course code or title
    EXPECT_THROWS(StudyEntityFactory::createCourse(" ", "Valid Title", "2026-12-15"));
    EXPECT_THROWS(StudyEntityFactory::createCourse("CSE 3206", "X", "2026-12-15"));

    // Invalid calendar dates (bad format, Feb 30 non-leap, leap year check)
    EXPECT_THROWS(StudyEntityFactory::createCourse("CSE 3206", "Valid", "15-12-2026"));
    EXPECT_THROWS(StudyEntityFactory::createCourse("CSE 3206", "Valid", "2026-02-29"));
    EXPECT_TRUE(StudyEntityFactory::isValidIsoDate("2028-02-29")); // Valid leap year
    EXPECT_THROWS(StudyEntityFactory::createCourse("CSE 3206", "Valid", "2026-12-15", 0));

    // Invalid topic & session inputs
    EXPECT_THROWS(StudyEntityFactory::createTopic("", "Valid Topic"));
    EXPECT_THROWS(StudyEntityFactory::createTopic("crs_1", "A"));
    EXPECT_THROWS(StudyEntityFactory::createTopic("crs_1", "Valid", TopicStatus::Pending, TopicPriority::Low, -10));
    EXPECT_THROWS(StudyEntityFactory::createSession("", 25));
    EXPECT_THROWS(StudyEntityFactory::createSession("crs_1", 0));
    EXPECT_THROWS(StudyEntityFactory::createSession("crs_1", 900));
}

// ============================================================================
// 2. Strategy Pattern Tests
// ============================================================================

void testStrategySortingAndDynamicSwitching() {
    Course later = StudyEntityFactory::createCourse("CSE 3209", "AI", "2026-12-25", 12, "#7c3aed", "crs_later");
    Course urgent = StudyEntityFactory::createCourse("CSE 3206", "SE", "2026-12-03", 10, "#4f46e5", "crs_urgent");
    std::vector<Course> courses = {later, urgent};

    Topic t1 = StudyEntityFactory::createTopic("crs_later", "A* Search", TopicStatus::Pending, TopicPriority::High, 45, "t1");
    Topic t2 = StudyEntityFactory::createTopic("crs_urgent", "UML Diagrams", TopicStatus::Done, TopicPriority::Medium, 30, "t2");
    Topic t3 = StudyEntityFactory::createTopic("crs_urgent", "Strategy Pattern", TopicStatus::InProgress, TopicPriority::Medium, 40, "t3");
    Topic t4 = StudyEntityFactory::createTopic("crs_later", "Minimax", TopicStatus::InProgress, TopicPriority::Low, 60, "t4");
    std::vector<Topic> topics = {t1, t2, t3, t4};

    ExamUrgencySortStrategy urgencyStrat;
    StatusSortStrategy statusStrat;
    PrioritySortStrategy priorityStrat;

    // 1. Exam Urgency: crs_urgent first (unfinished t3 before done t2), then crs_later
    TopicQueryContext context(&urgencyStrat);
    EXPECT_EQ(context.getActiveStrategyName(), "Exam Urgency");
    auto byUrgency = context.query(topics, courses);
    EXPECT_EQ(byUrgency[0].id, "t3");
    EXPECT_EQ(byUrgency[1].id, "t2");
    EXPECT_EQ(byUrgency[2].id, "t1");
    EXPECT_EQ(byUrgency[3].id, "t4");

    // 2. Switch dynamically to Completion Status (InProgress -> Pending -> Done)
    context.setStrategy(&statusStrat);
    EXPECT_EQ(context.getActiveStrategyName(), "Completion Status");
    auto byStatus = context.query(topics, courses);
    EXPECT_EQ(byStatus[0].id, "t3");
    EXPECT_EQ(byStatus[1].id, "t4");
    EXPECT_EQ(byStatus[2].id, "t1");
    EXPECT_EQ(byStatus[3].id, "t2");

    // 3. Switch dynamically to Priority (High -> Medium -> Low)
    context.setStrategy(&priorityStrat);
    EXPECT_EQ(context.getActiveStrategyName(), "Topic Priority");
    auto byPriority = context.query(topics, courses);
    EXPECT_EQ(byPriority[0].id, "t1");
    EXPECT_EQ(byPriority[1].id, "t3");
    EXPECT_EQ(byPriority[2].id, "t2");
    EXPECT_EQ(byPriority[3].id, "t4");

    // 4. Filtering by courseId, status, and search keyword
    auto filteredCourse = context.query(topics, courses, "crs_later", "all", "");
    EXPECT_EQ(filteredCourse.size(), 2u);

    auto filteredStatus = context.query(topics, courses, "all", "in-progress", "");
    EXPECT_EQ(filteredStatus.size(), 2u);

    auto filteredKeyword = context.query(topics, courses, "all", "all", "minimax");
    EXPECT_EQ(filteredKeyword.size(), 1u);
    EXPECT_EQ(filteredKeyword[0].id, "t4");

    // Guard against null strategy pointer
    EXPECT_THROWS(context.setStrategy(nullptr));
}

// ============================================================================
// 3. Decorator Pattern + Mock Storage + Observer Tests
// ============================================================================

void testSafeStorageDecoratorWithMockAndFallback() {
    MockStorage mockPrimary;
    MockObserver observer;
    SafeStorageDecorator safeStorage(&mockPrimary);
    safeStorage.addObserver(&observer);

    // Normal save & load through mock storage
    bool ok = safeStorage.saveSafe("sprint_state", "{\"courses\":[]}");
    EXPECT_TRUE(ok);
    EXPECT_TRUE(!safeStorage.isUsingFallback());
    EXPECT_EQ(mockPrimary.setCalls, 1);
    EXPECT_EQ(observer.notifyCount, 1);
    EXPECT_EQ(observer.lastKey, "sprint_state");

    std::string loaded = safeStorage.loadSafe("sprint_state", "{\"default\":true}");
    EXPECT_EQ(loaded, "{\"courses\":[]}");
    EXPECT_EQ(mockPrimary.getCalls, 1);

    // Corrupted non-JSON payload returns defaultJson safely
    mockPrimary.data["corrupt_key"] = "<<<not_valid_json";
    EXPECT_EQ(safeStorage.loadSafe("corrupt_key", "{\"safe\":1}"), "{\"safe\":1}");

    // Simulate QuotaExceeded / SecurityError -> falls back to InMemoryStorage without crashing
    mockPrimary.shouldThrowError = true;
    bool savedPrimary = safeStorage.saveSafe("sprint_state", "[1,2,3]");
    EXPECT_TRUE(!savedPrimary);
    EXPECT_TRUE(safeStorage.isUsingFallback());

    // Even while primary throws on getItem, fallback returns latest data!
    std::string recovered;
    EXPECT_TRUE(safeStorage.getItem("sprint_state", recovered));
    EXPECT_EQ(recovered, "[1,2,3]");

    // removeItem never throws even when primary fails
    safeStorage.removeItem("sprint_state");
    EXPECT_TRUE(!safeStorage.getItem("sprint_state", recovered));
}

// ============================================================================
// 4. FocusTimer Tests with FakeClock (Timer Mocking)
// ============================================================================

void testFocusTimerCountdownPauseAndResetWithFakeClock() {
    FakeClock fakeClock;
    FocusTimer timer(&fakeClock, 25); // 1500 seconds

    EXPECT_EQ(timer.getTotalSeconds(), 1500);
    EXPECT_EQ(FocusTimer::formatClock(timer.getRemainingSeconds()), "25:00");
    EXPECT_TRUE(!timer.isRunning());

    // Start sprint and advance fake clock by 90 seconds
    timer.start();
    EXPECT_TRUE(timer.isRunning());
    fakeClock.advanceSeconds(90);
    EXPECT_EQ(timer.getRemainingSeconds(), 1410);
    EXPECT_EQ(FocusTimer::formatClock(timer.getRemainingSeconds()), "23:30");
    EXPECT_EQ(timer.getElapsedMinutes(), 2);

    // Pause timer -> advancing fake clock by 300s must NOT decrease remaining time
    timer.pause();
    EXPECT_TRUE(!timer.isRunning());
    fakeClock.advanceSeconds(300);
    EXPECT_EQ(timer.getRemainingSeconds(), 1410);

    // Resume and test PR #2 regression: reset() while running MUST stop countdown
    timer.start();
    fakeClock.advanceSeconds(10);
    EXPECT_EQ(timer.getRemainingSeconds(), 1400);

    timer.reset();
    EXPECT_TRUE(!timer.isRunning());
    EXPECT_EQ(timer.getRemainingSeconds(), 1500);

    // Advance 60 seconds after reset -> remainingSeconds stays at 1500
    fakeClock.advanceSeconds(60);
    EXPECT_EQ(timer.getRemainingSeconds(), 1500);

    // Complete full sprint
    timer.setDurationMinutes(1); // 60 seconds
    timer.start();
    fakeClock.advanceSeconds(65);
    EXPECT_TRUE(timer.isCompleted());
    EXPECT_EQ(timer.getRemainingSeconds(), 0);
    EXPECT_TRUE(!timer.isRunning());

    EXPECT_THROWS(timer.setDurationMinutes(0));
    EXPECT_THROWS(FocusTimer(nullptr, 25));
}

// ============================================================================
// 5. Readiness Calculator & Empty-State Regression Tests
// ============================================================================

void testReadinessCalculatorAndEmptyStateGuard() {
    // PR #2 regression: empty vector returns 0% instead of crashing / dividing by zero
    std::vector<Topic> emptyTopics;
    EXPECT_EQ(ReadinessCalculator::calculateOverallCompletionPercent(emptyTopics), 0);

    Course c1 = StudyEntityFactory::createCourse("CSE 3201", "OS", "2026-12-11", 12, "#0891b2", "c1");
    Course c2 = StudyEntityFactory::createCourse("CSE 3206", "SE", "2026-12-04", 10, "#4f46e5", "c2");

    std::vector<Topic> topics = {
        StudyEntityFactory::createTopic("c2", "Agile", TopicStatus::Done),
        StudyEntityFactory::createTopic("c2", "UML", TopicStatus::InProgress),
        StudyEntityFactory::createTopic("c2", "Git", TopicStatus::Pending)
    };
    std::vector<StudySession> sessions = {
        StudyEntityFactory::createSession("c2", 45, "UML practice")
    };

    EXPECT_EQ(ReadinessCalculator::calculateDaysUntilExam("2026-12-04", "2026-12-01"), 3);
    EXPECT_EQ(ReadinessCalculator::calculateOverallCompletionPercent(topics), 33);

    auto summary = ReadinessCalculator::buildCourseReadiness({c1, c2}, topics, sessions, "2026-12-01");
    EXPECT_EQ(summary.size(), 2u);

    // Nearest exam (c2, 3 days) sorted ahead of c1 (10 days)
    EXPECT_EQ(summary[0].course.id, "c2");
    EXPECT_EQ(summary[0].daysUntilExam, 3);
    EXPECT_EQ(summary[0].completionPercent, 33);
    EXPECT_EQ(summary[0].loggedMinutes, 45);

    // Course with 0 topics reports 0% cleanly
    EXPECT_EQ(summary[1].course.id, "c1");
    EXPECT_EQ(summary[1].completionPercent, 0);

    EXPECT_THROWS(ReadinessCalculator::calculateDaysUntilExam("bad-date", "2026-12-01"));
}

int main() {
    std::cout << "=== Running StudySprint C++17 Unit Test Suite ===\n";
    runTest("Factory creates valid Course, Topic & Session with defaults", testFactoryCreatesValidEntitiesWithDefaults);
    runTest("Factory rejects invalid dates, empty strings & out-of-range numbers", testFactoryRejectsInvalidInputs);
    runTest("Strategy sorts by Urgency, Status, Priority & filters cleanly", testStrategySortingAndDynamicSwitching);
    runTest("SafeStorageDecorator handles MockStorage, corrupt JSON & fallback", testSafeStorageDecoratorWithMockAndFallback);
    runTest("FocusTimer counts down, pauses & resets cleanly with FakeClock", testFocusTimerCountdownPauseAndResetWithFakeClock);
    runTest("ReadinessCalculator computes completion % & guards empty state", testReadinessCalculatorAndEmptyStateGuard);

    std::cout << "-------------------------------------------------\n";
    std::cout << "Result: " << g_testsPassed << "/" << g_testsRun << " test suites passed.\n";
    return (g_testsPassed == g_testsRun) ? 0 : 1;
}

