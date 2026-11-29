#ifndef APP_CONFIG_HPP
#define APP_CONFIG_HPP

#include <string>

namespace StudySprint {

// Shared application metadata constants (resolved from both feature branches)
const std::string APP_NAME = "StudySprint";
const std::string APP_TAGLINE = "Semester Study Sprints, Exam Readiness & Offline Backup";
const std::string APP_VERSION = "1.2.0";
const int DEFAULT_SPRINT_MINUTES = 25;
const std::string BACKUP_FILE_PREFIX = "studysprint-backup";
const std::string STORAGE_KEY = "studysprint_state_v1";

} // namespace StudySprint

#endif // APP_CONFIG_HPP
