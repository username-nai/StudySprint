#include "StudyEntityFactory.hpp"
#include <cctype>
#include <stdexcept>

namespace StudySprint {

int StudyEntityFactory::nextIdCounter_ = 1;

std::string StudyEntityFactory::trim(const std::string& str) {
    std::size_t start = 0;
    while (start < str.size() && std::isspace(static_cast<unsigned char>(str[start]))) {
        ++start;
    }
    std::size_t end = str.size();
    while (end > start && std::isspace(static_cast<unsigned char>(str[end - 1]))) {
        --end;
    }
    return str.substr(start, end - start);
}

std::string StudyEntityFactory::toUpper(const std::string& str) {
    std::string result = str;
    for (char& ch : result) {
        ch = static_cast<char>(std::toupper(static_cast<unsigned char>(ch)));
    }
    return result;
}

std::string StudyEntityFactory::generateId(const std::string& prefix) {
    return prefix + "_" + std::to_string(nextIdCounter_++);
}

bool StudyEntityFactory::isValidIsoDate(const std::string& dateStr) {
    // Expected format: YYYY-MM-DD (length 10)
    if (dateStr.size() != 10 || dateStr[4] != '-' || dateStr[7] != '-') {
        return false;
    }
    for (std::size_t i = 0; i < dateStr.size(); ++i) {
        if (i == 4 || i == 7) continue;
        if (!std::isdigit(static_cast<unsigned char>(dateStr[i]))) {
            return false;
        }
    }

    int year = std::stoi(dateStr.substr(0, 4));
    int month = std::stoi(dateStr.substr(5, 2));
    int day = std::stoi(dateStr.substr(8, 2));

    if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1) {
        return false;
    }

    int daysInMonth[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    bool isLeap = (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0);
    if (isLeap) {
        daysInMonth[1] = 29;
    }

    return day <= daysInMonth[month - 1];
}

Course StudyEntityFactory::createCourse(
    const std::string& code,
    const std::string& title,
    const std::string& examDate,
    int targetHours,
    const std::string& color,
    const std::string& customId
) {
    std::string cleanCode = toUpper(trim(code));
    std::string cleanTitle = trim(title);
    std::string cleanDate = trim(examDate);
    std::string cleanColor = trim(color).empty() ? "#4f46e5" : trim(color);

    if (cleanCode.size() < 2) {
        throw std::invalid_argument("Course code must have at least 2 characters.");
    }
    if (cleanTitle.size() < 2) {
        throw std::invalid_argument("Course title must have at least 2 characters.");
    }
    if (!isValidIsoDate(cleanDate)) {
        throw std::invalid_argument("Exam date must be a valid YYYY-MM-DD date.");
    }
    if (targetHours <= 0 || targetHours > 200) {
        throw std::invalid_argument("Target study hours must be between 1 and 200.");
    }

    Course course;
    course.id = trim(customId).empty() ? generateId("crs") : trim(customId);
    course.code = cleanCode;
    course.title = cleanTitle;
    course.examDate = cleanDate;
    course.color = cleanColor;
    course.targetHours = targetHours;
    return course;
}

Topic StudyEntityFactory::createTopic(
    const std::string& courseId,
    const std::string& title,
    TopicStatus status,
    TopicPriority priority,
    int estimatedMinutes,
    const std::string& customId
) {
    std::string cleanCourseId = trim(courseId);
    std::string cleanTitle = trim(title);

    if (cleanCourseId.empty()) {
        throw std::invalid_argument("Topic must belong to a valid courseId.");
    }
    if (cleanTitle.size() < 2) {
        throw std::invalid_argument("Topic title must have at least 2 characters.");
    }
    if (estimatedMinutes <= 0 || estimatedMinutes > 600) {
        throw std::invalid_argument("Estimated minutes must be between 1 and 600.");
    }

    Topic topic;
    topic.id = trim(customId).empty() ? generateId("tpc") : trim(customId);
    topic.courseId = cleanCourseId;
    topic.title = cleanTitle;
    topic.status = status;
    topic.priority = priority;
    topic.estimatedMinutes = estimatedMinutes;
    return topic;
}

StudySession StudyEntityFactory::createSession(
    const std::string& courseId,
    int durationMinutes,
    const std::string& notes,
    const std::string& topicId,
    const std::string& customId
) {
    std::string cleanCourseId = trim(courseId);

    if (cleanCourseId.empty()) {
        throw std::invalid_argument("Session must reference a valid courseId.");
    }
    if (durationMinutes <= 0 || durationMinutes > 720) {
        throw std::invalid_argument("Session duration must be between 1 and 720 minutes.");
    }

    StudySession session;
    session.id = trim(customId).empty() ? generateId("ses") : trim(customId);
    session.courseId = cleanCourseId;
    session.topicId = trim(topicId);
    session.durationMinutes = durationMinutes;
    session.notes = trim(notes);
    return session;
}

} // namespace StudySprint

