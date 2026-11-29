#include "ReadinessCalculator.hpp"
#include "StudyEntityFactory.hpp"
#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace StudySprint {

long ReadinessCalculator::isoDateToSerialDays(const std::string& isoDate) {
    if (!StudyEntityFactory::isValidIsoDate(isoDate)) {
        throw std::invalid_argument("Invalid YYYY-MM-DD date string: " + isoDate);
    }

    int y = std::stoi(isoDate.substr(0, 4));
    unsigned m = static_cast<unsigned>(std::stoi(isoDate.substr(5, 2)));
    unsigned d = static_cast<unsigned>(std::stoi(isoDate.substr(8, 2)));

    // Civil-from-days formula (Howard Hinnant's algorithm) for exact calendar day diff
    y -= (m <= 2) ? 1 : 0;
    const int era = (y >= 0 ? y : y - 399) / 400;
    const unsigned yoe = static_cast<unsigned>(y - era * 400);
    const unsigned doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
    const unsigned doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    return static_cast<long>(era) * 146097L + static_cast<long>(doe);
}

int ReadinessCalculator::calculateDaysUntilExam(
    const std::string& examDateIso,
    const std::string& todayIso
) {
    long examDays = isoDateToSerialDays(examDateIso);
    long todayDays = isoDateToSerialDays(todayIso);
    return static_cast<int>(examDays - todayDays);
}

int ReadinessCalculator::calculateOverallCompletionPercent(
    const std::vector<Topic>& topics
) {
    // Initial implementation (PR #2 review flagged missing empty-vector guard)
    int doneCount = 0;
    for (const Topic& t : topics) {
        if (t.status == TopicStatus::Done) {
            ++doneCount;
        }
    }
    double ratio = static_cast<double>(doneCount) * 100.0 / static_cast<double>(topics.size());
    return static_cast<int>(std::round(ratio));
}

std::vector<CourseReadiness> ReadinessCalculator::buildCourseReadiness(
    const std::vector<Course>& courses,
    const std::vector<Topic>& topics,
    const std::vector<StudySession>& sessions,
    const std::string& todayIso
) {
    std::vector<CourseReadiness> summaries;

    for (const Course& course : courses) {
        CourseReadiness item;
        item.course = course;
        item.totalTopics = 0;
        item.completedTopics = 0;
        item.inProgressTopics = 0;
        item.pendingTopics = 0;
        item.loggedMinutes = 0;

        for (const Topic& t : topics) {
            if (t.courseId != course.id) continue;
            ++item.totalTopics;
            if (t.status == TopicStatus::Done) ++item.completedTopics;
            else if (t.status == TopicStatus::InProgress) ++item.inProgressTopics;
            else ++item.pendingTopics;
        }

        for (const StudySession& s : sessions) {
            if (s.courseId == course.id) {
                item.loggedMinutes += s.durationMinutes;
            }
        }

        if (item.totalTopics == 0) {
            item.completionPercent = 0;
        } else {
            double pct = static_cast<double>(item.completedTopics) * 100.0 /
                         static_cast<double>(item.totalTopics);
            item.completionPercent = static_cast<int>(std::round(pct));
        }

        item.daysUntilExam = calculateDaysUntilExam(course.examDate, todayIso);
        summaries.push_back(item);
    }

    std::sort(summaries.begin(), summaries.end(),
              [](const CourseReadiness& a, const CourseReadiness& b) {
                  return a.daysUntilExam < b.daysUntilExam;
              });

    return summaries;
}

} // namespace StudySprint
