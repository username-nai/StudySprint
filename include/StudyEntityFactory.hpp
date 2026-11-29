#ifndef STUDY_ENTITY_FACTORY_HPP
#define STUDY_ENTITY_FACTORY_HPP

#include "Models.hpp"
#include <string>

namespace StudySprint {

/**
 * DESIGN PATTERN 1: Factory Pattern (Creational)
 * ----------------------------------------------
 * Centralizes object creation, string trimming, default field assignment,
 * and input validation for Course, Topic, and StudySession objects.
 */
class StudyEntityFactory {
public:
    static Course createCourse(
        const std::string& code,
        const std::string& title,
        const std::string& examDate,
        int targetHours = 10,
        const std::string& color = "#4f46e5",
        const std::string& customId = ""
    );

    static Topic createTopic(
        const std::string& courseId,
        const std::string& title,
        TopicStatus status = TopicStatus::Pending,
        TopicPriority priority = TopicPriority::Medium,
        int estimatedMinutes = 30,
        const std::string& customId = ""
    );

    static StudySession createSession(
        const std::string& courseId,
        int durationMinutes,
        const std::string& notes = "",
        const std::string& topicId = "",
        const std::string& customId = ""
    );

    // Helper exposed for testing date validation
    static bool isValidIsoDate(const std::string& dateStr);

private:
    static int nextIdCounter_;
    static std::string trim(const std::string& str);
    static std::string toUpper(const std::string& str);
    static std::string generateId(const std::string& prefix);
};

} // namespace StudySprint

#endif // STUDY_ENTITY_FACTORY_HPP

