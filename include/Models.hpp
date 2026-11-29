#ifndef MODELS_HPP
#define MODELS_HPP

#include <string>

namespace StudySprint {

// Completion state of a syllabus topic
enum class TopicStatus {
    Pending,
    InProgress,
    Done
};

// Importance level of a syllabus topic
enum class TopicPriority {
    Low,
    Medium,
    High
};

// Module 1 Entity: Semester Course
struct Course {
    std::string id;
    std::string code;        // e.g., "CSE 3206"
    std::string title;       // e.g., "Software Engineering Sessional"
    std::string examDate;    // Format: "YYYY-MM-DD"
    std::string color;       // Hex accent badge color, e.g., "#4f46e5"
    int targetHours;         // Target study hours for exam prep
};

// Module 2 Entity: Course Syllabus Topic
struct Topic {
    std::string id;
    std::string courseId;
    std::string title;
    TopicStatus status;
    TopicPriority priority;
    int estimatedMinutes;
};

// Module 3 Entity: Completed Focus Study Session
struct StudySession {
    std::string id;
    std::string courseId;
    std::string topicId;     // Optional (empty string if general study)
    int durationMinutes;
    std::string notes;
};

// Module 4 Summary DTO: Per-Course Readiness & Exam Countdown
struct CourseReadiness {
    Course course;
    int totalTopics;
    int completedTopics;
    int inProgressTopics;
    int pendingTopics;
    int completionPercent;   // 0 to 100
    int loggedMinutes;
    int daysUntilExam;
};

// Simple helper functions to convert enums to readable labels
inline std::string statusToString(TopicStatus status) {
    if (status == TopicStatus::InProgress) return "in-progress";
    if (status == TopicStatus::Done) return "done";
    return "pending";
}

inline std::string priorityToString(TopicPriority priority) {
    if (priority == TopicPriority::High) return "high";
    if (priority == TopicPriority::Low) return "low";
    return "medium";
}

} // namespace StudySprint

#endif // MODELS_HPP

