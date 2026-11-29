#include "TopicSortStrategy.hpp"
#include <algorithm>
#include <cctype>
#include <map>
#include <stdexcept>

namespace StudySprint {

namespace {

int priorityRank(TopicPriority priority) {
    if (priority == TopicPriority::High) return 0;
    if (priority == TopicPriority::Medium) return 1;
    return 2;
}

int statusRank(TopicStatus status) {
    if (status == TopicStatus::InProgress) return 0;
    if (status == TopicStatus::Pending) return 1;
    return 2;
}

std::string toLowerCopy(const std::string& text) {
    std::string out = text;
    for (char& ch : out) {
        ch = static_cast<char>(std::tolower(static_cast<unsigned char>(ch)));
    }
    return out;
}

} // namespace

std::string ExamUrgencySortStrategy::getName() const {
    return "Exam Urgency";
}

std::vector<Topic> ExamUrgencySortStrategy::sort(
    const std::vector<Topic>& topics,
    const std::vector<Course>& courses
) const {
    std::map<std::string, std::string> courseExamDates;
    for (const Course& c : courses) {
        courseExamDates[c.id] = c.examDate;
    }

    std::vector<Topic> result = topics;
    std::sort(result.begin(), result.end(), [&](const Topic& a, const Topic& b) {
        std::string dateA = courseExamDates.count(a.courseId) ? courseExamDates[a.courseId] : "9999-12-31";
        std::string dateB = courseExamDates.count(b.courseId) ? courseExamDates[b.courseId] : "9999-12-31";

        if (dateA != dateB) {
            return dateA < dateB; // Earlier exam date comes first
        }

        // Unfinished topics come before completed ones
        bool doneA = (a.status == TopicStatus::Done);
        bool doneB = (b.status == TopicStatus::Done);
        if (doneA != doneB) {
            return !doneA;
        }

        int prioDiff = priorityRank(a.priority) - priorityRank(b.priority);
        if (prioDiff != 0) {
            return prioDiff < 0;
        }
        return a.title < b.title;
    });

    return result;
}

std::string StatusSortStrategy::getName() const {
    return "Completion Status";
}

std::vector<Topic> StatusSortStrategy::sort(
    const std::vector<Topic>& topics,
    const std::vector<Course>& /*courses*/
) const {
    std::vector<Topic> result = topics;
    std::sort(result.begin(), result.end(), [](const Topic& a, const Topic& b) {
        int stA = statusRank(a.status);
        int stB = statusRank(b.status);
        if (stA != stB) {
            return stA < stB; // InProgress -> Pending -> Done
        }

        int prioA = priorityRank(a.priority);
        int prioB = priorityRank(b.priority);
        if (prioA != prioB) {
            return prioA < prioB;
        }
        return a.title < b.title;
    });
    return result;
}

std::string PrioritySortStrategy::getName() const {
    return "Topic Priority";
}

std::vector<Topic> PrioritySortStrategy::sort(
    const std::vector<Topic>& topics,
    const std::vector<Course>& /*courses*/
) const {
    std::vector<Topic> result = topics;
    std::sort(result.begin(), result.end(), [](const Topic& a, const Topic& b) {
        int prioA = priorityRank(a.priority);
        int prioB = priorityRank(b.priority);
        if (prioA != prioB) {
            return prioA < prioB; // High -> Medium -> Low
        }

        bool doneA = (a.status == TopicStatus::Done);
        bool doneB = (b.status == TopicStatus::Done);
        if (doneA != doneB) {
            return !doneA;
        }
        return a.estimatedMinutes > b.estimatedMinutes;
    });
    return result;
}

TopicQueryContext::TopicQueryContext(const ITopicSortStrategy* strategy)
    : strategy_(strategy) {
    if (strategy_ == nullptr) {
        throw std::invalid_argument("Sort strategy pointer cannot be null.");
    }
}

void TopicQueryContext::setStrategy(const ITopicSortStrategy* strategy) {
    if (strategy == nullptr) {
        throw std::invalid_argument("Sort strategy pointer cannot be null.");
    }
    strategy_ = strategy;
}

std::string TopicQueryContext::getActiveStrategyName() const {
    return strategy_->getName();
}

std::vector<Topic> TopicQueryContext::query(
    const std::vector<Topic>& topics,
    const std::vector<Course>& courses,
    const std::string& courseIdFilter,
    const std::string& statusFilter,
    const std::string& keyword
) const {
    std::string lowerKeyword = toLowerCopy(keyword);
    std::vector<Topic> filtered;

    for (const Topic& t : topics) {
        if (!courseIdFilter.empty() && courseIdFilter != "all" && t.courseId != courseIdFilter) {
            continue;
        }
        if (!statusFilter.empty() && statusFilter != "all" && statusToString(t.status) != statusFilter) {
            continue;
        }
        if (!lowerKeyword.empty()) {
            if (toLowerCopy(t.title).find(lowerKeyword) == std::string::npos) {
                continue;
            }
        }
        filtered.push_back(t);
    }

    return strategy_->sort(filtered, courses);
}

} // namespace StudySprint

