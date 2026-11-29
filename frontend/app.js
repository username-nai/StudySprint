// StudySprint — Simple Vanilla JS Frontend (persisted in localStorage)

const STORAGE_KEY = 'studysprint_simple_v1';

// Default sample data for quick demo
function getSampleData() {
  return {
    theme: 'light',
    courses: [
      { id: 'c1', code: 'CSE 3206', title: 'Software Engineering', examDate: '2026-12-10' },
      { id: 'c2', code: 'CSE 3201', title: 'Operating Systems', examDate: '2026-12-18' },
    ],
    topics: [
      { id: 't1', courseId: 'c1', title: 'Agile Scrum & Kanban', status: 'done', priority: 'medium' },
      { id: 't2', courseId: 'c1', title: 'GoF Design Patterns (C++)', status: 'in-progress', priority: 'high' },
      { id: 't3', courseId: 'c1', title: 'Unit Testing & Mocks', status: 'pending', priority: 'high' },
      { id: 't4', courseId: 'c2', title: "Deadlock & Banker's Algorithm", status: 'pending', priority: 'high' },
    ],
    sessions: [
      { id: 's1', courseId: 'c1', durationMinutes: 25, date: '2026-11-29' },
    ],
  };
}

// Safe localStorage Load & Save
let state = loadState();

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : getSampleData();
  } catch {
    return getSampleData();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback silently if storage is blocked
  }
  render();
}

function makeId(prefix) {
  return prefix + '_' + Date.now();
}

function daysLeft(examDate) {
  const diff = new Date(examDate) - new Date(new Date().toISOString().slice(0, 10));
  return Math.round(diff / 86400000);
}

