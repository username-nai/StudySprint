#ifndef TOPIC_SORT_STRATEGY_HPP
#define TOPIC_SORT_STRATEGY_HPP

#include "Models.hpp"
#include <string>
#include <vector>

namespace StudySprint {

/**
 * DESIGN PATTERN 2: Strategy Pattern (Behavioral)
 * -----------------------------------------------
 * Defines a common interface for interchangeable topic sorting algorithms
 * (Exam Urgency, Completion Status, or Topic Priority).
 */
class ITopicSortStrategy {
public:
    virtual ~ITopicSortStrategy() = default;
    virtual std::string getName() const = 0;
    virtual std::vector<Topic> sort(
        const std::vector<Topic>& topics,
        const std::vector<Course>& courses
    ) const = 0;
};

// Concrete Strategy 1: Nearest Course Exam Date First
class ExamUrgencySortStrategy : public ITopicSortStrategy {
public:
    std::string getName() const override;
    std::vector<Topic> sort(
        const std::vector<Topic>& topics,
        const std::vector<Course>& courses
    ) const override;
};

// Concrete Strategy 2: Active Status First (In-Progress -> Pending -> Done)
class StatusSortStrategy : public ITopicSortStrategy {
public:
    std::string getName() const override;
    std::vector<Topic> sort(
        const std::vector<Topic>& topics,
        const std::vector<Course>& courses
    ) const override;
};

// Concrete Strategy 3: Highest Priority First (High -> Medium -> Low)
class PrioritySortStrategy : public ITopicSortStrategy {
public:
    std::string getName() const override;
    std::vector<Topic> sort(
        const std::vector<Topic>& topics,
        const std::vector<Course>& courses
    ) const override;
};

// Context Class: Filters topics and delegates sorting to the active strategy
class TopicQueryContext {
public:
    explicit TopicQueryContext(const ITopicSortStrategy* strategy);

    void setStrategy(const ITopicSortStrategy* strategy);
    std::string getActiveStrategyName() const;

    std::vector<Topic> query(
        const std::vector<Topic>& topics,
        const std::vector<Course>& courses,
        const std::string& courseIdFilter = "all",
        const std::string& statusFilter = "all",
        const std::string& keyword = ""
    ) const;

private:
    const ITopicSortStrategy* strategy_;
};

} // namespace StudySprint

#endif // TOPIC_SORT_STRATEGY_HPP

