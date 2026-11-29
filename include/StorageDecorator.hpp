#ifndef STORAGE_DECORATOR_HPP
#define STORAGE_DECORATOR_HPP

#include <map>
#include <string>
#include <vector>

namespace StudySprint {

// Optional Observer interface notified whenever state is saved
class IStorageObserver {
public:
    virtual ~IStorageObserver() = default;
    virtual void onStorageUpdated(const std::string& key, const std::string& value) = 0;
};

// Base component interface representing key-value persistence (like browser localStorage)
class IStorage {
public:
    virtual ~IStorage() = default;
    virtual void setItem(const std::string& key, const std::string& value) = 0;
    virtual bool getItem(const std::string& key, std::string& outValue) const = 0;
    virtual void removeItem(const std::string& key) = 0;
};

// Concrete Storage: Fast in-memory key-value map (used as fallback or standalone)
class InMemoryStorage : public IStorage {
public:
    void setItem(const std::string& key, const std::string& value) override;
    bool getItem(const std::string& key, std::string& outValue) const override;
    void removeItem(const std::string& key) override;

private:
    std::map<std::string, std::string> memory_;
};

/**
 * DESIGN PATTERN 3: Decorator Pattern (Structural) + Observer Notification
 * ------------------------------------------------------------------------
 * Wraps any IStorage target safely so read/write exceptions (such as storage
 * quota exceeded or locked storage) or corrupted payloads never crash the app,
 * automatically falling back to an internal InMemoryStorage backup.
 */
class SafeStorageDecorator : public IStorage {
public:
    explicit SafeStorageDecorator(IStorage* primaryStorage);

    void addObserver(IStorageObserver* observer);

    // Safe read/write helpers with default fallback value and JSON prefix check
    bool saveSafe(const std::string& key, const std::string& jsonPayload);
    std::string loadSafe(const std::string& key, const std::string& defaultJson) const;

    void setItem(const std::string& key, const std::string& value) override;
    bool getItem(const std::string& key, std::string& outValue) const override;
    void removeItem(const std::string& key) override;

    bool isUsingFallback() const;

private:
    IStorage* primary_;
    mutable InMemoryStorage fallback_;
    mutable bool usingFallback_;
    std::vector<IStorageObserver*> observers_;

    static bool looksLikeValidJson(const std::string& text);
    void notifyObservers(const std::string& key, const std::string& value);
};

} // namespace StudySprint

#endif // STORAGE_DECORATOR_HPP