// Navigation & Theme
function switchTab(tabName) {
  document.querySelectorAll('.panel').forEach((el) => el.classList.add('hidden'));
  document.getElementById('tab-' + tabName).classList.remove('hidden');

  document.querySelectorAll('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  saveState();
}

// Module 1: Courses (Add / Edit / Delete)
function saveCourse(e) {
  e.preventDefault();
  const editId = document.getElementById('course-edit-id').value;
  const code = document.getElementById('course-code').value.trim().toUpperCase();
  const title = document.getElementById('course-title').value.trim();
  const examDate = document.getElementById('course-date').value;

  if (editId) {
    state.courses = state.courses.map((c) =>
      c.id === editId ? { ...c, code, title, examDate } : c
    );
  } else {
    state.courses.push({ id: makeId('c'), code, title, examDate });
  }
  resetCourseForm();
  saveState();
}

function editCourse(id) {
  const c = state.courses.find((item) => item.id === id);
  if (!c) return;
  document.getElementById('course-edit-id').value = c.id;
  document.getElementById('course-code').value = c.code;
  document.getElementById('course-title').value = c.title;
  document.getElementById('course-date').value = c.examDate;
  document.getElementById('course-form-title').textContent = 'Edit Course';
  document.getElementById('course-cancel-btn').classList.remove('hidden');
}

function resetCourseForm() {
  document.getElementById('course-form').reset();
  document.getElementById('course-edit-id').value = '';
  document.getElementById('course-form-title').textContent = 'Add Course';
  document.getElementById('course-cancel-btn').classList.add('hidden');
}

function deleteCourse(id) {
  state.courses = state.courses.filter((c) => c.id !== id);
  state.topics = state.topics.filter((t) => t.courseId !== id);
  state.sessions = state.sessions.filter((s) => s.courseId !== id);
  saveState();
}

// Module 2: Syllabus Topics & Sorting Strategies
function addTopic(e) {
  e.preventDefault();
  const courseId = document.getElementById('topic-course').value;
  const title = document.getElementById('topic-title').value.trim();
  const priority = document.getElementById('topic-priority').value;
  if (!courseId || !title) return;

  state.topics.push({ id: makeId('t'), courseId, title, status: 'pending', priority });
  document.getElementById('topic-title').value = '';
  saveState();
}

function changeTopicStatus(id, status) {
  state.topics = state.topics.map((t) => (t.id === id ? { ...t, status } : t));
  saveState();
}

function deleteTopic(id) {
  state.topics = state.topics.filter((t) => t.id !== id);
  saveState();
}

function sortTopics(topics, strategy) {
  const prioOrder = { high: 0, medium: 1, low: 2 };
  const statusOrder = { 'in-progress': 0, pending: 1, done: 2 };
  const courseDates = Object.fromEntries(state.courses.map((c) => [c.id, c.examDate]));

  return [...topics].sort((a, b) => {
    if (strategy === 'status') return statusOrder[a.status] - statusOrder[b.status];
    if (strategy === 'priority') return prioOrder[a.priority] - prioOrder[b.priority];
    return (courseDates[a.courseId] || '9999').localeCompare(courseDates[b.courseId] || '9999');
  });
}

// Module 3: Focus Sprint Timer
let totalSeconds = 25 * 60;
let remainingSeconds = 25 * 60;
let timerInterval = null;

function updateClockText() {
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  document.getElementById('timer-display').textContent = `${mins}:${secs}`;
}

function changeSprintDuration() {
  resetTimer();
  const mins = Number(document.getElementById('timer-preset').value) || 25;
  totalSeconds = mins * 60;
  remainingSeconds = totalSeconds;
  updateClockText();
}

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    if (remainingSeconds > 1) {
      remainingSeconds -= 1;
      updateClockText();
    } else {
      completeAndLogSession();
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function resetTimer() {
  pauseTimer();
  remainingSeconds = totalSeconds;
  updateClockText();
}

function completeAndLogSession() {
  const courseId = document.getElementById('timer-course').value;
  if (!courseId) return alert('Add a course first!');
  const elapsedMins = Math.max(1, Math.round((totalSeconds - remainingSeconds) / 60) || totalSeconds / 60);
  state.sessions.unshift({
    id: makeId('s'),
    courseId,
    durationMinutes: elapsedMins,
    date: new Date().toISOString().slice(0, 10),
  });
  resetTimer();
  saveState();
}

// Module 5: Backup, Import & Reset
function exportJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'studysprint-backup.json';
  a.click();
}

function importJson(e) {
  const file = e.target.files[0];
  if (!file) return;
  file.text().then((text) => {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data.courses) && Array.isArray(data.topics)) {
        state = data;
        saveState();
      } else {
        alert('Invalid backup file.');
      }
    } catch {
      alert('Invalid JSON file.');
    }
  });
}

function resetSampleData() {
  state = getSampleData();
  saveState();
}

function clearAllData() {
  state = { theme: state.theme, courses: [], topics: [], sessions: [] };
  saveState();
}

