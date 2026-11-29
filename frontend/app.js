/**
 * StudySprint — Standalone Interactive Web Frontend (Plain HTML/CSS/JS)
 * Mirrors the C++17 OOP Architecture (Factory, Strategy, SafeStorageDecorator)
 * and persists all semester data in browser localStorage.
 */

const STORAGE_KEY = 'studysprint_state_v1';
const BACKUP_FILE_PREFIX = 'studysprint-backup';
const SPRINT_PRESETS = [15, 25, 45, 60];
const COURSE_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#e11d48', '#7c3aed'];

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function offsetIsoDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ============================================================================
// 1. Factory Pattern (Frontend Mirror of StudyEntityFactory.hpp)
// ============================================================================
let idCounter = 1;
function makeId(prefix) {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`;
}

const StudyEntityFactory = {
  createCourse({ id, code, title, examDate, targetHours = 10, color = COURSE_COLORS[0] }) {
    const cleanCode = String(code || '').trim().toUpperCase();
    const cleanTitle = String(title || '').trim();
    const cleanDate = String(examDate || '').trim();
    const hours = Number(targetHours);

    if (cleanCode.length < 2) throw new Error('Course code must have at least 2 characters.');
    if (cleanTitle.length < 2) throw new Error('Course title must have at least 2 characters.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) throw new Error('Exam date must be YYYY-MM-DD.');
    if (!Number.isFinite(hours) || hours <= 0 || hours > 200) {
      throw new Error('Target study hours must be between 1 and 200.');
    }

    return {
      id: id || makeId('crs'),
      code: cleanCode,
      title: cleanTitle,
      examDate: cleanDate,
      targetHours: Math.round(hours * 10) / 10,
      color: color || COURSE_COLORS[0],
    };
  },

  createTopic({ id, courseId, title, status = 'pending', priority = 'medium', estimatedMinutes = 30 }) {
    const cleanCourse = String(courseId || '').trim();
    const cleanTitle = String(title || '').trim();
    const mins = Number(estimatedMinutes);

    if (!cleanCourse) throw new Error('Please select a valid course.');
    if (cleanTitle.length < 2) throw new Error('Topic title must have at least 2 characters.');
    if (!Number.isFinite(mins) || mins <= 0 || mins > 600) {
      throw new Error('Estimated minutes must be between 1 and 600.');
    }

    return {
      id: id || makeId('tpc'),
      courseId: cleanCourse,
      title: cleanTitle,
      status,
      priority,
      estimatedMinutes: Math.round(mins),
    };
  },

  createSession({ id, courseId, topicId = '', durationMinutes, notes = '', completedAt }) {
    const cleanCourse = String(courseId || '').trim();
    const mins = Number(durationMinutes);

    if (!cleanCourse) throw new Error('Please select a valid course.');
    if (!Number.isFinite(mins) || mins <= 0 || mins > 720) {
      throw new Error('Session duration must be between 1 and 720 minutes.');
    }

    return {
      id: id || makeId('ses'),
      courseId: cleanCourse,
      topicId: String(topicId || '').trim(),
      durationMinutes: Math.round(mins),
      notes: String(notes || '').trim(),
      completedAt: completedAt || new Date().toISOString(),
    };
  },
};

// ============================================================================
// 2. Strategy Pattern (Frontend Mirror of TopicSortStrategy.hpp)
// ============================================================================
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const STATUS_RANK = { 'in-progress': 0, pending: 1, done: 2 };

const TopicSortStrategies = {
  urgency: {
    label: 'Exam Urgency (Nearest Exam First)',
    sort(topics, coursesMap) {
      return [...topics].sort((a, b) => {
        const dA = coursesMap.get(a.courseId)?.examDate || '9999-12-31';
        const dB = coursesMap.get(b.courseId)?.examDate || '9999-12-31';
        if (dA !== dB) return dA.localeCompare(dB);
        const doneDiff = (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      });
    },
  },
  status: {
    label: 'Status (In-Progress -> Pending -> Done)',
    sort(topics) {
      return [...topics].sort((a, b) => {
        const sDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        if (sDiff !== 0) return sDiff;
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      });
    },
  },
  priority: {
    label: 'Priority (High -> Medium -> Low)',
    sort(topics) {
      return [...topics].sort((a, b) => {
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
        const doneDiff = (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0);
        if (doneDiff !== 0) return doneDiff;
        return b.estimatedMinutes - a.estimatedMinutes;
      });
    },
  },
};

// ============================================================================
// 3. SafeStorageDecorator (Wraps window.localStorage with In-Memory Fallback)
// ============================================================================
const SafeStorage = {
  memoryFallback: {},
  usingFallback: false,

  load(key, defaultState) {
    let raw = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      this.usingFallback = true;
      raw = this.memoryFallback[key] || null;
    }
    if (!raw) return structuredClone(defaultState);

    try {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        Array.isArray(parsed.courses) &&
        Array.isArray(parsed.topics) &&
        Array.isArray(parsed.sessions) &&
        parsed.settings
      ) {
        return parsed;
      }
      return structuredClone(defaultState);
    } catch {
      return structuredClone(defaultState);
    }
  },

  save(key, state) {
    const serialized = JSON.stringify(state);
    this.memoryFallback[key] = serialized;
    try {
      window.localStorage.setItem(key, serialized);
      this.usingFallback = false;
    } catch {
      this.usingFallback = true;
    }
  },
};

// ============================================================================
// Sample CSE Semester Seed Data
// ============================================================================
function createSampleState() {
  const courses = [
    StudyEntityFactory.createCourse({
      id: 'crs_3206',
      code: 'CSE 3206',
      title: 'Software Engineering Sessional',
      examDate: offsetIsoDate(5),
      targetHours: 10,
      color: COURSE_COLORS[0],
    }),
    StudyEntityFactory.createCourse({
      id: 'crs_3201',
      code: 'CSE 3201',
      title: 'Operating Systems',
      examDate: offsetIsoDate(11),
      targetHours: 14,
      color: COURSE_COLORS[1],
    }),
    StudyEntityFactory.createCourse({
      id: 'crs_3203',
      code: 'CSE 3203',
      title: 'Computer Networks',
      examDate: offsetIsoDate(17),
      targetHours: 12,
      color: COURSE_COLORS[2],
    }),
    StudyEntityFactory.createCourse({
      id: 'crs_3209',
      code: 'CSE 3209',
      title: 'Artificial Intelligence',
      examDate: offsetIsoDate(23),
      targetHours: 12,
      color: COURSE_COLORS[5],
    }),
  ];

  const topics = [
    StudyEntityFactory.createTopic({
      id: 't_agile',
      courseId: 'crs_3206',
      title: 'Agile Scrum vs Kanban Lifecycle',
      status: 'done',
      priority: 'medium',
      estimatedMinutes: 35,
    }),
    StudyEntityFactory.createTopic({
      id: 't_patterns',
      courseId: 'crs_3206',
      title: 'C++ GoF Factory, Strategy & Decorator Patterns',
      status: 'done',
      priority: 'high',
      estimatedMinutes: 50,
    }),
    StudyEntityFactory.createTopic({
      id: 't_testing',
      courseId: 'crs_3206',
      title: 'TDD Unit Testing with MockStorage & FakeClock',
      status: 'in-progress',
      priority: 'high',
      estimatedMinutes: 45,
    }),
    StudyEntityFactory.createTopic({
      id: 't_git',
      courseId: 'crs_3206',
      title: 'Git Feature Branches, PR Review & Conflict Resolution',
      status: 'pending',
      priority: 'high',
      estimatedMinutes: 40,
    }),
    StudyEntityFactory.createTopic({
      id: 't_sched',
      courseId: 'crs_3201',
      title: 'Preemptive CPU Scheduling & Round Robin',
      status: 'done',
      priority: 'medium',
      estimatedMinutes: 45,
    }),
    StudyEntityFactory.createTopic({
      id: 't_deadlock',
      courseId: 'crs_3201',
      title: "Deadlock Avoidance & Banker's Algorithm",
      status: 'in-progress',
      priority: 'high',
      estimatedMinutes: 60,
    }),
    StudyEntityFactory.createTopic({
      id: 't_tcp',
      courseId: 'crs_3203',
      title: 'TCP Congestion Control & Sliding Window',
      status: 'in-progress',
      priority: 'high',
      estimatedMinutes: 50,
    }),
    StudyEntityFactory.createTopic({
      id: 't_astar',
      courseId: 'crs_3209',
      title: 'A* Heuristic Search & Alpha-Beta Pruning',
      status: 'pending',
      priority: 'medium',
      estimatedMinutes: 50,
    }),
  ];

  const sessions = [
    StudyEntityFactory.createSession({
      id: 's_1',
      courseId: 'crs_3206',
      topicId: 't_patterns',
      durationMinutes: 50,
      notes: 'Implemented C++ Factory, Strategy & StorageDecorator classes.',
    }),
    StudyEntityFactory.createSession({
      id: 's_2',
      courseId: 'crs_3201',
      topicId: 't_sched',
      durationMinutes: 45,
      notes: 'Practiced CPU Gantt chart turnaround problems.',
    }),
    StudyEntityFactory.createSession({
      id: 's_3',
      courseId: 'crs_3206',
      topicId: 't_testing',
      durationMinutes: 25,
      notes: 'Verified gcov coverage and FakeClock sprint reset test.',
    }),
  ];

  return {
    courses,
    topics,
    sessions,
    settings: {
      theme: 'light',
      viewDensity: 'comfortable',
      defaultSprintMinutes: 25,
    },
  };
}

// ============================================================================
// Application State & Focus Timer State
// ============================================================================
let appState = SafeStorage.load(STORAGE_KEY, createSampleState());
SafeStorage.save(STORAGE_KEY, appState);

let uiState = {
  activeTab: 'dashboard',
  editingCourseId: null,
  selectedColor: COURSE_COLORS[0],
  filterCourseId: 'all',
  filterStatus: 'all',
  sortStrategyKey: 'urgency',
  searchQuery: '',
  alertMessage: null,
  alertType: 'success',
  timer: {
    courseId: appState.courses[0]?.id || '',
    topicId: '',
    totalSeconds: (appState.settings.defaultSprintMinutes || 25) * 60,
    remainingSeconds: (appState.settings.defaultSprintMinutes || 25) * 60,
    isRunning: false,
    intervalId: null,
    notes: '',
  },
};

function commitState() {
  SafeStorage.save(STORAGE_KEY, appState);
  applyAppearance();
  renderApp();
}

function showFlash(msg, type = 'success') {
  uiState.alertMessage = msg;
  uiState.alertType = type;
  renderApp();
}

function clearFlash() {
  uiState.alertMessage = null;
}

// ============================================================================
// Readiness & Date Helpers
// ============================================================================
function daysUntilExam(examDateIso) {
  const [y, m, d] = examDateIso.split('-').map(Number);
  const now = new Date();
  const examUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((examUtc - todayUtc) / 86400000);
}

function formatClock(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function clearTimerInterval() {
  if (uiState.timer.intervalId !== null) {
    clearInterval(uiState.timer.intervalId);
    uiState.timer.intervalId = null;
  }
}

// ============================================================================
// Rendering All 5 Frontend Modules
// ============================================================================
function applyAppearance() {
  document.documentElement.setAttribute('data-theme', appState.settings.theme);
  document.documentElement.setAttribute('data-density', appState.settings.viewDensity);

  const btnTheme = document.getElementById('btn-quick-theme');
  const btnDensity = document.getElementById('btn-quick-density');
  if (btnTheme) {
    btnTheme.textContent = appState.settings.theme === 'light' ? '🌙 Dark' : '☀ Light';
  }
  if (btnDensity) {
    btnDensity.textContent =
      appState.settings.viewDensity === 'comfortable' ? 'Compact View' : 'Comfortable View';
  }

  document.getElementById('nav-count-courses').textContent = appState.courses.length;
  document.getElementById('nav-count-topics').textContent = appState.topics.length;
  document.getElementById('nav-count-sessions').textContent = appState.sessions.length;

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === uiState.activeTab);
  });
}

function renderFlashBanner() {
  if (!uiState.alertMessage) return '';
  const cls = uiState.alertType === 'error' ? 'alert-error' : 'alert-success';
  return `<div class="alert ${cls}" role="alert">${escapeHtml(uiState.alertMessage)}</div>`;
}

// --- Module 4: Readiness Dashboard ---
function renderDashboard() {
  const totalTopics = appState.topics.length;
  const doneTopics = appState.topics.filter((t) => t.status === 'done').length;
  const inProgTopics = appState.topics.filter((t) => t.status === 'in-progress').length;
  const overallPct = totalTopics === 0 ? 0 : Math.round((doneTopics / totalTopics) * 100);
  const totalMins = appState.sessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const readiness = appState.courses
    .map((course) => {
      const cTopics = appState.topics.filter((t) => t.courseId === course.id);
      const cDone = cTopics.filter((t) => t.status === 'done').length;
      const pct = cTopics.length === 0 ? 0 : Math.round((cDone / cTopics.length) * 100);
      const logged = appState.sessions
        .filter((s) => s.courseId === course.id)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        course,
        totalTopics: cTopics.length,
        doneTopics: cDone,
        pct,
        logged,
        days: daysUntilExam(course.examDate),
      };
    })
    .sort((a, b) => a.days - b.days);

  const nextExam = readiness.find((r) => r.days >= 0);
  const coursesMap = new Map(appState.courses.map((c) => [c.id, c]));
  const urgentTopics = TopicSortStrategies.urgency
    .sort(appState.topics, coursesMap)
    .filter((t) => t.status !== 'done')
    .slice(0, 5);

  return `
    <div class="stack-lg">
      <div class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">🏆 Overall Readiness</span>
          <div class="kpi-value">${overallPct}%</div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${overallPct}%"></div>
          </div>
          <span class="kpi-sub">Across ${appState.courses.length} semester courses</span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">✅ Syllabus Topics</span>
          <div class="kpi-value">${doneTopics} / ${totalTopics}</div>
          <span class="kpi-sub">${inProgTopics} currently in-progress</span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">⏱ Focused Study Time</span>
          <div class="kpi-value">${(totalMins / 60).toFixed(1)} hrs</div>
          <span class="kpi-sub">${appState.sessions.length} completed sprint(s)</span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">📅 Next Exam Countdown</span>
          <div class="kpi-value">${nextExam ? `${nextExam.days}d` : '—'}</div>
          <span class="kpi-sub">
            ${nextExam ? `${escapeHtml(nextExam.course.code)} (${escapeHtml(nextExam.course.examDate)})` : 'No upcoming exams'}
          </span>
        </div>
      </div>

      <div class="module-grid two-col">
        <section class="card">
          <div class="card-header">
            <h2>📊 Course Readiness &amp; Exam Countdowns</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-goto="courses">Manage Courses →</button>
          </div>
          ${
            readiness.length === 0
              ? `<div class="empty-state"><p>Your semester dashboard is empty.</p><span>Add courses and syllabus topics to view exam readiness.</span></div>`
              : `<div class="item-list">${readiness
                  .map((r) => {
                    const badgeCls =
                      r.days < 0 ? 'past' : r.days <= 7 ? 'urgent' : '';
                    const badgeTxt =
                      r.days < 0
                        ? `${Math.abs(r.days)}d ago`
                        : r.days === 0
                          ? 'Exam Today!'
                          : `${r.days}d left`;
                    return `
                      <div class="course-item">
                        <div class="course-accent-bar" style="background:${escapeHtml(r.course.color)}"></div>
                        <div class="course-item-body">
                          <div class="course-item-top">
                            <div>
                              <strong>${escapeHtml(r.course.code)} — ${escapeHtml(r.course.title)}</strong>
                              <div class="est-pill">Exam: ${escapeHtml(r.course.examDate)} • Logged ${(r.logged / 60).toFixed(1)}h / ${r.course.targetHours}h</div>
                            </div>
                            <span class="countdown-badge ${badgeCls}">${badgeTxt}</span>
                          </div>
                          <div style="margin-top:0.6rem">
                            <div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:0.25rem">
                              <span>${r.totalTopics === 0 ? 'No topics yet' : `${r.doneTopics}/${r.totalTopics} topics completed`}</span>
                              <strong>${r.pct}%</strong>
                            </div>
                            <div class="progress-track">
                              <div class="progress-fill" style="width:${r.pct}%;background:${escapeHtml(r.course.color)}"></div>
                            </div>
                          </div>
                        </div>
                      </div>`;
                  })
                  .join('')}</div>`
          }
        </section>

        <section class="card">
          <div class="card-header">
            <h2>🔥 Highest-Urgency Next Topics</h2>
            <button type="button" class="btn btn-ghost btn-sm" data-goto="timer">Start Sprint →</button>
          </div>
          ${
            urgentTopics.length === 0
              ? `<div class="empty-state"><p>All syllabus topics completed!</p><span>Add more topics in the Syllabus tab.</span></div>`
              : `<div class="item-list">${urgentTopics
                  .map((t) => {
                    const c = coursesMap.get(t.courseId);
                    return `
                      <div class="topic-row">
                        <div class="topic-main">
                          <span class="topic-title">${escapeHtml(t.title)}</span>
                          <div class="topic-sub">
                            ${c ? `<span class="badge" style="background:${escapeHtml(c.color)}18;color:${escapeHtml(c.color)}">${escapeHtml(c.code)} • ${escapeHtml(c.examDate)}</span>` : ''}
                            <span class="prio-badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
                            <span class="est-pill">${escapeHtml(t.status)} • ~${t.estimatedMinutes}m</span>
                          </div>
                        </div>
                      </div>`;
                  })
                  .join('')}</div>`
          }
        </section>
      </div>
    </div>`;
}

// --- Module 1: Course & Subject Manager ---
function renderCourses() {
  const editing = appState.courses.find((c) => c.id === uiState.editingCourseId) || null;
  const activeColor = editing ? uiState.selectedColor : uiState.selectedColor;

  return `
    ${renderFlashBanner()}
    <div class="module-grid two-col-asymmetric">
      <section class="card">
        <div class="card-header">
          <h2>📚 ${editing ? 'Edit Course' : 'Add Semester Course'}</h2>
          ${editing ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-cancel-edit">✕ Cancel</button>` : ''}
        </div>

        <form id="form-course" class="stack-form">
          <div class="form-row">
            <label class="form-field">
              <span>Course Code *</span>
              <input type="text" id="inp-course-code" placeholder="e.g., CSE 3206" value="${escapeHtml(editing?.code || '')}" required />
            </label>
            <label class="form-field">
              <span>Target Study Hours *</span>
              <input type="number" id="inp-course-hours" min="1" max="200" step="0.5" value="${editing ? editing.targetHours : 12}" required />
            </label>
          </div>

          <label class="form-field">
            <span>Course Title *</span>
            <input type="text" id="inp-course-title" placeholder="e.g., Software Engineering Sessional" value="${escapeHtml(editing?.title || '')}" required />
          </label>

          <label class="form-field">
            <span>Final Exam Date *</span>
            <input type="date" id="inp-course-date" value="${escapeHtml(editing?.examDate || '')}" required />
          </label>

          <div class="form-field">
            <span>Color Accent</span>
            <div class="color-picker-row">
              ${COURSE_COLORS.map(
                (sw) =>
                  `<button type="button" class="color-swatch ${activeColor === sw ? 'selected' : ''}" data-swatch="${sw}" style="background:${sw}" aria-label="Color ${sw}"></button>`,
              ).join('')}
            </div>
          </div>

          <button type="submit" class="btn btn-primary full-width">
            ${editing ? 'Save Course Changes' : '+ Create Course'}
          </button>
        </form>
      </section>

      <section class="card">
        <div class="card-header">
          <h2>Enrolled Courses (${appState.courses.length})</h2>
        </div>
        ${
          appState.courses.length === 0
            ? `<div class="empty-state"><p>No courses added yet.</p><span>Add a course on the left or restore sample data in Data &amp; Settings.</span></div>`
            : `<div class="item-list">${appState.courses
                .map((c) => {
                  const cTopics = appState.topics.filter((t) => t.courseId === c.id);
                  const doneCount = cTopics.filter((t) => t.status === 'done').length;
                  const mins = appState.sessions
                    .filter((s) => s.courseId === c.id)
                    .reduce((acc, s) => acc + s.durationMinutes, 0);
                  return `
                    <article class="course-item">
                      <div class="course-accent-bar" style="background:${escapeHtml(c.color)}"></div>
                      <div class="course-item-body">
                        <div class="course-item-top">
                          <div>
                            <span class="badge" style="background:${escapeHtml(c.color)}18;color:${escapeHtml(c.color)}">${escapeHtml(c.code)}</span>
                            <h3 class="course-title">${escapeHtml(c.title)}</h3>
                          </div>
                          <div class="action-group">
                            <button type="button" class="icon-btn" title="Edit course" data-edit-course="${escapeHtml(c.id)}">✎</button>
                            <button type="button" class="icon-btn danger" title="Delete course" data-del-course="${escapeHtml(c.id)}">🗑</button>
                          </div>
                        </div>
                        <div class="course-meta-row">
                          <span>📅 Exam: <strong>${escapeHtml(c.examDate)}</strong></span>
                          <span>⏱ Logged: <strong>${(mins / 60).toFixed(1)}h / ${c.targetHours}h</strong></span>
                          <span>✅ Topics: <strong>${doneCount}/${cTopics.length} done</strong></span>
                        </div>
                      </div>
                    </article>`;
                })
                .join('')}</div>`
        }
      </section>
    </div>`;
}

// --- Module 2: Topic & Syllabus Tracker ---
function renderTopics() {
  const coursesMap = new Map(appState.courses.map((c) => [c.id, c]));
  const query = uiState.searchQuery.trim().toLowerCase();

  const filtered = appState.topics.filter((t) => {
    if (uiState.filterCourseId !== 'all' && t.courseId !== uiState.filterCourseId) return false;
    if (uiState.filterStatus !== 'all' && t.status !== uiState.filterStatus) return false;
    if (query) {
      const parent = coursesMap.get(t.courseId);
      const hay = `${t.title} ${parent?.code || ''} ${parent?.title || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const strategy = TopicSortStrategies[uiState.sortStrategyKey] || TopicSortStrategies.urgency;
  const sortedTopics = strategy.sort(filtered, coursesMap);

  return `
    ${renderFlashBanner()}
    <div class="stack-lg">
      <section class="card">
        <div class="card-header"><h2>+ Add Syllabus Topic</h2></div>
        ${
          appState.courses.length === 0
            ? `<p class="muted-note">Create at least one course in the <strong>Courses</strong> tab before adding syllabus topics.</p>`
            : `<form id="form-topic" class="inline-topic-form">
                <select id="inp-topic-course" aria-label="Course">
                  ${appState.courses.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.code)} — ${escapeHtml(c.title)}</option>`).join('')}
                </select>
                <input type="text" id="inp-topic-title" placeholder="Topic title (e.g., Strategy & Factory UML Diagrams)" required />
                <select id="inp-topic-prio" aria-label="Priority">
                  <option value="high">High Priority</option>
                  <option value="medium" selected>Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <input type="number" id="inp-topic-mins" min="5" max="600" step="5" value="40" title="Estimated study minutes" />
                <button type="submit" class="btn btn-primary">+ Add Topic</button>
              </form>`
        }
      </section>

      <section class="card">
        <div class="toolbar-grid">
          <div class="toolbar-group">
            <label class="toolbar-label">Course Filter</label>
            <select id="sel-filter-course">
              <option value="all">All Courses (${appState.topics.length})</option>
              ${appState.courses
                .map(
                  (c) =>
                    `<option value="${escapeHtml(c.id)}" ${uiState.filterCourseId === c.id ? 'selected' : ''}>${escapeHtml(c.code)}</option>`,
                )
                .join('')}
            </select>
          </div>

          <div class="toolbar-group">
            <label class="toolbar-label">Status</label>
            <div class="segmented-control">
              ${['all', 'pending', 'in-progress', 'done']
                .map(
                  (st) =>
                    `<button type="button" class="seg-btn ${uiState.filterStatus === st ? 'active' : ''}" data-status-filter="${st}">${st}</button>`,
                )
                .join('')}
            </div>
          </div>

          <div class="toolbar-group">
            <label class="toolbar-label">Sort Strategy</label>
            <select id="sel-sort-strategy">
              ${Object.entries(TopicSortStrategies)
                .map(
                  ([key, strat]) =>
                    `<option value="${key}" ${uiState.sortStrategyKey === key ? 'selected' : ''}>${escapeHtml(strat.label)}</option>`,
                )
                .join('')}
            </select>
          </div>

          <div class="toolbar-group search-group">
            <label class="toolbar-label">Search</label>
            <input type="search" id="inp-topic-search" placeholder="Search topic or course..." value="${escapeHtml(uiState.searchQuery)}" />
          </div>
        </div>

        ${
          sortedTopics.length === 0
            ? `<div class="empty-state"><p>No syllabus topics match the current filters.</p><span>Switch filters to "All" or add a new topic above.</span></div>`
            : `<div class="topic-list">${sortedTopics
                .map((t) => {
                  const c = coursesMap.get(t.courseId);
                  return `
                    <div class="topic-row status-${escapeHtml(t.status)}">
                      <button type="button" class="status-pill status-${escapeHtml(t.status)}" data-cycle-topic="${escapeHtml(t.id)}" title="Click to cycle status">
                        ${escapeHtml(t.status)}
                      </button>
                      <div class="topic-main">
                        <span class="topic-title">${escapeHtml(t.title)}</span>
                        <div class="topic-sub">
                          ${c ? `<span class="badge" style="background:${escapeHtml(c.color)}18;color:${escapeHtml(c.color)}">${escapeHtml(c.code)} • Exam ${escapeHtml(c.examDate)}</span>` : ''}
                          <span class="prio-badge prio-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
                          <span class="est-pill">~${t.estimatedMinutes} min</span>
                        </div>
                      </div>
                      <div class="topic-actions">
                        <select data-select-status="${escapeHtml(t.id)}" aria-label="Topic status">
                          <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Pending</option>
                          <option value="in-progress" ${t.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                          <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
                        </select>
                        <button type="button" class="icon-btn danger" data-del-topic="${escapeHtml(t.id)}" title="Delete topic">🗑</button>
                      </div>
                    </div>`;
                })
                .join('')}</div>`
        }
      </section>
    </div>`;
}

// --- Module 3: Focus Timer & Session Log ---
function renderTimer() {
  if (!appState.courses.some((c) => c.id === uiState.timer.courseId)) {
    uiState.timer.courseId = appState.courses[0]?.id || '';
  }

  const courseTopics = appState.topics.filter((t) => t.courseId === uiState.timer.courseId);
  const coursesMap = new Map(appState.courses.map((c) => [c.id, c]));
  const topicsMap = new Map(appState.topics.map((t) => [t.id, t]));
  const activePreset = Math.round(uiState.timer.totalSeconds / 60);

  return `
    ${renderFlashBanner()}
    <div class="module-grid two-col">
      <section class="card">
        <div class="card-header"><h2>⏱ Focus Sprint Timer</h2></div>
        ${
          appState.courses.length === 0
            ? `<div class="empty-state"><p>No courses available to track sprints.</p><span>Add a course in the Courses tab first.</span></div>`
            : `<div class="stack-form">
                <div class="form-row">
                  <label class="form-field">
                    <span>Course</span>
                    <select id="sel-timer-course">
                      ${appState.courses
                        .map(
                          (c) =>
                            `<option value="${escapeHtml(c.id)}" ${uiState.timer.courseId === c.id ? 'selected' : ''}>${escapeHtml(c.code)} — ${escapeHtml(c.title)}</option>`,
                        )
                        .join('')}
                    </select>
                  </label>

                  <label class="form-field">
                    <span>Syllabus Topic (Optional)</span>
                    <select id="sel-timer-topic">
                      <option value="">General Course Study</option>
                      ${courseTopics
                        .map(
                          (t) =>
                            `<option value="${escapeHtml(t.id)}" ${uiState.timer.topicId === t.id ? 'selected' : ''}>${escapeHtml(t.title)} (${escapeHtml(t.status)})</option>`,
                        )
                        .join('')}
                    </select>
                  </label>
                </div>

                <div class="preset-row">
                  ${SPRINT_PRESETS.map(
                    (mins) =>
                      `<button type="button" class="btn btn-sm ${activePreset === mins ? 'btn-primary' : 'btn-secondary'}" data-preset="${mins}">${mins} min</button>`,
                  ).join('')}
                </div>

                <div class="timer-display-box">
                  <div class="timer-digits" id="timer-clock-digits">${formatClock(uiState.timer.remainingSeconds)}</div>
                  <div class="timer-status-caption" id="timer-caption">
                    ${uiState.timer.isRunning ? 'Sprint in progress — stay focused!' : 'Ready to start study sprint'}
                  </div>
                </div>

                <div class="timer-controls-row">
                  ${
                    !uiState.timer.isRunning
                      ? `<button type="button" class="btn btn-primary" id="btn-timer-start">▶ Start</button>`
                      : `<button type="button" class="btn btn-secondary" id="btn-timer-pause">⏸ Pause</button>`
                  }
                  <button type="button" class="btn btn-secondary" id="btn-timer-reset">↺ Reset</button>
                  <button type="button" class="btn btn-secondary" id="btn-timer-complete">✓ Complete &amp; Log</button>
                </div>

                <label class="form-field">
                  <span>Session Notes</span>
                  <input type="text" id="inp-timer-notes" placeholder="What did you study in this sprint?" value="${escapeHtml(uiState.timer.notes)}" />
                </label>

                <form id="form-manual-session" class="form-row">
                  <input type="number" id="inp-manual-mins" min="1" max="720" value="30" aria-label="Manual session minutes" />
                  <button type="submit" class="btn btn-secondary">+ Log Manual Minutes</button>
                </form>
              </div>`
        }
      </section>

      <section class="card">
        <div class="card-header"><h2>📜 Completed Study Sessions (${appState.sessions.length})</h2></div>
        ${
          appState.sessions.length === 0
            ? `<div class="empty-state"><p>No study sessions logged yet.</p><span>Complete a sprint or log manual study minutes on the left.</span></div>`
            : `<div class="item-list">${appState.sessions
                .map((s) => {
                  const c = coursesMap.get(s.courseId);
                  const t = s.topicId ? topicsMap.get(s.topicId) : null;
                  const stamp = new Date(s.completedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return `
                    <div class="course-item">
                      <div class="course-accent-bar" style="background:${escapeHtml(c?.color || '#64748b')}"></div>
                      <div class="course-item-body">
                        <div class="course-item-top">
                          <div>
                            <span class="badge" style="background:${escapeHtml(c?.color || '#64748b')}18;color:${escapeHtml(c?.color || '#64748b')}">
                              ${escapeHtml(c?.code || 'Course')} • ${s.durationMinutes} min
                            </span>
                            ${t ? `<strong style="display:block;margin-top:0.25rem;font-size:0.9rem">${escapeHtml(t.title)}</strong>` : ''}
                          </div>
                          <button type="button" class="icon-btn danger" data-del-session="${escapeHtml(s.id)}" title="Delete session">🗑</button>
                        </div>
                        ${s.notes ? `<p style="margin:0.35rem 0;font-size:0.86rem">${escapeHtml(s.notes)}</p>` : ''}
                        <span class="est-pill">${escapeHtml(stamp)}</span>
                      </div>
                    </div>`;
                })
                .join('')}</div>`
        }
      </section>
    </div>`;
}

// --- Module 5: Data & Settings Manager ---
function renderSettings() {
  return `
    ${renderFlashBanner()}
    <div class="module-grid two-col">
      <section class="card">
        <div class="card-header"><h2>🎨 Theme &amp; View Preferences</h2></div>
        <div class="stack-form">
          <div class="form-field">
            <span>Color Theme</span>
            <div class="segmented-control">
              <button type="button" class="seg-btn ${appState.settings.theme === 'light' ? 'active' : ''}" data-set-theme="light">☀ Light</button>
              <button type="button" class="seg-btn ${appState.settings.theme === 'dark' ? 'active' : ''}" data-set-theme="dark">🌙 Dark</button>
            </div>
          </div>

          <div class="form-field">
            <span>Layout Density</span>
            <div class="segmented-control">
              <button type="button" class="seg-btn ${appState.settings.viewDensity === 'comfortable' ? 'active' : ''}" data-set-density="comfortable">Comfortable</button>
              <button type="button" class="seg-btn ${appState.settings.viewDensity === 'compact' ? 'active' : ''}" data-set-density="compact">Compact</button>
            </div>
          </div>

          <label class="form-field">
            <span>Default Focus Sprint Duration</span>
            <select id="sel-default-sprint">
              ${SPRINT_PRESETS.map(
                (m) =>
                  `<option value="${m}" ${appState.settings.defaultSprintMinutes === m ? 'selected' : ''}>${m} minutes</option>`,
              ).join('')}
            </select>
          </label>

          <p class="muted-note">
            Storage Status: <strong>${SafeStorage.usingFallback ? 'In-Memory Fallback' : 'Browser localStorage (Active)'}</strong>
          </p>
        </div>
      </section>

      <section class="card">
        <div class="card-header"><h2>💾 Backup, Restore &amp; Sample Data</h2></div>
        <p class="muted-note" style="margin-top:0">
          Workspace currently stores <strong>${appState.courses.length}</strong> courses,
          <strong>${appState.topics.length}</strong> syllabus topics, and
          <strong>${appState.sessions.length}</strong> study sessions.
        </p>

        <div class="stack-form">
          <button type="button" class="btn btn-primary full-width" id="btn-export-json">⬇ Export JSON Backup</button>
          <input type="file" id="inp-import-json" accept="application/json,.json" style="display:none" />
          <button type="button" class="btn btn-secondary full-width" id="btn-trigger-import">⬆ Import JSON Backup (.json)</button>
          <button type="button" class="btn btn-secondary full-width" id="btn-reset-sample">↻ Reset to Sample Semester Data</button>
          <button type="button" class="btn btn-danger full-width" id="btn-clear-all">🗑 Clear All Workspace Data</button>
        </div>
      </section>
    </div>`;
}

// ============================================================================
// Master Render & Event Wiring
// ============================================================================
function renderApp() {
  applyAppearance();
  const container = document.getElementById('app-view');
  if (!container) return;

  if (uiState.activeTab === 'dashboard') container.innerHTML = renderDashboard();
  else if (uiState.activeTab === 'courses') container.innerHTML = renderCourses();
  else if (uiState.activeTab === 'topics') container.innerHTML = renderTopics();
  else if (uiState.activeTab === 'timer') container.innerHTML = renderTimer();
  else if (uiState.activeTab === 'settings') container.innerHTML = renderSettings();

  bindDynamicListeners();
}

function startTimerInterval() {
  if (uiState.timer.isRunning || uiState.timer.remainingSeconds <= 0) return;
  uiState.timer.isRunning = true;
  renderApp();

  uiState.timer.intervalId = setInterval(() => {
    if (uiState.timer.remainingSeconds > 1) {
      uiState.timer.remainingSeconds -= 1;
      const digits = document.getElementById('timer-clock-digits');
      if (digits) digits.textContent = formatClock(uiState.timer.remainingSeconds);
    } else {
      clearTimerInterval();
      uiState.timer.remainingSeconds = 0;
      uiState.timer.isRunning = false;
      const completedMins = Math.max(1, Math.round(uiState.timer.totalSeconds / 60));
      if (uiState.timer.courseId) {
        const s = StudyEntityFactory.createSession({
          courseId: uiState.timer.courseId,
          topicId: uiState.timer.topicId,
          durationMinutes: completedMins,
          notes: uiState.timer.notes || 'Completed timed study sprint',
        });
        appState.sessions.unshift(s);
        uiState.timer.notes = '';
        uiState.timer.remainingSeconds = uiState.timer.totalSeconds;
        uiState.alertMessage = `Logged ${completedMins}-minute study sprint automatically!`;
        uiState.alertType = 'success';
        commitState();
      } else {
        renderApp();
      }
    }
  }, 1000);
}

function bindDynamicListeners() {
  // Dashboard shortcuts
  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearFlash();
      uiState.activeTab = btn.dataset.goto;
      renderApp();
    });
  });

  // Course swatches, add/edit, delete
  document.querySelectorAll('[data-swatch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.selectedColor = btn.dataset.swatch;
      renderApp();
    });
  });

  const cancelEdit = document.getElementById('btn-cancel-edit');
  if (cancelEdit) {
    cancelEdit.addEventListener('click', () => {
      uiState.editingCourseId = null;
      clearFlash();
      renderApp();
    });
  }

  const formCourse = document.getElementById('form-course');
  if (formCourse) {
    formCourse.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const payload = {
          id: uiState.editingCourseId || undefined,
          code: document.getElementById('inp-course-code').value,
          title: document.getElementById('inp-course-title').value,
          examDate: document.getElementById('inp-course-date').value,
          targetHours: document.getElementById('inp-course-hours').value,
          color: uiState.selectedColor,
        };
        const built = StudyEntityFactory.createCourse(payload);
        if (uiState.editingCourseId) {
          appState.courses = appState.courses.map((c) => (c.id === built.id ? built : c));
          uiState.editingCourseId = null;
          uiState.alertMessage = `Updated course ${built.code}.`;
        } else {
          appState.courses.push(built);
          uiState.alertMessage = `Added course ${built.code}.`;
        }
        uiState.alertType = 'success';
        commitState();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  }

  document.querySelectorAll('[data-edit-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = appState.courses.find((c) => c.id === btn.dataset.editCourse);
      if (target) {
        uiState.editingCourseId = target.id;
        uiState.selectedColor = target.color;
        clearFlash();
        renderApp();
      }
    });
  });

  document.querySelectorAll('[data-del-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = appState.courses.find((x) => x.id === btn.dataset.delCourse);
      if (!c) return;
      if (window.confirm(`Delete "${c.code} — ${c.title}" and its associated topics & sessions?`)) {
        appState.courses = appState.courses.filter((x) => x.id !== c.id);
        appState.topics = appState.topics.filter((t) => t.courseId !== c.id);
        appState.sessions = appState.sessions.filter((s) => s.courseId !== c.id);
        if (uiState.editingCourseId === c.id) uiState.editingCourseId = null;
        clearFlash();
        commitState();
      }
    });
  });

  // Topic creation, filters, strategies, status updates
  const formTopic = document.getElementById('form-topic');
  if (formTopic) {
    formTopic.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const topic = StudyEntityFactory.createTopic({
          courseId: document.getElementById('inp-topic-course').value,
          title: document.getElementById('inp-topic-title').value,
          priority: document.getElementById('inp-topic-prio').value,
          estimatedMinutes: document.getElementById('inp-topic-mins').value,
        });
        appState.topics.push(topic);
        uiState.alertMessage = `Added topic "${topic.title}".`;
        uiState.alertType = 'success';
        commitState();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  }

  const selFilterCourse = document.getElementById('sel-filter-course');
  if (selFilterCourse) {
    selFilterCourse.addEventListener('change', (e) => {
      uiState.filterCourseId = e.target.value;
      renderApp();
    });
  }

  document.querySelectorAll('[data-status-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.filterStatus = btn.dataset.statusFilter;
      renderApp();
    });
  });

  const selSort = document.getElementById('sel-sort-strategy');
  if (selSort) {
    selSort.addEventListener('change', (e) => {
      uiState.sortStrategyKey = e.target.value;
      renderApp();
    });
  }

  const inpSearch = document.getElementById('inp-topic-search');
  if (inpSearch) {
    inpSearch.addEventListener('input', (e) => {
      uiState.searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderApp();
      const nextInp = document.getElementById('inp-topic-search');
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(pos, pos);
      }
    });
  }

  const NEXT_STATUS = { pending: 'in-progress', 'in-progress': 'done', done: 'pending' };
  document.querySelectorAll('[data-cycle-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.topics = appState.topics.map((t) =>
        t.id === btn.dataset.cycleTopic ? { ...t, status: NEXT_STATUS[t.status] } : t,
      );
      clearFlash();
      commitState();
    });
  });

  document.querySelectorAll('[data-select-status]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      appState.topics = appState.topics.map((t) =>
        t.id === sel.dataset.selectStatus ? { ...t, status: e.target.value } : t,
      );
      clearFlash();
      commitState();
    });
  });

  document.querySelectorAll('[data-del-topic]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.topics = appState.topics.filter((t) => t.id !== btn.dataset.delTopic);
      clearFlash();
      commitState();
    });
  });

  // Focus Timer Controls
  const selTimerCourse = document.getElementById('sel-timer-course');
  if (selTimerCourse) {
    selTimerCourse.addEventListener('change', (e) => {
      uiState.timer.courseId = e.target.value;
      uiState.timer.topicId = '';
      renderApp();
    });
  }

  const selTimerTopic = document.getElementById('sel-timer-topic');
  if (selTimerTopic) {
    selTimerTopic.addEventListener('change', (e) => {
      uiState.timer.topicId = e.target.value;
    });
  }

  const inpTimerNotes = document.getElementById('inp-timer-notes');
  if (inpTimerNotes) {
    inpTimerNotes.addEventListener('input', (e) => {
      uiState.timer.notes = e.target.value;
    });
  }

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearTimerInterval();
      const mins = Number(btn.dataset.preset);
      uiState.timer.isRunning = false;
      uiState.timer.totalSeconds = mins * 60;
      uiState.timer.remainingSeconds = mins * 60;
      clearFlash();
      renderApp();
    });
  });

  const btnStart = document.getElementById('btn-timer-start');
  if (btnStart) btnStart.addEventListener('click', () => { clearFlash(); startTimerInterval(); });

  const btnPause = document.getElementById('btn-timer-pause');
  if (btnPause) {
    btnPause.addEventListener('click', () => {
      clearTimerInterval();
      uiState.timer.isRunning = false;
      renderApp();
    });
  }

  const btnReset = document.getElementById('btn-timer-reset');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      clearTimerInterval();
      uiState.timer.isRunning = false;
      uiState.timer.remainingSeconds = uiState.timer.totalSeconds;
      renderApp();
    });
  }

  const btnComplete = document.getElementById('btn-timer-complete');
  if (btnComplete) {
    btnComplete.addEventListener('click', () => {
      try {
        clearTimerInterval();
        const elapsedSec = Math.max(0, uiState.timer.totalSeconds - uiState.timer.remainingSeconds);
        const mins = Math.max(1, Math.round(elapsedSec / 60));
        uiState.timer.isRunning = false;
        uiState.timer.remainingSeconds = uiState.timer.totalSeconds;

        const session = StudyEntityFactory.createSession({
          courseId: uiState.timer.courseId,
          topicId: uiState.timer.topicId,
          durationMinutes: mins,
          notes: uiState.timer.notes || 'Completed study sprint',
        });
        appState.sessions.unshift(session);
        uiState.timer.notes = '';
        uiState.alertMessage = `Logged ${mins}-minute study sprint!`;
        uiState.alertType = 'success';
        commitState();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  }

  const formManual = document.getElementById('form-manual-session');
  if (formManual) {
    formManual.addEventListener('submit', (e) => {
      e.preventDefault();
      try {
        const mins = Number(document.getElementById('inp-manual-mins').value);
        const session = StudyEntityFactory.createSession({
          courseId: uiState.timer.courseId,
          topicId: uiState.timer.topicId,
          durationMinutes: mins,
          notes: uiState.timer.notes || 'Manual study session',
        });
        appState.sessions.unshift(session);
        uiState.timer.notes = '';
        uiState.alertMessage = `Added ${session.durationMinutes}-minute study session.`;
        uiState.alertType = 'success';
        commitState();
      } catch (err) {
        showFlash(err.message, 'error');
      }
    });
  }

  document.querySelectorAll('[data-del-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.sessions = appState.sessions.filter((s) => s.id !== btn.dataset.delSession);
      clearFlash();
      commitState();
    });
  });

  // Data & Settings Controls
  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.theme = btn.dataset.setTheme;
      clearFlash();
      commitState();
    });
  });

  document.querySelectorAll('[data-set-density]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.viewDensity = btn.dataset.setDensity;
      clearFlash();
      commitState();
    });
  });

  const selDefSprint = document.getElementById('sel-default-sprint');
  if (selDefSprint) {
    selDefSprint.addEventListener('change', (e) => {
      const mins = Number(e.target.value);
      appState.settings.defaultSprintMinutes = mins;
      if (!uiState.timer.isRunning) {
        uiState.timer.totalSeconds = mins * 60;
        uiState.timer.remainingSeconds = mins * 60;
      }
      uiState.alertMessage = `Default sprint updated to ${mins} minutes.`;
      uiState.alertType = 'success';
      commitState();
    });
  }

  const btnExport = document.getElementById('btn-export-json');
  if (btnExport) {
    btnExport.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${BACKUP_FILE_PREFIX}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showFlash('Exported StudySprint JSON backup successfully.', 'success');
    });
  }

  const btnTriggerImport = document.getElementById('btn-trigger-import');
  const inpImport = document.getElementById('inp-import-json');
  if (btnTriggerImport && inpImport) {
    btnTriggerImport.addEventListener('click', () => inpImport.click());
    inpImport.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const raw = await file.text();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.courses) || !Array.isArray(parsed.topics) || !Array.isArray(parsed.sessions)) {
          throw new Error('Invalid backup JSON schema.');
        }
        appState = {
          courses: parsed.courses.map((c) => StudyEntityFactory.createCourse(c)),
          topics: parsed.topics.map((t) => StudyEntityFactory.createTopic(t)),
          sessions: parsed.sessions.map((s) => StudyEntityFactory.createSession(s)),
          settings: parsed.settings || appState.settings,
        };
        uiState.alertMessage = `Restored backup from "${file.name}".`;
        uiState.alertType = 'success';
        commitState();
      } catch (err) {
        showFlash(`Import failed: ${err.message}`, 'error');
      } finally {
        e.target.value = '';
      }
    });
  }

  const btnResetSample = document.getElementById('btn-reset-sample');
  if (btnResetSample) {
    btnResetSample.addEventListener('click', () => {
      if (window.confirm('Reset workspace to sample CSE semester data?')) {
        const sample = createSampleState();
        appState = { ...sample, settings: { ...appState.settings } };
        uiState.alertMessage = 'Restored curated sample CSE semester data.';
        uiState.alertType = 'success';
        commitState();
      }
    });
  }

  const btnClearAll = document.getElementById('btn-clear-all');
  if (btnClearAll) {
    btnClearAll.addEventListener('click', () => {
      if (window.confirm('Clear ALL courses, topics, and study sessions?')) {
        appState = { courses: [], topics: [], sessions: [], settings: { ...appState.settings } };
        uiState.alertMessage = 'Cleared all workspace data.';
        uiState.alertType = 'success';
        commitState();
      }
    });
  }
}

// ============================================================================
// Top-Level Navigation & Quick Header Actions
// ============================================================================
document.querySelectorAll('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    clearFlash();
    uiState.activeTab = btn.dataset.tab;
    renderApp();
  });
});

document.getElementById('btn-quick-theme')?.addEventListener('click', () => {
  appState.settings.theme = appState.settings.theme === 'light' ? 'dark' : 'light';
  commitState();
});

document.getElementById('btn-quick-density')?.addEventListener('click', () => {
  appState.settings.viewDensity =
    appState.settings.viewDensity === 'comfortable' ? 'compact' : 'comfortable';
  commitState();
});

renderApp();

