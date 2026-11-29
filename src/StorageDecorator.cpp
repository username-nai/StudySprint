#include "StorageDecorator.hpp"
#include <cctype>
#include <exception>

namespace StudySprint {

void InMemoryStorage::setItem(const std::string& key, const std::string& value) {
    memory_[key] = value;
}

bool InMemoryStorage::getItem(const std::string& key, std::string& outValue) const {
    auto it = memory_.find(key);
    if (it == memory_.end()) {
        return false;
    }
    outValue = it->second;
    return true;
}

void InMemoryStorage::removeItem(const std::string& key) {
    memory_.erase(key);
}

SafeStorageDecorator::SafeStorageDecorator(IStorage* primaryStorage)
    : primary_(primaryStorage), usingFallback_(false) {}

void SafeStorageDecorator::addObserver(IStorageObserver* observer) {
    if (observer != nullptr) {
        observers_.push_back(observer);
    }
}

bool SafeStorageDecorator::looksLikeValidJson(const std::string& text) {
    std::size_t first = 0;
    while (first < text.size() && std::isspace(static_cast<unsigned char>(text[first]))) {
        ++first;
    }
    if (first >= text.size()) {
        return false;
    }
    std::size_t last = text.size();
    while (last > first && std::isspace(static_cast<unsigned char>(text[last - 1]))) {
        --last;
    }

    char openCh = text[first];
    char closeCh = text[last - 1];
    return (openCh == '{' && closeCh == '}') || (openCh == '[' && closeCh == ']');
}

void SafeStorageDecorator::notifyObservers(const std::string& key, const std::string& value) {
    for (IStorageObserver* obs : observers_) {
        obs->onStorageUpdated(key, value);
    }
}

bool SafeStorageDecorator::saveSafe(const std::string& key, const std::string& jsonPayload) {
    // Always mirror into fallback memory so data is never lost
    fallback_.setItem(key, jsonPayload);

    if (primary_ == nullptr) {
        usingFallback_ = true;
        notifyObservers(key, jsonPayload);
        return false;
    }

    try {
        primary_->setItem(key, jsonPayload);
        usingFallback_ = false;
        notifyObservers(key, jsonPayload);
        return true;
    } catch (const std::exception&) {
        usingFallback_ = true;
        notifyObservers(key, jsonPayload);
        return false;
    }
}

std::string SafeStorageDecorator::loadSafe(
    const std::string& key,
    const std::string& defaultJson
) const {
    std::string raw;
    bool found = false;

    if (primary_ != nullptr) {
        try {
            found = primary_->getItem(key, raw);
        } catch (const std::exception&) {
            usingFallback_ = true;
            found = fallback_.getItem(key, raw);
        }
    } else {
        usingFallback_ = true;
        found = fallback_.getItem(key, raw);
    }

    if (!found || !looksLikeValidJson(raw)) {
        return defaultJson;
    }
    return raw;
}

void SafeStorageDecorator::setItem(const std::string& key, const std::string& value) {
    saveSafe(key, value);
}

bool SafeStorageDecorator::getItem(const std::string& key, std::string& outValue) const {
    std::string sentinel = "__MISSING__";
    std::string loaded = loadSafe(key, sentinel);
    if (loaded == sentinel) {
        return false;
    }
    outValue = loaded;
    return true;
}

void SafeStorageDecorator::removeItem(const std::string& key) {
    fallback_.removeItem(key);
    if (primary_ != nullptr) {
        try {
            primary_->removeItem(key);
        } catch (const std::exception&) {
            usingFallback_ = true;
        }
    }
}

bool SafeStorageDecorator::isUsingFallback() const {
    return usingFallback_;
}

} // namespace StudySprint

