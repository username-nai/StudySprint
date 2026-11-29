#include "FocusTimer.hpp"
#include <algorithm>
#include <ctime>
#include <iomanip>
#include <sstream>
#include <stdexcept>

namespace StudySprint {

long SystemClock::nowSeconds() const {
    return static_cast<long>(std::time(nullptr));
}

FocusTimer::FocusTimer(const IClock* clock, int initialMinutes)
    : clock_(clock),
      totalSeconds_(0),
      remainingSeconds_(0),
      lastStartTimestamp_(0),
      running_(false) {
    if (clock_ == nullptr) {
        throw std::invalid_argument("Clock pointer cannot be null.");
    }
    setDurationMinutes(initialMinutes);
}

void FocusTimer::setDurationMinutes(int minutes) {
    if (minutes <= 0 || minutes > 180) {
        throw std::invalid_argument("Sprint duration must be between 1 and 180 minutes.");
    }
    running_ = false;
    totalSeconds_ = minutes * 60;
    remainingSeconds_ = totalSeconds_;
}

void FocusTimer::syncWithClock() {
    if (!running_) {
        return;
    }
    long current = clock_->nowSeconds();
    long delta = std::max(0L, current - lastStartTimestamp_);
    lastStartTimestamp_ = current;

    if (delta >= remainingSeconds_) {
        remainingSeconds_ = 0;
        running_ = false;
    } else {
        remainingSeconds_ -= static_cast<int>(delta);
    }
}

void FocusTimer::start() {
    syncWithClock();
    if (running_ || remainingSeconds_ <= 0) {
        return;
    }
    running_ = true;
    lastStartTimestamp_ = clock_->nowSeconds();
}

void FocusTimer::pause() {
    if (!running_) {
        return;
    }
    syncWithClock();
    running_ = false;
}

void FocusTimer::reset() {
    // Initial implementation (PR #2 review flagged missing running_ = false)
    remainingSeconds_ = totalSeconds_;
}

int FocusTimer::getTotalSeconds() const {
    return totalSeconds_;
}

int FocusTimer::getRemainingSeconds() {
    syncWithClock();
    return remainingSeconds_;
}

int FocusTimer::getElapsedMinutes() {
    syncWithClock();
    int elapsedSec = std::max(0, totalSeconds_ - remainingSeconds_);
    int rounded = (elapsedSec + 30) / 60;
    return std::max(1, rounded);
}

bool FocusTimer::isRunning() {
    syncWithClock();
    return running_;
}

bool FocusTimer::isCompleted() {
    syncWithClock();
    return remainingSeconds_ == 0;
}

std::string FocusTimer::formatClock(int totalSeconds) {
    int safe = std::max(0, totalSeconds);
    int mins = safe / 60;
    int secs = safe % 60;
    std::ostringstream oss;
    oss << std::setw(2) << std::setfill('0') << mins << ":"
        << std::setw(2) << std::setfill('0') << secs;
    return oss.str();
}

} // namespace StudySprint
