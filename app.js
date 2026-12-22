
'use strict';

/* =========================================================
   SCHOOL OS 2.0 — APPLICATION CORE
   Local storage • Grades • Homework • Schedule • Statistics
   ========================================================= */

const SchoolOS = (() => {
  const STORAGE_KEY = 'schoolos_2_data_v2';

  const SUBJECTS = [
    'Математика', 'Русский язык', 'Литература', 'Английский язык',
    'Физика', 'История', 'Обществознание', 'Биология',
    'География', 'Химия', 'Информатика', 'Французский язык'
  ];

  const GRADE_TYPES = [
    'Контрольная работа',
    'Самостоятельная работа',
    'Устный ответ',
    'Домашняя работа',
    'Тест',
    'Проект',
    'Практическая работа',
    'Другое'
  ];

  const PROFILE_NAMES = {
    physics: 'Физико-математический',
    humanities: 'Гуманитарный',
    science: 'Естественно-научный',
    it: 'IT и технический',
    economics: 'Социально-экономический',
    universal: 'Универсальный'
  };

  const DEFAULT_DATA = {
    version: 2,
    profile: null,
    grades: [],
    homework: [],
    schedule: {},
    exceptions: {},
    settings: {
      analysisPeriod: 'quarter',
      averagePrecision: 2,
      animations: true
    }
  };

  let data = loadData();
  let selectedDate = dateKey(new Date());
  let selectedSubject = null;
  let editingGradeId = null;
  let editingHomeworkId = null;
  let currentPage = 'home';

  /* -------------------- STORAGE -------------------- */

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return structuredClone(DEFAULT_DATA);

      const parsed = JSON.parse(saved);

      return {
        ...structuredClone(DEFAULT_DATA),
        ...parsed,
        profile: parsed.profile || null,
        grades: Array.isArray(parsed.grades) ? parsed.grades : [],
        homework: Array.isArray(parsed.homework) ? parsed.homework : [],
        schedule: parsed.schedule || {},
        exceptions: parsed.exceptions || {},
        settings: {
          ...DEFAULT_DATA.settings,
          ...(parsed.settings || {})
        }
      };
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
      return structuredClone(DEFAULT_DATA);
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      notify('Не удалось сохранить данные');
      return false;
    }
  }

  function uid() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }

  /* -------------------- HELPERS -------------------- */

  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  function $$(selector, root = document) {
    return [...root.querySelectorAll(selector)];
  }

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function parseDate(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function formatDate(value, options = {}) {
    return parseDate(value).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      ...options
    });
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);
  }

  function average(values) {
    if (!values.length) return null;
    return values.reduce((sum, value) => sum + Number(value), 0) / values.length;
  }

  function formatAverage(value) {
    return value === null ? '—' : value.toFixed(2);
  }

  function getGrades(subject = null) {
    return data.grades
      .filter(grade => !subject || grade.subject === subject)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  function getSubjectAverage(subject) {
    return average(getGrades(subject).map(grade => grade.value));
  }

  function getAllAverage() {
    return average(data.grades.map(grade => grade.value));
  }

  function notify(message) {
    let toast = $('#schoolos-toast');

    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'schoolos-toast';
      document.body.appendChild(toast);
      Object.assign(toast.style, {
        position: 'fixed',
        left: '50%',
        bottom: '100px',
        transform: 'translate(-50%, 15px)',
        padding: '12px 18px',
        borderRadius: '13px',
        background: '#252936',
        color: '#fff',
        fontSize: '12px',
        fontWeight: '600',
        zIndex: '9999',
        opacity: '0',
        pointerEvents: 'none',
        transition: 'all .3s ease',
        maxWidth: '85vw',
        textAlign: 'center'
      });
    }

    toast.textContent = message;
    toast.style.opacity = '1';
    toast.style.transform = 'translate(-50%, 0)';

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translate(-50%, 15px)';
    }, 2400);
  }

  /* -------------------- PROFILE -------------------- */

  function saveProfile(formData) {
    data.profile = {
      firstName: formData.firstName,
      lastName: formData.lastName || '',
      className: formData.className,
      school: formData.school || '',
      academicYear: formData.academicYear,
      profileType: formData.profileType,
      createdAt: new Date().toISOString()
    };

    saveData();
    renderAll();
    showApp();
    notify('Профиль создан');
  }

  function showApp() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) registration.classList.add('hidden');
    if (app) app.classList.remove('hidden');

    const loader = $('#loader');
    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 250);
    }
  }

  function showRegistration() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) registration.classList.remove('hidden');
    if (app) app.classList.add('hidden');

    const loader = $('#loader');
    if (loader) loader.classList.add('hidden');
  }

  function renderProfile() {
    if (!data.profile) return;

    const fullName = [
      data.profile.firstName,
      data.profile.lastName
    ].filter(Boolean).join(' ');

    setText('#profile-name', fullName);
    setText('#profile-class', data.profile.className);
    setText('#profile-school', data.profile.school || 'Школа не указана');
    setText('#profile-type', PROFILE_NAMES[data.profile.profileType] || 'Универсальный');

    const avatar = $('#profile-avatar');
    if (avatar) {
      avatar.textContent = data.profile.firstName?.[0]?.toUpperCase() || 'S';
    }

    setText('#header-user-name', data.profile.firstName);
  }

  function setText(selector, value) {
    const element = $(selector);
    if (element) element.textContent = value ?? '';
  }

  /* -------------------- NAVIGATION -------------------- */

  function navigate(page) {
    currentPage = page;

    const sections = $$('[data-page-section], .page-section');

    sections.forEach(section => {
      const sectionPage = section.dataset.pageSection ||
        section.id?.replace('-section', '');

      const active = sectionPage === page ||
        section.id === `${page}-page`;

      section.classList.toggle('hidden', !active);
    });

    $$('[data-page], .nav-item').forEach(button => {
      const buttonPage = button.dataset.page ||
        button.dataset.target;

      button.classList.toggle('active', buttonPage === page);
    });

    closeDrawer();

    if (page === 'home') renderHome();
    if (page === 'grades') renderGrades();
    if (page === 'statistics') renderStatistics();
    if (page === 'homework') renderHomework();
    if (page === 'profile') renderProfile();
    if (page === 'calendar') renderCalendar();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* -------------------- DRAWER -------------------- */

  function openDrawer() {
    $('#drawer')?.classList.add('active');
    $('#drawer-overlay')?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    $('#drawer')?.classList.remove('active');
    $('#drawer-overlay')?.classList.remove('active');
    document.body.style.overflow = '';
  }

  /* -------------------- DATES -------------------- */

  function renderDateSelector() {
    const container = $('#date-selector');
    if (!container) return;

    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 3);

    const dayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

    container.innerHTML = '';

    for (let i = 0; i < 14; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);

      const key = dateKey(date);
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'date-item';
      if (key === selectedDate) button.classList.add('active');
      if (key === dateKey(today)) button.classList.add('today');

      button.innerHTML = `
        <span class="day-name">${dayNames[date.getDay()]}</span>
        <span class="day-number">${date.getDate()}</span>
      `;

      button.addEventListener('click', () => {
        selectedDate = key;
        renderDateSelector();
        renderLessons();
      });

      container.appendChild(button);
    }

    const active = $('.date-item.active', container);
    active?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  /* -------------------- SCHEDULE -------------------- */

  function getScheduleForDate(date) {
    if (data.exceptions[date]) return data.exceptions[date];

    const weekday = parseDate(date).getDay();
    return data.schedule[String(weekday)] || [];
  }

  function renderLessons() {
    const container = $('#lesson-list');
    if (!container) return;

    const lessons = getScheduleForDate(selectedDate);

    if (!lessons.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📚</div>
          <div class="empty-state-title">На этот день уроков нет</div>
          <div class="empty-state-description">Можно отдохнуть или добавить расписание в настройках.</div>
        </div>
      `;
      return;
    }

    const dayHomework = data.homework.filter(task =>
      task.date === selectedDate && !task.completed
    );

    container.innerHTML = lessons
      .slice()
      .sort((a, b) => (a.start || '').localeCompare(b.start || ''))
      .map((lesson, index) => {
        const tasks = dayHomework.filter(task => task.subject === lesson.subject);
        const homeworkText = tasks.length
          ? `Домашнее задание: ${tasks.length}`
          : '';

        const subjectClass = subjectClassName(lesson.subject);

        return `
          <article class="lesson-card ${subjectClass}" data-subject="${escapeHTML(lesson.subject)}"
            style="animation-delay:${index * 55}ms">
            <div class="lesson-time">
              <strong>${escapeHTML(lesson.start || '--:--')}</strong>
              <span>${escapeHTML(lesson.end || '')}</span>
            </div>
            <div class="lesson-color"></div>
            <div class="lesson-info">
              <div class="lesson-name">${escapeHTML(lesson.subject)}</div>
              <div class="lesson-room">${escapeHTML(lesson.room || 'Кабинет не указан')}</div>
              ${homeworkText ? `<div class="lesson-homework">${homeworkText}</div>` : ''}
            </div>
            <div class="lesson-status">${index + 1}</div>
          </article>
        `;
      }).join('');

    $$('.lesson-card', container).forEach(card => {
      card.addEventListener('click', () => {
        openSubject(card.dataset.subject);
      });
    });
  }

  function subjectClassName(subject) {
    const map = {
      'Математика': 'subject-math',
      'Физика': 'subject-physics',
      'Английский язык': 'subject-english',
      'Русский язык': 'subject-russian',
      'История': 'subject-history',
      'Химия': 'subject-chemistry',
      'Биология': 'subject-biology'
    };

    return map[subject] || '';
  }

  function renderHome() {
    renderDateSelector();
    renderLessons();

    setText('#home-average', formatAverage(getAllAverage()));
    setText('#home-grade-count', data.grades.length);
    setText('#home-homework-count', data.homework.filter(task => !task.completed).length);
  }

  /* -------------------- SUBJECT PAGE -------------------- */

  function openSubject(subject) {
    selectedSubject = subject;

    setText('#subject-title', subject);
    setText('#subject-average', formatAverage(getSubjectAverage(subject)));

    const section = $('#subject-section') || $('#subject-page');

    if (section) {
      navigate('subject');
      renderSubject();
    } else {
      navigate('grades');
      renderSubject();
    }
  }

  function renderSubject() {
    if (!selectedSubject) return;

    const subjectGrades = getGrades(selectedSubject);
    const averageValue = getSubjectAverage(selectedSubject);

    setText('#subject-title', selectedSubject);
    setText('#subject-average', formatAverage(averageValue));
    setText('#subject-grade-count', subjectGrades.length);

    const list = $('#subject-grade-list') || $('#grade-history');

    if (!list) return;

    if (!subjectGrades.length) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <div class="empty-state-title">Оценок пока нет</div>
          <div class="empty-state-description">Добавь первую оценку, чтобы начать отслеживать результат.</div>
        </div>
      `;
      return;
    }

    list.innerHTML = subjectGrades.map(grade => `
      <div class="grade-row" data-grade-id="${grade.id}">
        <div class="grade-row-main">
          <div class="grade-row-title">${escapeHTML(grade.type)}</div>
          <div class="grade-row-subtitle">
            ${formatDate(grade.date)}${grade.comment ? ` · ${escapeHTML(grade.comment)}` : ''}
          </div>
        </div>
        <div class="grade-value grade-${grade.value}">${grade.value}</div>
        <button class="icon-button edit-grade" data-id="${grade.id}" aria-label="Редактировать">✎</button>
        <button class="icon-button delete-grade" data-id="${grade.id}" aria-label="Удалить">×</button>
      </div>
    `).join('');

    $$('.edit-grade', list).forEach(button => {
      button.addEventListener('click', event => {
        event.stopPropagation();
        editGrade(button.dataset.id);
      });
    });

    $$('.delete-grade', list).forEach(button => {
      button.addEventListener('click', event => {
        event.stopPropagation();
        deleteGrade(button.dataset.id);
      });
    });

    renderRating(averageValue);
  }

  function renderRating(value) {
    const levelElement = $('#rating-level');
    const averageElement = $('#rating-average');
    const statusElement = $('#rating-status');
    const progress = $('.rating-progress');

    if (averageElement) averageElement.textContent = formatAverage(value);

    let level = 0;
    let status = 'Пока нет оценок';
    let color = '#858b9a';
    let percent = 0;

    if (value !== null) {
      if (value < 3) {
        level = 1; status = 'Нужно подтянуть'; color = '#f07583';
        percent = (value - 2) / 1;
      } else if (value < 4) {
        level = 2; status = 'Можно лучше'; color = '#f39b67';
        percent = (value - 3);
      } else if (value < 4.5) {
        level = 3; status = 'Хороший результат'; color = '#f4c66b';
        percent = (value - 4) / .5;
      } else {
        level = 4; status = 'Превосходно!'; color = '#54d6a0';
        percent = (value - 4.5) / .5;
      }
    }

    if (levelElement) levelElement.textContent = level || '—';
    if (statusElement) {
      statusElement.textContent = status;
      statusElement.style.color = color;
    }

    if (progress) {
      progress.style.stroke = color;
      progress.style.strokeDasharray = '1';
      progress.style.strokeDashoffset = String(1 - Math.max(0, Math.min(1, percent)));
    }
  }

  /* -------------------- GRADES -------------------- */

  function addGrade(gradeData) {
    if (!gradeData.subject || !gradeData.value || !gradeData.date) {
      notify('Заполни обязательные поля');
      return;
    }

    const grade = {
      id: uid(),
      subject: gradeData.subject,
      value: Number(gradeData.value),
      type: gradeData.type || 'Другое',
      date: gradeData.date,
      comment: gradeData.comment || '',
      createdAt: new Date().toISOString()
    };

    data.grades.push(grade);
    saveData();
    renderAll();
    notify('Оценка добавлена');
  }

  function editGrade(id) {
    const grade = data.grades.find(item => item.id === id);
    if (!grade) return;

    editingGradeId = id;

    const form = $('#grade-form');
    if (!form) return;

    setFormValue(form, 'grade-subject', grade.subject);
    setFormValue(form, 'grade-value', grade.value);
    setFormValue(form, 'grade-type', grade.type);
    setFormValue(form, 'grade-date', grade.date);
    setFormValue(form, 'grade-comment', grade.comment);

    setText('#grade-modal-title', 'Редактировать оценку');
    openModal('grade-modal');
  }

  function updateGrade(id, gradeData) {
    const index = data.grades.findIndex(item => item.id === id);
    if (index < 0) return;

    data.grades[index] = {
      ...data.grades[index],
      subject: gradeData.subject,
      value: Number(gradeData.value),
      type: gradeData.type,
      date: gradeData.date,
      comment: gradeData.comment || ''
    };

    saveData();
    renderAll();
    notify('Оценка обновлена');
  }

  function deleteGrade(id) {
    if (!confirm('Удалить эту оценку?')) return;

    data.grades = data.grades.filter(item => item.id !== id);
    saveData();
    renderAll();
    notify('Оценка удалена');
  }

  function setFormValue(form, id, value) {
    const element = form.querySelector(`#${id}`);
    if (element) element.value = value ?? '';
  }

  /* -------------------- HOMEWORK -------------------- */

  function addHomework(taskData) {
    if (!taskData.subject || !taskData.text || !taskData.date) {
      notify('Заполни обязательные поля');
      return;
    }

    data.homework.push({
      id: uid(),
      subject: taskData.subject,
      text: taskData.text,
      date: taskData.date,
      note: taskData.note || '',
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    });

    saveData();
    renderAll();
    notify('Задание добавлено');
  }

  function editHomework(id) {
    const task = data.homework.find(item => item.id === id);
    if (!task) return;

    editingHomeworkId = id;

    const form = $('#homework-form');
    if (!form) return;

    setFormValue(form, 'homework-subject', task.subject);
    setFormValue(form, 'homework-text', task.text);
    setFormValue(form, 'homework-date', task.date);
    setFormValue(form, 'homework-note', task.note);

    setText('#homework-modal-title', 'Редактировать задание');
    openModal('homework-modal');
  }

  function updateHomework(id, taskData) {
    const index = data.homework.findIndex(item => item.id === id);
    if (index < 0) return;

    data.homework[index] = {
      ...data.homework[index],
      subject: taskData.subject,
      text: taskData.text,
      date: taskData.date,
      note: taskData.note || ''
    };

    saveData();
    renderAll();
    notify('Задание обновлено');
  }

  function toggleHomework(id) {
    const task = data.homework.find(item => item.id === id);
    if (!task) return;

    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;

    saveData();
    renderAll();
  }

  function deleteHomework(id) {
    if (!confirm('Удалить задание?')) return;

    data.homework = data.homework.filter(item => item.id !== id);
    saveData();
    renderAll();
    notify('Задание удалено');
  }

  function renderHomework() {
    const activeList = $('#homework-list');
    const historyList = $('#homework-history');

    const active = data.homework.filter(task => !task.completed);
    const completed = data.homework.filter(task => task.completed);

    const renderTask = task => `
      <article class="homework-card ${task.completed ? 'completed' : ''}" data-task-id="${task.id}">
        <input class="homework-check" type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Выполнено">
        <div class="homework-content">
          <div class="homework-title">${escapeHTML(task.text)}</div>
          <div class="homework-meta">${escapeHTML(task.subject)} · ${formatDate(task.date)}</div>
          ${task.note ? `<div class="homework-note">${escapeHTML(task.note)}</div>` : ''}
          <div class="homework-actions">
            <button class="edit-homework" data-id="${task.id}">Изменить</button>
            <button class="delete-homework" data-id="${task.id}">Удалить</button>
          </div>
        </div>
      </article>
    `;

    if (activeList) {
      activeList.innerHTML = active.length
        ? active.sort((a, b) => a.date.localeCompare(b.date)).map(renderTask).join('')
        : emptyHomeworkMessage('Активных заданий нет');
      bindHomeworkList(activeList);
    }

    if (historyList) {
      historyList.innerHTML = completed.length
        ? completed.map(renderTask).join('')
        : emptyHomeworkMessage('История пока пуста');
      bindHomeworkList(historyList);
    }
  }

  function emptyHomeworkMessage(message) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">✓</div>
        <div class="empty-state-title">${message}</div>
      </div>
    `;
  }

  function bindHomeworkList(list) {
    $$('.homework-check', list).forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        toggleHomework(checkbox.closest('[data-task-id]').dataset.taskId);
      });
    });

    $$('.edit-homework', list).forEach(button => {
      button.addEventListener('click', () => editHomework(button.dataset.id));
    });

    $$('.delete-homework', list).forEach(button => {
      button.addEventListener('click', () => deleteHomework(button.dataset.id));
    });
  }

  /* -------------------- GRADES OVERVIEW -------------------- */

  function renderGrades() {
    const list = $('#grades-subject-list') || $('#subject-list');
    if (!list) return;

    const subjects = [...new Set([
      ...SUBJECTS,
      ...data.grades.map(grade => grade.subject)
    ])];

    list.innerHTML = subjects.map(subject => {
      const grades = getGrades(subject);
      const avg = getSubjectAverage(subject);

      return `
        <button class="subject-row" data-subject="${escapeHTML(subject)}">
          <div class="subject-row-main">
            <div class="subject-row-title">${escapeHTML(subject)}</div>
            <div class="subject-row-subtitle">${grades.length} оценок</div>
          </div>
          <div class="grade-value ${avg ? `grade-${Math.round(avg)}` : ''}">
            ${formatAverage(avg)}
          </div>
        </button>
      `;
    }).join('');

    $$('.subject-row', list).forEach(button => {
      button.addEventListener('click', () => openSubject(button.dataset.subject));
    });
  }

  /* -------------------- STATISTICS -------------------- */

  function getQuarterGrades() {
    const now = new Date();
    const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
    const startKey = dateKey(quarterStart);
    const endKey = dateKey(now);

    return data.grades.filter(grade =>
      grade.date >= startKey && grade.date <= endKey
    );
  }

  function getSubjectStatistics() {
    const names = [...new Set(data.grades.map(grade => grade.subject))];

    return names.map(subject => ({
      subject,
      average: getSubjectAverage(subject),
      count: getGrades(subject).length
    })).sort((a, b) => b.average - a.average);
  }

  function getTrend() {
    const grades = getQuarterGrades().sort((a, b) => a.date.localeCompare(b.date));

    if (grades.length < 4) return 'Недостаточно данных';

    const middle = Math.floor(grades.length / 2);
    const first = average(grades.slice(0, middle).map(g => g.value));
    const second = average(grades.slice(middle).map(g => g.value));

    if (second - first > .15) return 'Успеваемость растёт';
    if (first - second > .15) return 'Успеваемость снижается';
    return 'Успеваемость стабильна';
  }

  function generateRecommendations() {
    const stats = getSubjectStatistics();
    const recommendations = [];

    if (!stats.length) {
      return [{
        icon: '📊',
        title: 'Начни вести оценки',
        text: 'Добавляй оценки по предметам, чтобы получить персональную аналитику.'
      }];
    }

    const weakest = stats[stats.length - 1];
    const strongest = stats[0];

    if (weakest.average < 4) {
      recommendations.push({
        icon: '🎯',
        title: `Обрати внимание на предмет «${weakest.subject}»`,
        text: `Текущий средний балл — ${formatAverage(weakest.average)}. Попробуй уделить этому предмету больше внимания.`
      });
    }

    if (strongest.average >= 4.5) {
      recommendations.push({
        icon: '⭐',
        title: `Сильная сторона — ${strongest.subject}`,
        text: `Средний балл ${formatAverage(strongest.average)}. Сохраняй текущий уровень.`
      });
    }

    const profileType = data.profile?.profileType;

    const profileSubjects = {
      physics: ['Математика', 'Физика'],
      humanities: ['Русский язык', 'Литература', 'История'],
      science: ['Биология', 'Химия', 'Физика'],
      it: ['Информатика', 'Математика', 'Физика'],
      economics: ['Математика', 'Обществознание', 'История'],
      universal: []
    };

    const importantSubjects = profileSubjects[profileType] || [];

    importantSubjects.forEach(subject => {
      const subjectAvg = getSubjectAverage(subject);

      if (subjectAvg !== null && subjectAvg < 4.5) {
        recommendations.push({
          icon: '🧭',
          title: `Предмет профильного направления: ${subject}`,
          text: `Средний балл — ${formatAverage(subjectAvg)}. Это направление связано с выбранным образовательным профилем.`
        });
      }
    });

    const trend = getTrend();

    if (trend === 'Успеваемость растёт') {
      recommendations.push({
        icon: '📈',
        title: 'Положительная динамика',
        text: 'Результаты за четверть улучшаются. Продолжай в том же темпе.'
      });
    } else if (trend === 'Успеваемость снижается') {
      recommendations.push({
        icon: '⚡',
        title: 'Измени подход к подготовке',
        text: 'Последние результаты ниже предыдущих. Попробуй разобраться, какие темы вызывают трудности.'
      });
    }

    if (!recommendations.length) {
      recommendations.push({
        icon: '✨',
        title: 'Хорошая работа',
        text: 'Пока нет выраженных проблем. Продолжай следить за результатами.'
      });
    }

    return recommendations.slice(0, 5);
  }

  function renderStatistics() {
    const grades = getQuarterGrades();
    const quarterAverage = average(grades.map(grade => grade.value));
    const stats = getSubjectStatistics();

    setText('#statistics-average', formatAverage(quarterAverage));
    setText('#statistics-count', grades.length);
    setText('#statistics-trend', getTrend());
    setText('#statistics-subject-count', stats.length);

    const weakest = stats.length ? stats[stats.length - 1] : null;
    const strongest = stats.length ? stats[0] : null;

    setText('#weakest-subject', weakest?.subject || '—');
    setText('#strongest-subject', strongest?.subject || '—');

    const recommendationContainer = $('#recommendation-list');
    if (recommendationContainer) {
      recommendationContainer.innerHTML = generateRecommendations().map(item => `
        <article class="recommendation-card">
          <div class="recommendation-icon">${item.icon}</div>
          <div>
            <div class="recommendation-title">${escapeHTML(item.title)}</div>
            <div class="recommendation-text">${escapeHTML(item.text)}</div>
          </div>
        </article>
      `).join('');
    }

    renderPerformanceChart();
  }

  function renderPerformanceChart() {
    const canvas = $('#performance-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth || 320;
    const height = 190;
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.height = `${height}px`;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const grades = getQuarterGrades().sort((a, b) => a.date.localeCompare(b.date));

    ctx.strokeStyle = 'rgba(255,255,255,.07)';
    ctx.lineWidth = 1;

    for (let i = 0; i < 4; i++) {
      const y = 15 + i * 48;

      ctx.beginPath();
      ctx.moveTo(30, y);
      ctx.lineTo(width - 8, y);
      ctx.stroke();
    }

    if (!grades.length) {
      ctx.fillStyle = '#858b9a';
      ctx.font = '12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Добавь оценки для построения графика', width / 2, height / 2);
      return;
    }

    const grouped = {};

    grades.forEach(grade => {
      if (!grouped[grade.date]) grouped[grade.date] = [];
      grouped[grade.date].push(grade.value);
    });

    const points = Object.entries(grouped).map(([date, values]) => ({
      date,
      value: average(values)
    }));

    const left = 30;
    const right = width - 12;
    const top = 18;
    const bottom = height - 25;
    const chartHeight = bottom - top;
    const chartWidth = right - left;

    ctx.fillStyle = '#858b9a';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';

    [5, 4, 3, 2].forEach((value, index) => {
      ctx.fillText(String(value), 21, top + index * chartHeight / 3 + 3);
    });

    const coords = points.map((point, index) => ({
      x: points.length === 1
        ? left + chartWidth / 2
        : left + index * chartWidth / (points.length - 1),
      y: bottom - ((point.value - 2) / 3) * chartHeight
    }));

    if (coords.length > 1) {
      const gradient = ctx.createLinearGradient(0, top, 0, bottom);
      gradient.addColorStop(0, 'rgba(167,139,250,.25)');
      gradient.addColorStop(1, 'rgba(167,139,250,0)');

      ctx.beginPath();
      ctx.moveTo(coords[0].x, bottom);
      coords.forEach(point => ctx.lineTo(point.x, point.y));
      ctx.lineTo(coords[coords.length - 1].x, bottom);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();

      ctx.beginPath();
      coords.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });

      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    coords.forEach(point => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#c7b8ff';
      ctx.fill();
      ctx.strokeStyle = '#171923';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }

  /* -------------------- CALENDAR -------------------- */

  function renderCalendar() {
    const container = $('#calendar-grid');
    if (!container) return;

    const year = parseDate(selectedDate).getFullYear();
    const month = parseDate(selectedDate).getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay + 6) % 7;

    setText('#calendar-month-title',
      new Date(year, month, 1).toLocaleDateString('ru-RU', {
        month: 'long',
        year: 'numeric'
      })
    );

    const cells = [];

    for (let i = 0; i < offset; i++) {
      cells.push('<div class="calendar-day muted"></div>');
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const key = dateKey(new Date(year, month, day));
      const active = key === selectedDate;
      const today = key === dateKey(new Date());

      cells.push(`
        <button class="calendar-day ${active ? 'active' : ''} ${today ? 'today' : ''}"
          data-date="${key}">${day}</button>
      `);
    }

    container.innerHTML = cells.join('');

    $$('.calendar-day[data-date]', container).forEach(button => {
      button.addEventListener('click', () => {
        selectedDate = button.dataset.date;
        renderCalendar();
        renderHome();
      });
    });
  }

  /* -------------------- MODALS -------------------- */

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;

    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    $$('.modal-overlay.active').forEach(modal => {
      modal.classList.remove('active');
    });

    document.body.style.overflow = '';
  }

  /* -------------------- FORM HANDLING -------------------- */

  function getFormValue(form, id) {
    return form.querySelector(`#${id}`)?.value?.trim() || '';
  }

  function handleRegistration(form) {
    const formData = {
      firstName: getFormValue(form, 'first-name'),
      lastName: getFormValue(form, 'last-name'),
      className: getFormValue(form, 'class-name'),
      school: getFormValue(form, 'school-name'),
      academicYear: getFormValue(form, 'academic-year'),
      profileType: getFormValue(form, 'profile-type')
    };

    if (!formData.firstName || !formData.className || !formData.academicYear || !formData.profileType) {
      notify('Заполни обязательные поля');
      return;
    }

    saveProfile(formData);
  }

  function handleGradeForm(form) {
    const gradeData = {
      subject: getFormValue(form, 'grade-subject'),
      value: getFormValue(form, 'grade-value'),
      type: getFormValue(form, 'grade-type'),
      date: getFormValue(form, 'grade-date') || dateKey(new Date()),
      comment: getFormValue(form, 'grade-comment')
    };

    if (![2, 3, 4, 5].includes(Number(gradeData.value))) {
      notify('Выбери оценку от 2 до 5');
      return;
    }

    if (editingGradeId) {
      updateGrade(editingGradeId, gradeData);
      editingGradeId = null;
    } else {
      addGrade(gradeData);
    }

    closeAllModals();
    form.reset();
  }

  function handleHomeworkForm(form) {
    const taskData = {
      subject: getFormValue(form, 'homework-subject'),
      text: getFormValue(form, 'homework-text'),
      date: getFormValue(form, 'homework-date'),
      note: getFormValue(form, 'homework-note')
    };

    if (editingHomeworkId) {
      updateHomework(editingHomeworkId, taskData);
      editingHomeworkId = null;
    } else {
      addHomework(taskData);
    }

    closeAllModals();
    form.reset();
  }

  /* -------------------- SCHEDULE EDITOR -------------------- */

  function saveSchedule(weekday, lessons) {
    data.schedule[String(weekday)] = lessons;
    saveData();
    renderHome();
    notify('Расписание сохранено');
  }

  function addScheduleException(date, lessons) {
    data.exceptions[date] = lessons;
    saveData();
    renderHome();
    notify('Расписание на дату обновлено');
  }

  /* -------------------- BACKUP -------------------- */

  function exportBackup() {
    const backup = {
      ...data,
      exportedAt: new Date().toISOString()
    };

    const blob = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: 'application/json' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `SchoolOS-backup-${dateKey(new Date())}.json`;
    link.click();

    URL.revokeObjectURL(url);
    notify('Резервная копия подготовлена');
  }

  function importBackup(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target.result);

        if (!imported || !Array.isArray(imported.grades) ||
            !Array.isArray(imported.homework)) {
          throw new Error('Некорректный файл');
        }

        if (!confirm('Импортировать данные? Текущие данные будут заменены.')) return;

        data = {
          ...structuredClone(DEFAULT_DATA),
          ...imported
        };

        saveData();
        renderAll();
        notify('Данные восстановлены');
      } catch (error) {
        notify('Не удалось прочитать резервную копию');
      }
    };

    reader.readAsText(file);
  }

  /* -------------------- SETTINGS -------------------- */

  function clearAllData() {
    if (!confirm('Удалить все данные School OS? Это действие нельзя отменить.')) return;

    localStorage.removeItem(STORAGE_KEY);
    data = structuredClone(DEFAULT_DATA);
    location.reload();
  }

  /* -------------------- BIND EVENTS -------------------- */

  function bindEvents() {
    const registrationForm = $('#registration-form');
    registrationForm?.addEventListener('submit', event => {
      event.preventDefault();
      handleRegistration(registrationForm);
    });

    const gradeForm = $('#grade-form');
    gradeForm?.addEventListener('submit', event => {
      event.preventDefault();
      handleGradeForm(gradeForm);
    });

    const homeworkForm = $('#homework-form');
    homeworkForm?.addEventListener('submit', event => {
      event.preventDefault();
      handleHomeworkForm(homeworkForm);
    });

    $('#add-grade-button')?.addEventListener('click', () => {
      editingGradeId = null;
      if (selectedSubject) setFormValue($('#grade-form'), 'grade-subject', selectedSubject);
      setFormValue($('#grade-form'), 'grade-date', selectedDate);
      setText('#grade-modal-title', 'Добавить оценку');
      openModal('grade-modal');
    });

    $('#add-homework-button')?.addEventListener('click', () => {
      editingHomeworkId = null;
      if (selectedSubject) setFormValue($('#homework-form'), 'homework-subject', selectedSubject);
      setFormValue($('#homework-form'), 'homework-date', selectedDate);
      setText('#homework-modal-title', 'Новое задание');
      openModal('homework-modal');
    });

    $('#menu-button')?.addEventListener('click', openDrawer);
    $('#burger-button')?.addEventListener('click', openDrawer);
    $('#drawer-close')?.addEventListener('click', closeDrawer);
    $('#drawer-overlay')?.addEventListener('click', closeDrawer);

    $$('[data-page], [data-target]').forEach(button => {
      button.addEventListener('click', () => {
        navigate(button.dataset.page || button.dataset.target);
      });
    });

    $$('[data-close-modal]').forEach(button => {
      button.addEventListener('click', () => {
        closeModal(button.dataset.closeModal);
      });
    });

    $$('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', event => {
        if (event.target === overlay) closeModal(overlay.id);
      });
    });

    $('#export-backup')?.addEventListener('click', exportBackup);
    $('#backup-export-button')?.addEventListener('click', exportBackup);

    $('#import-backup')?.addEventListener('change', event => {
      importBackup(event.target.files?.[0]);
    });

    $('#clear-data-button')?.addEventListener('click', clearAllData);

    $('#settings-animations')?.addEventListener('change', event => {
      data.settings.animations = event.target.checked;
      saveData();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeDrawer();
        closeAllModals();
      }
    });

    window.addEventListener('resize', () => {
      if (currentPage === 'statistics') renderPerformanceChart();
    });
  }

  /* -------------------- RENDER ALL -------------------- */

  function renderAll() {
    renderProfile();
    renderHome();
    renderGrades();
    renderStatistics();
    renderHomework();
    renderCalendar();

    if (currentPage === 'subject') renderSubject();
  }

  /* -------------------- INIT -------------------- */

  function init() {
    bindEvents();

    if (!data.profile) {
      showRegistration();
    } else {
      showApp();
      renderAll();
    }

    const loader = $('#loader');

    if (loader) {
      setTimeout(() => loader.classList.add('hidden'), 350);
    }

    const gradeDate = $('#grade-date');
    if (gradeDate && !gradeDate.value) gradeDate.value = dateKey(new Date());

    const homeworkDate = $('#homework-date');
    if (homeworkDate && !homeworkDate.value) homeworkDate.value = dateKey(new Date());

    console.log('School OS 2.0 initialized');
  }

  return {
    init,
    navigate,
    openSubject,
    addGrade,
    addHomework,
    toggleHomework,
    saveSchedule,
    addScheduleException,
    exportBackup,
    importBackup,
    renderAll,
    getData: () => structuredClone(data)
  };
})();

document.addEventListener('DOMContentLoaded', SchoolOS.init);