// Render UI Lists & Dashboard Summary
function render() {
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  document.getElementById('btn-theme').textContent =
    state.theme === 'dark' ? '☀ Light Mode' : '🌙 Dark Mode';

  // Populate course dropdowns
  const prevFilter = document.getElementById('filter-course').value || 'all';
  const courseOptions = state.courses
    .map((c) => `<option value="${c.id}">${c.code} — ${c.title}</option>`)
    .join('');
  document.getElementById('topic-course').innerHTML = courseOptions;
  document.getElementById('timer-course').innerHTML = courseOptions;
  document.getElementById('filter-course').innerHTML =
    `<option value="all">All Courses</option>` + courseOptions;
  document.getElementById('filter-course').value = prevFilter;

  // Module 4: Dashboard Summary
  const doneCount = state.topics.filter((t) => t.status === 'done').length;
  const overallPct = state.topics.length ? Math.round((doneCount / state.topics.length) * 100) : 0;
  const totalMins = state.sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const sortedExams = [...state.courses].sort((a, b) => a.examDate.localeCompare(b.examDate));

  document.getElementById('stat-overall').textContent = `${overallPct}%`;
  document.getElementById('stat-topics').textContent = `${doneCount} / ${state.topics.length}`;
  document.getElementById('stat-hours').textContent = `${totalMins} mins`;
  document.getElementById('stat-next-exam').textContent = sortedExams[0]
    ? `${sortedExams[0].code} (${daysLeft(sortedExams[0].examDate)}d)`
    : '—';

  document.getElementById('dashboard-list').innerHTML =
    sortedExams
      .map((c) => {
        const cTopics = state.topics.filter((t) => t.courseId === c.id);
        const cDone = cTopics.filter((t) => t.status === 'done').length;
        const pct = cTopics.length ? Math.round((cDone / cTopics.length) * 100) : 0;
        return `<div class="item">
          <div style="width:100%">
            <div style="display:flex;justify-content:space-between">
              <strong>${c.code} — ${c.title}</strong>
              <span class="badge">Exam: ${c.examDate} (${daysLeft(c.examDate)}d) • ${pct}%</span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        </div>`;
      })
      .join('') || '<p class="subtitle">No courses added yet.</p>';

  // Render Course List
  document.getElementById('course-list').innerHTML =
    state.courses
      .map(
        (c) => `<div class="item">
          <div><strong>${c.code}</strong> — ${c.title} <span class="badge">Exam: ${c.examDate}</span></div>
          <div>
            <button onclick="editCourse('${c.id}')">Edit</button>
            <button class="danger" onclick="deleteCourse('${c.id}')">Delete</button>
          </div>
        </div>`
      )
      .join('') || '<p class="subtitle">No courses yet.</p>';

  // Render Filtered & Sorted Topics
  const fCourse = document.getElementById('filter-course').value;
  const fStatus = document.getElementById('filter-status').value;
  const strategy = document.getElementById('sort-strategy').value;

  const visibleTopics = sortTopics(
    state.topics.filter(
      (t) => (fCourse === 'all' || t.courseId === fCourse) && (fStatus === 'all' || t.status === fStatus)
    ),
    strategy
  );

  const courseNames = Object.fromEntries(state.courses.map((c) => [c.id, c.code]));
  document.getElementById('topic-list').innerHTML =
    visibleTopics
      .map(
        (t) => `<div class="item">
          <div>
            <strong>${t.title}</strong>
            <span class="badge">${courseNames[t.courseId] || ''} • ${t.priority}</span>
          </div>
          <div>
            <select onchange="changeTopicStatus('${t.id}', this.value)">
              <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="in-progress" ${t.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="done" ${t.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
            <button class="danger" onclick="deleteTopic('${t.id}')">Delete</button>
          </div>
        </div>`
      )
      .join('') || '<p class="subtitle">No matching topics.</p>';

  // Render Sessions
  document.getElementById('session-list').innerHTML =
    state.sessions
      .map(
        (s) => `<div class="item">
          <span><strong>${courseNames[s.courseId] || 'Course'}</strong> — ${s.durationMinutes} mins focused</span>
          <span class="badge">${s.date}</span>
        </div>`
      )
      .join('') || '<p class="subtitle">No study sessions logged yet.</p>';
}

// Unused helper export exposure prevented cleanly for inline HTML handlers
window.switchTab = switchTab;
window.toggleTheme = toggleTheme;
window.saveCourse = saveCourse;
window.editCourse = editCourse;
window.resetCourseForm = resetCourseForm;
window.deleteCourse = deleteCourse;
window.addTopic = addTopic;
window.changeTopicStatus = changeTopicStatus;
window.deleteTopic = deleteTopic;
window.changeSprintDuration = changeSprintDuration;
window.startTimer = startTimer;
window.pauseTimer = pauseTimer;
window.resetTimer = resetTimer;
window.completeAndLogSession = completeAndLogSession;
window.exportJson = exportJson;
window.importJson = importJson;
window.resetSampleData = resetSampleData;
window.clearAllData = clearAllData;
window.render = render;

render();
