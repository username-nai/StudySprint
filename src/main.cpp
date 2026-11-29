#include "AppConfig.hpp"
#include "FocusTimer.hpp"
#include "Models.hpp"
#include "ReadinessCalculator.hpp"
#include "StorageDecorator.hpp"
#include "StudyEntityFactory.hpp"
#include "TopicSortStrategy.hpp"
#include <iostream>
#include <vector>

using namespace StudySprint;

int main() {
    std::cout << "=====================================================\n";
    std::cout << "  " << APP_NAME << " v" << APP_VERSION << " — " << APP_TAGLINE << "\n";
    std::cout << "  C++17 Core Engine & GoF Design Patterns Demo\n";
    std::cout << "=====================================================\n\n";

    // 1. Factory Pattern: Create validated semester courses, topics & sessions
    Course cse3206 = StudyEntityFactory::createCourse(
        "cse 3206", "Software Engineering Sessional", "2026-12-05", 10, "#4f46e5", "crs_3206"
    );
    Course cse3201 = StudyEntityFactory::createCourse(
        "cse 3201", "Operating Systems", "2026-12-14", 14, "#0891b2", "crs_3201"
    );
    std::vector<Course> courses = {cse3201, cse3206};

    std::vector<Topic> topics = {
        StudyEntityFactory::createTopic("crs_3201", "Deadlock Avoidance", TopicStatus::Pending, TopicPriority::High, 50),
        StudyEntityFactory::createTopic("crs_3206", "Agile Scrum & Kanban", TopicStatus::Done, TopicPriority::Medium, 30),
        StudyEntityFactory::createTopic("crs_3206", "Factory & Strategy UML", TopicStatus::InProgress, TopicPriority::High, 45)
    };

    std::vector<StudySession> sessions = {
        StudyEntityFactory::createSession("crs_3206", 50, "Reviewed GoF patterns", topics[2].id)
    };

    // 2. Strategy Pattern: Sort syllabus topics by Exam Urgency
    ExamUrgencySortStrategy urgencyStrategy;
    TopicQueryContext queryCtx(&urgencyStrategy);
    std::vector<Topic> urgentTopics = queryCtx.query(topics, courses);

    std::cout << "[Strategy: " << queryCtx.getActiveStrategyName() << "]\n";
    for (const Topic& t : urgentTopics) {
        std::cout << "  - " << t.title << " [" << statusToString(t.status)
                  << ", " << priorityToString(t.priority) << "]\n";
    }

    // 3. Decorator Pattern: Safe JSON persistence
    InMemoryStorage primaryStore;
    SafeStorageDecorator safeStorage(&primaryStore);
    safeStorage.saveSafe(STORAGE_KEY, "{\"courses\":2,\"topics\":3}");
    std::cout << "\n[SafeStorageDecorator] Persisted payload: "
              << safeStorage.loadSafe(STORAGE_KEY, "{}") << "\n";

    // 4. Readiness Summary
    int overall = ReadinessCalculator::calculateOverallCompletionPercent(topics);
    std::cout << "\n[Readiness Dashboard] Overall Syllabus Completion: " << overall << "%\n";
    for (const CourseReadiness& r : ReadinessCalculator::buildCourseReadiness(courses, topics, sessions, "2026-11-30")) {
        std::cout << "  * " << r.course.code << " (" << r.daysUntilExam << "d left) -> "
                  << r.completionPercent << "% complete, " << r.loggedMinutes << " min logged\n";
    }

    // 5. Focus Timer
    SystemClock sysClock;
    FocusTimer timer(&sysClock, 25);
    std::cout << "\n[FocusTimer] Ready at " << FocusTimer::formatClock(timer.getRemainingSeconds()) << "\n";
    return 0;
}

