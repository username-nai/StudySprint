#ifndef READINESS_CALCULATOR_HPP
#define READINESS_CALCULATOR_HPP

#include "Models.hpp"
#include <string>
#include <vector>

namespace StudySprint {

/**
 * Module 4 Core Logic: Readiness Dashboard & Exam Countdown Calculator
 */
class ReadinessCalculator {
public:
    // Computes signed day difference (examDate - todayDate) for YYYY-MM-DD strings
    static int calculateDaysUntilExam(
        const std::string& examDateIso,
        const std::string& todayIso
    );

    // Computes overall completion percentage (0..100) across all syllabus topics
    static int calculateOverallCompletionPercent(const std::vector<Topic>& topics);

    // Builds per-course readiness summaries sorted by nearest exam first
    static std::vector<CourseReadiness> buildCourseReadiness(
        const std::vector<Course>& courses,
        const std::vector<Topic>& topics,
        const std::vector<StudySession>& sessions,
        const std::string& todayIso
    );

private:
    static long isoDateToSerialDays(const std::string& isoDate);
};

} // namespace StudySprint

#endif // READINESS_CALCULATOR_HPP

