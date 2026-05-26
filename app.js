/* ========================================
   학습 플래너 - App Logic
   ======================================== */

(function () {
  'use strict';

  // ========================================
  // Constants & Storage Keys
  // ========================================
  const STORAGE_KEYS = {
    SUBJECTS: 'studyPlanner_subjects',
    LOGS: 'studyPlanner_logs',
    THEME: 'studyPlanner_theme',
  };

  // ========================================
  // Data Access Layer
  // ========================================
  function loadData(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function getSubjects() {
    return loadData(STORAGE_KEYS.SUBJECTS);
  }

  function saveSubjects(subjects) {
    saveData(STORAGE_KEYS.SUBJECTS, subjects);
  }

  function getLogs() {
    return loadData(STORAGE_KEYS.LOGS);
  }

  function saveLogs(logs) {
    saveData(STORAGE_KEYS.LOGS, logs);
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ========================================
  // Date Utilities
  // ========================================
  function getTodayStr() {
    return formatDateISO(new Date());
  }

  function formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateKorean(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${days[d.getDay()]}`;
  }

  function formatDateDot(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  }

  function diffDays(dateStr1, dateStr2) {
    const d1 = new Date(dateStr1 + 'T00:00:00');
    const d2 = new Date(dateStr2 + 'T00:00:00');
    return Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
  }

  function countStudyDaysBetween(startDateStr, endDateStr, studyDays) {
    if (!studyDays || studyDays.length === 0) return 0;
    let count = 0;
    const start = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T00:00:00');
    const current = new Date(start);
    while (current <= end) {
      if (studyDays.includes(current.getDay())) count++;
      current.setDate(current.getDate() + 1);
    }
    return count;
  }

  function studyDaysToString(studyDays) {
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    if (!studyDays || studyDays.length === 7) return '매일';
    if (!studyDays || studyDays.length === 0) return '없음';
    const order = [1, 2, 3, 4, 5, 6, 0];
    return studyDays
      .slice()
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map((d) => dayNames[d])
      .join(', ');
  }

  function getWeekRange() {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      start: formatDateISO(monday),
      end: formatDateISO(sunday),
    };
  }

  // ========================================
  // Theme Management
  // ========================================
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || 'blue';
    document.body.setAttribute('data-theme', saved);
  }

  function setTheme(theme) {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  // ========================================
  // Tab Navigation
  // ========================================
  let currentPage = 'dashboard';

  function switchPage(pageName) {
    currentPage = pageName;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isActive = btn.dataset.page === pageName;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.page').forEach((page) => {
      const pageId = page.id.replace('page-', '');
      const isActive = pageId === pageName;
      page.classList.toggle('active', isActive);
      page.hidden = !isActive;
    });

    if (pageName === 'dashboard') renderDashboard();
    else if (pageName === 'subjects') renderSubjects();
    else if (pageName === 'logs') renderLogs();
  }

  // ========================================
  // Dashboard Rendering
  // ========================================
  function renderDashboard() {
    const today = getTodayStr();
    const subjects = getSubjects();
    const logs = getLogs();

    document.getElementById('today-date').textContent = formatDateKorean(today);

    const todayLogs = logs.filter((l) => l.date === today);
    const todayHours = todayLogs.reduce((sum, l) => sum + (l.hoursStudied || 0), 0);
    const todayPages = todayLogs.reduce((sum, l) => sum + (l.pagesStudied || 0), 0);

    document.getElementById('today-hours').textContent = `${todayHours}시간`;
    document.getElementById('today-pages').textContent = `${todayPages}페이지`;

    const container = document.getElementById('subject-progress-list');
    const emptyState = document.getElementById('dashboard-empty');
    const chartSection = document.getElementById('chart-section');

    if (subjects.length === 0) {
      container.innerHTML = '';
      emptyState.hidden = false;
      if (chartSection) chartSection.hidden = true;
      return;
    }

    emptyState.hidden = true;
    container.innerHTML = subjects.map((sub) => renderProgressCard(sub, logs, today)).join('');

    // Chart section
    if (chartSection) {
      chartSection.hidden = false;
      const chartSelect = document.getElementById('chart-subject-select');
      const currentVal = chartSelect.value;
      chartSelect.innerHTML = '<option value="">과목을 선택하세요</option>';
      subjects.forEach((sub) => {
        const opt = document.createElement('option');
        opt.value = sub.id;
        opt.textContent = `${sub.emoji} ${sub.name}`;
        chartSelect.appendChild(opt);
      });
      if (currentVal && subjects.find((s) => s.id === currentVal)) {
        chartSelect.value = currentVal;
      } else if (subjects.length === 1) {
        chartSelect.value = subjects[0].id;
      }
      renderProgressChart(chartSelect.value);
    }
  }

  // ========================================
  // Progress Card
  // ========================================
  function renderProgressCard(subject, logs, today) {
    const subjectLogs = logs.filter((l) => l.subjectId === subject.id);
    const completedPages = subjectLogs.reduce((sum, l) => sum + (l.pagesStudied || 0), 0);
    const effectiveTotal = subject.totalPages - (subject.startPage - 1);
    const actualCompleted = Math.min(completedPages, effectiveTotal);
    const percent = effectiveTotal > 0 ? Math.round((actualCompleted / effectiveTotal) * 100) : 0;
    const remainingPages = Math.max(0, effectiveTotal - actualCompleted);
    const remainingDays = diffDays(today, subject.targetDate);
    const studyDays = subject.studyDays || [1, 2, 3, 4, 5];
    const remainingStudyDays = remainingDays > 0
      ? countStudyDaysBetween(today, subject.targetDate, studyDays)
      : 0;
    const pagesPerDay = remainingStudyDays > 0 && remainingPages > 0
      ? Math.ceil(remainingPages / remainingStudyDays)
      : remainingPages > 0 ? remainingPages : 0;

    const isCompleted = percent >= 100;
    const isOverdue = remainingDays < 0 && !isCompleted;
    const isBehind = !isCompleted && remainingDays > 0 && pagesPerDay > 0;

    const createdDate = subject.createdAt?.split('T')[0] || today;
    const studyDaysSinceCreated = countStudyDaysBetween(createdDate, today, studyDays) || 1;
    const actualDailyPace = actualCompleted / studyDaysSinceCreated;
    const behindSchedule = isBehind && pagesPerDay > 0 && actualDailyPace < pagesPerDay;

    let pagesPerDayClass = '';
    if (!isCompleted && pagesPerDay > 20) {
      pagesPerDayClass = 'danger';
    } else if (!isCompleted && pagesPerDay > 10) {
      pagesPerDayClass = 'warning';
    }

    let statusBadge = '';
    if (isCompleted) {
      statusBadge = '<span class="completed-badge">✓ 완료</span>';
    } else if (isOverdue) {
      statusBadge = '<span class="behind-schedule-badge">⚠ 기한 초과</span>';
    } else if (behindSchedule) {
      statusBadge = '<span class="behind-schedule-badge">⚠ 진도 뒤처짐</span>';
    }

    const remainingDaysText = isCompleted
      ? '-'
      : remainingDays < 0
        ? '기한 초과'
        : `${remainingDays}일`;

    return `
      <div class="progress-card">
        <div class="progress-card-header">
          <span class="progress-card-emoji">${subject.emoji}</span>
          <span class="progress-card-name">${escapeHtml(subject.name)}</span>
        </div>
        <div class="progress-bar-wrapper">
          <div class="progress-bar-fill" style="width: ${Math.min(percent, 100)}%"></div>
        </div>
        <div class="progress-stats">
          <div class="progress-stat">
            <span class="progress-stat-label">진행률</span>
            <span class="progress-stat-value">${percent}%</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">완료 페이지</span>
            <span class="progress-stat-value">${actualCompleted} / ${effectiveTotal} 페이지</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">남은 페이지</span>
            <span class="progress-stat-value">${remainingPages} 페이지</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">남은 일수</span>
            <span class="progress-stat-value${isOverdue ? ' danger' : ''}">${remainingDaysText}</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">학습 요일</span>
            <span class="progress-stat-value">${studyDaysToString(studyDays)}</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">남은 학습일</span>
            <span class="progress-stat-value">${isCompleted ? '-' : remainingStudyDays + '일'}</span>
          </div>
          <div class="progress-stat">
            <span class="progress-stat-label">하루 필요 페이지</span>
            <span class="progress-stat-value${pagesPerDayClass ? ' ' + pagesPerDayClass : ''}">${isCompleted ? '-' : pagesPerDay + ' 페이지/일'}</span>
          </div>
        </div>
        ${statusBadge}
      </div>
    `;
  }

  // ========================================
  // Subject Management Rendering
  // ========================================
  function renderSubjects() {
    const subjects = getSubjects();
    const container = document.getElementById('subject-list');
    const emptyState = document.getElementById('subjects-empty');

    if (subjects.length === 0) {
      container.innerHTML = '';
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;
    container.innerHTML = subjects
      .map(
        (sub) => `
        <div class="subject-card" data-id="${sub.id}">
          <div class="subject-card-info">
            <span class="subject-card-emoji">${sub.emoji}</span>
            <div class="subject-card-details">
              <div class="subject-card-name">${escapeHtml(sub.name)}</div>
              <div class="subject-card-meta">
                <span>전체 페이지: ${sub.totalPages}</span>
                <span>시작 페이지: ${sub.startPage}</span>
                <span>학습 예정일: ${formatDateDot(sub.targetDate)}</span>
                <span>학습 요일: ${studyDaysToString(sub.studyDays)}</span>
              </div>
            </div>
          </div>
          <div class="subject-card-actions">
            <button class="btn-ghost" data-action="edit" data-id="${sub.id}">수정</button>
            <button class="btn-ghost danger" data-action="delete-subject" data-id="${sub.id}">삭제</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  // ========================================
  // Subject Dialog
  // ========================================
  const subjectDialog = document.getElementById('subject-dialog');
  const subjectForm = document.getElementById('subject-form');

  // Light-dismiss fallback
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    subjectDialog.addEventListener('click', (event) => {
      if (event.target !== subjectDialog) return;
      const rect = subjectDialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      subjectDialog.close();
    });
  }

  function setStudyDayCheckboxes(studyDays) {
    document.querySelectorAll('#day-picker input[name="study-day"]').forEach((cb) => {
      cb.checked = studyDays.includes(parseInt(cb.value, 10));
    });
  }

  function getStudyDayCheckboxes() {
    return Array.from(document.querySelectorAll('#day-picker input[name="study-day"]:checked'))
      .map((cb) => parseInt(cb.value, 10));
  }

  function openSubjectDialog(editId) {
    const titleEl = document.getElementById('subject-dialog-title');
    const editIdInput = document.getElementById('subject-edit-id');

    if (editId) {
      const subjects = getSubjects();
      const subject = subjects.find((s) => s.id === editId);
      if (!subject) return;

      titleEl.textContent = '과목 수정';
      document.getElementById('subject-name').value = subject.name;
      document.getElementById('subject-emoji').value = subject.emoji;
      document.getElementById('subject-total-pages').value = subject.totalPages;
      document.getElementById('subject-start-page').value = subject.startPage;
      document.getElementById('subject-target-date').value = subject.targetDate;
      editIdInput.value = editId;
      setStudyDayCheckboxes(subject.studyDays || [1, 2, 3, 4, 5]);
    } else {
      titleEl.textContent = '과목 추가';
      subjectForm.reset();
      document.getElementById('subject-emoji').value = '📘';
      document.getElementById('subject-start-page').value = '1';
      editIdInput.value = '';
      setStudyDayCheckboxes([1, 2, 3, 4, 5]);
    }

    subjectDialog.showModal();
  }

  function handleSubjectSubmit(e) {
    e.preventDefault();

    const name = document.getElementById('subject-name').value.trim();
    const emoji = document.getElementById('subject-emoji').value.trim() || '📘';
    const totalPages = parseInt(document.getElementById('subject-total-pages').value, 10);
    const startPage = parseInt(document.getElementById('subject-start-page').value, 10) || 1;
    const targetDate = document.getElementById('subject-target-date').value;
    const editId = document.getElementById('subject-edit-id').value;
    const studyDays = getStudyDayCheckboxes();

    if (!name || !totalPages || !targetDate) return;

    const subjects = getSubjects();

    if (editId) {
      const idx = subjects.findIndex((s) => s.id === editId);
      if (idx !== -1) {
        subjects[idx] = { ...subjects[idx], name, emoji, totalPages, startPage, targetDate, studyDays };
      }
    } else {
      subjects.push({
        id: generateId(),
        name,
        emoji,
        totalPages,
        startPage,
        targetDate,
        studyDays,
        createdAt: new Date().toISOString(),
      });
    }

    saveSubjects(subjects);
    subjectDialog.close();
    renderCurrentPage();
  }

  // ========================================
  // Delete Confirmation Dialog
  // ========================================
  const confirmDialog = document.getElementById('confirm-dialog');
  let pendingDeleteAction = null;

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    confirmDialog.addEventListener('click', (event) => {
      if (event.target !== confirmDialog) return;
      const rect = confirmDialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      confirmDialog.close();
    });
  }

  function showConfirm(message, onConfirm) {
    document.getElementById('confirm-dialog-message').textContent = message;
    pendingDeleteAction = onConfirm;
    confirmDialog.showModal();
  }

  function deleteSubject(id) {
    const subjects = getSubjects();
    const subject = subjects.find((s) => s.id === id);
    if (!subject) return;

    showConfirm(`"${subject.name}" 과목을 삭제하시겠습니까? 관련 학습 기록도 함께 삭제됩니다.`, () => {
      const updatedSubjects = subjects.filter((s) => s.id !== id);
      saveSubjects(updatedSubjects);

      const logs = getLogs().filter((l) => l.subjectId !== id);
      saveLogs(logs);

      renderCurrentPage();
    });
  }

  function deleteLog(id) {
    showConfirm('이 학습 기록을 삭제하시겠습니까?', () => {
      const logs = getLogs().filter((l) => l.id !== id);
      saveLogs(logs);
      renderLogs();
    });
  }

  // ========================================
  // Study Log Rendering
  // ========================================
  function renderLogs() {
    const subjects = getSubjects();
    const logs = getLogs();
    const today = getTodayStr();

    const select = document.getElementById('log-subject');
    const currentVal = select.value;
    select.innerHTML = '<option value="">과목을 선택하세요</option>';
    subjects.forEach((sub) => {
      const opt = document.createElement('option');
      opt.value = sub.id;
      opt.textContent = `${sub.emoji} ${sub.name}`;
      select.appendChild(opt);
    });
    if (currentVal) select.value = currentVal;

    const dateInput = document.getElementById('log-date');
    if (!dateInput.value) {
      dateInput.value = today;
    }

    const tbody = document.getElementById('log-table-body');
    const emptyState = document.getElementById('logs-empty');
    const tableWrapper = document.getElementById('log-table-wrapper');

    const sortedLogs = [...logs].sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return (b.id || '').localeCompare(a.id || '');
    }).slice(0, 30);

    if (sortedLogs.length === 0) {
      tbody.innerHTML = '';
      emptyState.hidden = false;
      tableWrapper.hidden = true;
    } else {
      emptyState.hidden = true;
      tableWrapper.hidden = false;

      const grouped = {};
      sortedLogs.forEach((log) => {
        if (!grouped[log.date]) grouped[log.date] = [];
        grouped[log.date].push(log);
      });

      const subjectMap = {};
      subjects.forEach((s) => { subjectMap[s.id] = s; });

      let html = '';
      const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

      dates.forEach((date) => {
        html += `<tr class="date-group-header"><td colspan="6">${formatDateKorean(date)}</td></tr>`;
        grouped[date].forEach((log) => {
          const sub = subjectMap[log.subjectId];
          const subjectName = sub ? `${sub.emoji} ${escapeHtml(sub.name)}` : '(삭제된 과목)';
          html += `
            <tr>
              <td>${formatDateShort(log.date)}</td>
              <td>${subjectName}</td>
              <td>${log.hoursStudied}시간</td>
              <td>${log.pagesStudied}페이지</td>
              <td class="memo-cell">${log.memo ? escapeHtml(log.memo) : '-'}</td>
              <td class="delete-cell">
                <button class="btn-icon" data-action="delete-log" data-id="${log.id}" title="삭제" aria-label="기록 삭제">✕</button>
              </td>
            </tr>
          `;
        });
      });

      tbody.innerHTML = html;
    }

    renderWeeklySummary(logs);
  }

  function renderWeeklySummary(logs) {
    const week = getWeekRange();
    const weekLogs = logs.filter((l) => l.date >= week.start && l.date <= week.end);
    const weeklyHours = weekLogs.reduce((sum, l) => sum + (l.hoursStudied || 0), 0);
    const weeklyPages = weekLogs.reduce((sum, l) => sum + (l.pagesStudied || 0), 0);

    document.getElementById('weekly-hours').textContent = `${weeklyHours}시간`;
    document.getElementById('weekly-pages').textContent = `${weeklyPages}페이지`;
  }

  function handleLogSubmit(e) {
    e.preventDefault();

    const subjectId = document.getElementById('log-subject').value;
    const date = document.getElementById('log-date').value;
    const hoursStudied = parseFloat(document.getElementById('log-hours').value) || 0;
    const pagesStudied = parseInt(document.getElementById('log-pages').value, 10) || 0;
    const memo = document.getElementById('log-memo').value.trim();

    if (!subjectId || !date || (hoursStudied <= 0 && pagesStudied <= 0)) return;

    const logs = getLogs();
    logs.push({
      id: generateId(),
      subjectId,
      date,
      hoursStudied,
      pagesStudied,
      memo,
    });
    saveLogs(logs);

    document.getElementById('log-hours').value = '';
    document.getElementById('log-pages').value = '';
    document.getElementById('log-memo').value = '';

    renderLogs();
  }

  // ========================================
  // Progress Chart (Plan vs Actual)
  // ========================================
  function renderProgressChart(subjectId) {
    const canvas = document.getElementById('progress-chart');
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const wrapperWidth = canvas.parentElement.getBoundingClientRect().width - 40;
    const width = Math.max(wrapperWidth, 300);
    const height = 280;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (!subjectId) {
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-secondary').trim();
      ctx.font = '14px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('과목을 선택하면 그래프가 표시됩니다', width / 2, height / 2);
      return;
    }

    const subjects = getSubjects();
    const subject = subjects.find((s) => s.id === subjectId);
    if (!subject) return;

    const logs = getLogs().filter((l) => l.subjectId === subjectId);
    const studyDays = subject.studyDays || [1, 2, 3, 4, 5];
    const effectiveTotal = subject.totalPages - (subject.startPage - 1);
    const startDate = subject.createdAt ? subject.createdAt.split('T')[0] : getTodayStr();
    const endDate = subject.targetDate;
    const today = getTodayStr();

    // Generate dates from start to max(endDate, today)
    const dates = [];
    const cur = new Date(startDate + 'T00:00:00');
    const furthest = today > endDate ? new Date(today + 'T00:00:00') : new Date(endDate + 'T00:00:00');
    while (cur <= furthest) {
      dates.push(formatDateISO(cur));
      cur.setDate(cur.getDate() + 1);
    }

    if (dates.length < 2) return;

    // Planned cumulative (only on study days, within startDate..endDate)
    const planDates = dates.filter((d) => d <= endDate);
    const totalStudyDaysCount = planDates.filter((d) => {
      return studyDays.includes(new Date(d + 'T00:00:00').getDay());
    }).length;
    const pagesPerStudyDay = totalStudyDaysCount > 0 ? effectiveTotal / totalStudyDaysCount : 0;

    const planned = [];
    let planCum = 0;
    dates.forEach((d) => {
      if (d <= endDate && studyDays.includes(new Date(d + 'T00:00:00').getDay())) {
        planCum += pagesPerStudyDay;
      }
      planned.push(Math.min(Math.round(planCum * 10) / 10, effectiveTotal));
    });

    // Actual cumulative
    const logsByDate = {};
    logs.forEach((l) => {
      if (!logsByDate[l.date]) logsByDate[l.date] = 0;
      logsByDate[l.date] += l.pagesStudied || 0;
    });

    const actual = [];
    let actCum = 0;
    dates.forEach((d) => {
      if (logsByDate[d]) actCum += logsByDate[d];
      actual.push(actCum);
    });

    // Chart layout
    const padL = 50, padR = 20, padT = 24, padB = 44;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxY = Math.max(effectiveTotal, Math.max(...actual), 1);

    const styles = getComputedStyle(document.body);
    const primaryColor = styles.getPropertyValue('--primary').trim();
    const borderColor = styles.getPropertyValue('--border').trim();
    const textColor = styles.getPropertyValue('--text-secondary').trim();
    const dangerColor = styles.getPropertyValue('--danger').trim();

    // Grid lines & Y labels
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 0.5;
    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const y = padT + (chartH / ySteps) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
      ctx.stroke();

      const val = Math.round(maxY - (maxY / ySteps) * i);
      ctx.fillStyle = textColor;
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(val.toString(), padL - 8, y + 4);
    }

    // X labels
    ctx.textAlign = 'center';
    const maxLabels = Math.min(8, dates.length);
    const labelInterval = Math.max(1, Math.floor(dates.length / maxLabels));
    dates.forEach((d, i) => {
      if (i % labelInterval === 0 || i === dates.length - 1) {
        const x = padL + (i / (dates.length - 1)) * chartW;
        const dd = new Date(d + 'T00:00:00');
        ctx.fillStyle = textColor;
        ctx.font = '11px Inter, sans-serif';
        ctx.fillText(`${dd.getMonth() + 1}/${dd.getDate()}`, x, height - padB + 20);
      }
    });

    function getPoint(i, val) {
      const x = padL + (i / (dates.length - 1)) * chartW;
      const y = padT + chartH - (val / maxY) * chartH;
      return { x, y };
    }

    // Planned line (dashed, lighter)
    ctx.strokeStyle = primaryColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    planned.forEach((val, i) => {
      const { x, y } = getPoint(i, val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Planned area fill (very subtle)
    ctx.fillStyle = primaryColor;
    ctx.globalAlpha = 0.04;
    ctx.beginPath();
    planned.forEach((val, i) => {
      const { x, y } = getPoint(i, val);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    const lastPt = getPoint(planned.length - 1, planned[planned.length - 1]);
    const firstPt = getPoint(0, planned[0]);
    ctx.lineTo(lastPt.x, padT + chartH);
    ctx.lineTo(firstPt.x, padT + chartH);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // Actual line (solid, up to today)
    const todayIdx = dates.indexOf(today);
    const actualEndIdx = todayIdx >= 0 ? todayIdx : dates.length - 1;

    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= actualEndIdx; i++) {
      const { x, y } = getPoint(i, actual[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Today vertical line
    if (todayIdx >= 0) {
      const { x } = getPoint(todayIdx, 0);
      ctx.strokeStyle = dangerColor;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + chartH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      ctx.fillStyle = dangerColor;
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('오늘', x, padT - 8);

      // Dot on actual value
      const { x: dx, y: dy } = getPoint(todayIdx, actual[todayIdx]);
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ========================================
  // Utilities
  // ========================================
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderCurrentPage() {
    switchPage(currentPage);
  }

  // ========================================
  // Event Binding
  // ========================================
  function init() {
    initTheme();

    // Theme selector
    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        setTheme(dot.dataset.themeValue);
        // Re-render chart with new theme colors
        if (currentPage === 'dashboard') {
          const cs = document.getElementById('chart-subject-select');
          if (cs && cs.value) renderProgressChart(cs.value);
        }
      });
    });

    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchPage(btn.dataset.page);
      });
    });

    // Dashboard: go to subjects
    document.getElementById('btn-go-subjects').addEventListener('click', () => {
      switchPage('subjects');
    });

    // Subject management: add button
    document.getElementById('btn-add-subject').addEventListener('click', () => {
      openSubjectDialog(null);
    });

    // Subject form submit
    subjectForm.addEventListener('submit', handleSubjectSubmit);

    // Subject dialog cancel
    document.getElementById('btn-cancel-subject').addEventListener('click', () => {
      subjectDialog.close();
    });

    // Emoji quick picks
    document.getElementById('emoji-picks').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-emoji]');
      if (btn) {
        document.getElementById('subject-emoji').value = btn.dataset.emoji;
      }
    });

    // Subject list: edit/delete delegation
    document.getElementById('subject-list').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === 'edit') openSubjectDialog(id);
      else if (action === 'delete-subject') deleteSubject(id);
    });

    // Confirm dialog
    document.getElementById('btn-confirm-ok').addEventListener('click', () => {
      confirmDialog.close();
      if (pendingDeleteAction) {
        pendingDeleteAction();
        pendingDeleteAction = null;
      }
    });
    document.getElementById('btn-confirm-cancel').addEventListener('click', () => {
      confirmDialog.close();
      pendingDeleteAction = null;
    });

    // Log form
    document.getElementById('log-form').addEventListener('submit', handleLogSubmit);

    // Log table: delete delegation
    document.getElementById('log-table-body').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete-log"]');
      if (btn) deleteLog(btn.dataset.id);
    });

    // Chart subject selector
    const chartSelect = document.getElementById('chart-subject-select');
    if (chartSelect) {
      chartSelect.addEventListener('change', () => {
        renderProgressChart(chartSelect.value);
      });
    }

    // Initial render
    renderDashboard();
  }

  // Start the app
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
