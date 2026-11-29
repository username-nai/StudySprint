#ifndef FOCUS_TIMER_HPP
#define FOCUS_TIMER_HPP

#include <string>

namespace StudySprint {

/**
 * Abstract Clock Interface
 * Allows unit tests to inject a FakeClock (mocking browser/system timers)
 * so countdown sprints can be tested deterministically without real waiting.
 */
class IClock {
public:
    virtual ~IClock() = default;
    virtual long nowSeconds() const = 0;
};

// Production clock backed by standard <ctime>
class SystemClock : public IClock {
public:
    long nowSeconds() const override;
};

// Module 3 Core Logic: Study Sprint Countdown Timer
class FocusTimer {
public:
    explicit FocusTimer(const IClock* clock, int initialMinutes = 25);

    void setDurationMinutes(int minutes);
    void start();
    void pause();
    void reset();

    int getTotalSeconds() const;
    int getRemainingSeconds();
    int getElapsedMinutes();
    bool isRunning();
    bool isCompleted();

    static std::string formatClock(int totalSeconds);

private:
    const IClock* clock_;
    int totalSeconds_;
    int remainingSeconds_;
    long lastStartTimestamp_;
    bool running_;

    void syncWithClock();
};

} // namespace StudySprint

#endif // FOCUS_TIMER_HPP

