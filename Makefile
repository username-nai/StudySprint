# StudySprint Makefile — C++17 Build, Unit Tests, Code Coverage & Static Checks
# Automatically uses Homebrew g++-15 / gcov-15 on macOS if installed, else standard g++ / gcov.

ifneq ($(wildcard /opt/homebrew/bin/g++-15),)
  CXX      ?= /opt/homebrew/bin/g++-15
  GCOV     ?= /opt/homebrew/bin/gcov-15
else
  CXX      ?= g++
  GCOV     ?= gcov
endif

CXXFLAGS   := -std=c++17 -Iinclude -Wall -Wextra -Wpedantic
STRICT_FLG := -Werror
COV_FLAGS  := -O0 -g --coverage

CORE_SRCS  := src/StudyEntityFactory.cpp \
              src/TopicSortStrategy.cpp \
              src/StorageDecorator.cpp \
              src/FocusTimer.cpp \
              src/ReadinessCalculator.cpp

BUILD_DIR  := build

.PHONY: all build run test coverage lint clean

all: build

build:
	@mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) src/main.cpp -o $(BUILD_DIR)/studysprint_demo

run: build
	./$(BUILD_DIR)/studysprint_demo

test:
	@mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) tests/test_studysprint.cpp -o $(BUILD_DIR)/run_tests
	./$(BUILD_DIR)/run_tests

lint:
	@mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(STRICT_FLG) -fsyntax-only $(CORE_SRCS) src/main.cpp tests/test_studysprint.cpp
	@echo "Static check passed: 0 warnings, 0 errors (-Wall -Wextra -Wpedantic -Werror)."

coverage: clean
	@mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c src/StudyEntityFactory.cpp -o $(BUILD_DIR)/StudyEntityFactory.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c src/TopicSortStrategy.cpp  -o $(BUILD_DIR)/TopicSortStrategy.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c src/StorageDecorator.cpp   -o $(BUILD_DIR)/StorageDecorator.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c src/FocusTimer.cpp         -o $(BUILD_DIR)/FocusTimer.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c src/ReadinessCalculator.cpp -o $(BUILD_DIR)/ReadinessCalculator.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) -c tests/test_studysprint.cpp -o $(BUILD_DIR)/test_studysprint.o
	$(CXX) $(CXXFLAGS) $(COV_FLAGS) $(BUILD_DIR)/*.o -o $(BUILD_DIR)/run_tests_cov
	./$(BUILD_DIR)/run_tests_cov
	@echo ""
	@echo "=== C++ gcov Line Coverage Report ==="
	$(GCOV) -o $(BUILD_DIR) $(CORE_SRCS)

clean:
	rm -rf $(BUILD_DIR) *.gcov *.gcda *.gcno
