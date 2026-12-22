
'use strict';

/* =========================================================
   SCHOOL OS 2.1 — APPLICATION CORE
   Grades • Schedule • Homework • Statistics
   Calendar • Profile • Backup • Local Storage
   Custom Subjects • Themes • Animations
   ========================================================= */

(() => {
  const STORAGE_KEY = 'schoolos_2_data_v2';

  const DEFAULT_SCHEDULE = {
    1: ['Английский язык', 'Кембридж', 'Геометрия', 'Основы дизайна', 'Русский язык', 'Литература', 'История'],
    2: ['Алгебра', 'Химия', 'Биология', 'География', 'Физика', 'Теория вероятностей', 'Обществознание'],
    3: ['Алгебра', 'Английский язык', 'Русский язык', 'Литература', 'Информатика', 'ОБЗР', 'История'],
    4: ['Биология', 'Геометрия', 'География', 'История', 'Химия', 'Кембридж', 'Физкультура'],
    5: ['Теннис', 'Русский язык', 'Физика', 'Алгебра', 'Английский язык', 'Музыка', 'Технология / ИКТ']
  };

  const DAYS = [
    'Воскресенье', 'Понедельник', 'Вторник',
    'Среда', 'Четверг', 'Пятница', 'Суббота'
  ];

  const SUBJECTS = [
    'Алгебра', 'Геометрия', 'Русский язык', 'Литература',
    'Английский язык', 'Кембридж', 'История', 'Обществознание',
    'Биология', 'География', 'Физика', 'Химия',
    'Теория вероятностей', 'Информатика', 'ОБЗР',
    'Основы дизайна', 'Физкультура', 'Теннис',
    'Музыка', 'Технология / ИКТ'
  ];

  const PROFILE_NAMES = {
    physics: 'Физико-математический',
    humanities: 'Гуманитарный',
    natural: 'Естественно-научный',
    science: 'Естественно-научный',
    it: 'IT / технический',
    social: 'Социально-экономический',
    economics: 'Социально-экономический',
    universal: 'Универсальный'
  };

  const PROFILE_SUBJECTS = {
    physics: ['Алгебра', 'Геометрия', 'Физика', 'Информатика'],
    humanities: ['Русский язык', 'Литература', 'История', 'Английский язык'],
    natural: ['Биология', 'Химия', 'География', 'Физика'],
    science: ['Биология', 'Химия', 'География', 'Физика'],
    it: ['Информатика', 'Алгебра', 'Геометрия', 'Физика'],
    social: ['Обществознание', 'История', 'География', 'Алгебра'],
    economics: ['Обществознание', 'История', 'География', 'Алгебра'],
    universal: SUBJECTS
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const uid = () =>
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

  const todayISO = () => {
    const date = new Date();

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const dateISO = date => {
    const d = new Date(date);

    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const parseDate = value => {
    if (!value) return new Date();

    const [year, month, day] = value.split('-').map(Number);

    return new Date(year, month - 1, day);
  };

  const formatDate = value => {
    if (!value) return '';

    return parseDate(value).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long'
    });
  };

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);

  const defaultData = () => ({
    version: 2,
    profile: null,
    grades: [],
    homework: [],
    customSubjects: [],
    schedule: JSON.parse(JSON.stringify(DEFAULT_SCHEDULE)),
    scheduleExceptions: {},
    settings: {
      animations: true,
      theme: 'dark'
    },
    createdAt: new Date().toISOString()
  });

  let data = defaultData();

  let currentPage = 'home';
  let currentSubject = null;
  let selectedDate = todayISO();
  let calendarDate = new Date();
  let statisticsPeriod = 'quarter';
  let editingScheduleDay = null;

  /* =========================================================
     DATA NORMALIZATION
     ========================================================= */

  function normalizeLesson(lesson) {
    if (typeof lesson === 'string') {
      return {
        id: uid(),
        subject: lesson,
        time: '',
        room: ''
      };
    }

    return {
      id: lesson?.id || uid(),
      subject: lesson?.subject || '',
      time: lesson?.time || '',
      room: lesson?.room || ''
    };
  }

  function normalizeSchedule(schedule) {
    const result = {};

    for (let day = 1; day <= 5; day++) {
      const lessons = Array.isArray(schedule?.[day])
        ? schedule[day]
        : DEFAULT_SCHEDULE[day];

      result[day] = lessons.map(normalizeLesson);
    }

    return result;
  }

  function normalizeSettings(settings = {}) {
    return {
      animations: settings.animations !== false,
      theme: settings.theme === 'light' ? 'light' : 'dark'
    };
  }

  function normalizeImportedData(imported) {
    const base = defaultData();

    const result = {
      ...base,
      ...imported,

      profile: imported.profile || null,

      grades: Array.isArray(imported.grades)
        ? imported.grades
        : [],

      homework: Array.isArray(imported.homework)
        ? imported.homework
        : [],

      customSubjects: Array.isArray(imported.customSubjects)
        ? imported.customSubjects
        : [],

      schedule: normalizeSchedule(
        imported.schedule || base.schedule
      ),

      scheduleExceptions: imported.scheduleExceptions &&
        typeof imported.scheduleExceptions === 'object'
        ? imported.scheduleExceptions
        : {},

      settings: normalizeSettings(imported.settings || {})
    };

    Object.keys(result.scheduleExceptions).forEach(date => {
      if (Array.isArray(result.scheduleExceptions[date])) {
        result.scheduleExceptions[date] =
          result.scheduleExceptions[date].map(normalizeLesson);
      }
    });

    result.customSubjects = [
      ...new Set(
        result.customSubjects
          .filter(subject => typeof subject === 'string')
          .map(subject => subject.trim())
          .filter(Boolean)
      )
    ];

    return result;
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (!saved) {
        data = defaultData();
        data.schedule = normalizeSchedule(data.schedule);
        applySettings();
        return;
      }

      const parsed = JSON.parse(saved);

      data = normalizeImportedData(parsed);

      saveData();
      applySettings();

    } catch (error) {
      console.error('Не удалось загрузить данные:', error);

      data = defaultData();
      data.schedule = normalizeSchedule(data.schedule);

      applySettings();
    }
  }

  function saveData() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
      );
    } catch (error) {
      console.error('Не удалось сохранить данные:', error);
      showToast('Не удалось сохранить данные');
    }
  }

  /* =========================================================
     SETTINGS: THEME AND ANIMATIONS
     ========================================================= */

  function applySettings() {
    const theme = data.settings.theme === 'light'
      ? 'light'
      : 'dark';

    document.documentElement.dataset.theme = theme;

    document.documentElement.classList.toggle(
      'reduce-animations',
      data.settings.animations === false
    );

    document.documentElement.classList.toggle(
      'no-animations',
      data.settings.animations === false
    );
  }

  function setTheme(theme) {
    data.settings.theme = theme === 'light'
      ? 'light'
      : 'dark';

    applySettings();
    saveData();
    renderSettings();

    showToast(
      data.settings.theme === 'light'
        ? 'Светлая тема включена'
        : 'Тёмная тема включена'
    );
  }

  function setAnimations(enabled) {
    data.settings.animations = Boolean(enabled);

    applySettings();
    saveData();

    showToast(
      enabled
        ? 'Анимации включены'
        : 'Анимации выключены'
    );
  }

  /* =========================================================
     NOTIFICATIONS AND NAVIGATION
     ========================================================= */

  function showToast(message) {
    const container = $('#toast-container');

    if (!container) return;

    const toast = document.createElement('div');

    toast.className = 'toast';
    toast.textContent = message;

    container.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');

      setTimeout(() => toast.remove(), 300);
    }, 2600);
  }

  function setSectionVisibility(section, visible) {
    section.hidden = !visible;

    section.classList.toggle('hidden', !visible);
    section.classList.toggle('active', visible);
  }

  function setPage(page) {
    const target = $(`[data-page-section="${page}"]`);

    if (!target) {
      console.warn(`School OS: раздел "${page}" не найден.`);
      return;
    }

    currentPage = page;

    $$('[data-page-section]').forEach(section => {
      setSectionVisibility(
        section,
        section.dataset.pageSection === page
      );
    });

    $$('[data-page]').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === page
      );
    });

    closeDrawer();

    if (page === 'home') renderHome();
    if (page === 'grades') renderGrades();
    if (page === 'statistics') renderStatistics();
    if (page === 'calendar') renderCalendar();
    if (page === 'homework') renderHomework();
    if (page === 'schedule-settings') renderScheduleSettings();
    if (page === 'profile') renderProfile();
    if (page === 'backup') setupBackup();
    if (page === 'settings') renderSettings();
    if (page === 'subject') renderSubject();

    window.scrollTo({
      top: 0,
      behavior: data.settings.animations === false
        ? 'auto'
        : 'smooth'
    });
  }

  function openDrawer() {
    $('#drawer')?.classList.add('open');
    $('#drawer-overlay')?.classList.add('open');
  }

  function closeDrawer() {
    $('#drawer')?.classList.remove('open');
    $('#drawer-overlay')?.classList.remove('open');
  }

  /* =========================================================
     SUBJECTS
     ========================================================= */

  function getAllSubjects() {
    const fromGrades = data.grades.map(grade => grade.subject);
    const fromHomework = data.homework.map(item => item.subject);

    const fromSchedule = Object.values(data.schedule)
      .flat()
      .map(item =>
        typeof item === 'string'
          ? item
          : item.subject
      );

    const fromExceptions = Object.values(data.scheduleExceptions)
      .flat()
      .map(item =>
        typeof item === 'string'
          ? item
          : item.subject
      );

    return [
      ...new Set([
        ...SUBJECTS,
        ...(data.customSubjects || []),
        ...fromGrades,
        ...fromHomework,
        ...fromSchedule,
        ...fromExceptions
      ]
        .filter(Boolean)
        .map(subject => String(subject).trim())
        .filter(Boolean))
    ].sort((a, b) => a.localeCompare(b, 'ru'));
  }

  function addCustomSubject(name) {
    const subject = String(name || '').trim();

    if (!subject) {
      showToast('Введи название предмета');
      return false;
    }

    const existing = getAllSubjects().find(
      item => item.toLocaleLowerCase('ru') === subject.toLocaleLowerCase('ru')
    );

    if (existing) {
      showToast('Такой предмет уже существует');
      return false;
    }

    if (!Array.isArray(data.customSubjects)) {
      data.customSubjects = [];
    }

    data.customSubjects.push(subject);

    saveData();
    refreshSubjectSelectors();

    showToast(`Предмет «${subject}» добавлен`);

    return true;
  }

  function populateSubjectSelect(select, selected = '') {
    if (!select) return;

    const subjects = getAllSubjects();

    select.innerHTML = `
      <option value="">Выбери предмет</option>
      ${subjects.map(subject => `
        <option value="${escapeHTML(subject)}">
          ${escapeHTML(subject)}
        </option>
      `).join('')}
    `;

    if (selected && subjects.includes(selected)) {
      select.value = selected;
    } else {
      select.value = '';
    }
  }

  function refreshSubjectSelectors() {
    const gradeSubject = $('#grade-subject');
    const homeworkSubject = $('#homework-subject');

    const gradeValue = gradeSubject?.value || currentSubject || '';
    const homeworkValue = homeworkSubject?.value || currentSubject || '';

    populateSubjectSelect(gradeSubject, gradeValue);
    populateSubjectSelect(homeworkSubject, homeworkValue);
  }

  function getGradesForSubject(subject) {
    return data.grades.filter(
      grade => grade.subject === subject
    );
  }

  function getAverage(grades) {
    if (!grades.length) return null;

    const sum = grades.reduce(
      (total, grade) => total + Number(grade.value),
      0
    );

    return Math.round((sum / grades.length) * 100) / 100;
  }

  function formatAverage(value) {
    return value === null || value === undefined
      ? '—'
      : Number(value).toFixed(2);
  }

  function getSubjectAverage(subject) {
    return getAverage(getGradesForSubject(subject));
  }

  /* =========================================================
     HOME
     ========================================================= */

  function renderHome() {
    if ($('#home-average')) {
      $('#home-average').textContent =
        formatAverage(getAverage(data.grades));
    }

    if ($('#home-grade-count')) {
      $('#home-grade-count').textContent =
        data.grades.length;
    }

    if ($('#home-homework-count')) {
      $('#home-homework-count').textContent =
        data.homework.filter(item => !item.completed).length;
    }

    renderDateSelector();
    renderSelectedDay();
  }

  function renderDateSelector() {
    const container = $('#date-selector');

    if (!container) return;

    const selected = parseDate(selectedDate);
    const start = new Date(selected);

    start.setDate(start.getDate() - 3);

    let html = '';

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);

      date.setDate(start.getDate() + i);

      const iso = dateISO(date);

      html += `
        <button class="date-item ${iso === selectedDate ? 'active' : ''} ${iso === todayISO() ? 'today' : ''}"
          data-select-date="${iso}" type="button">
          <span class="date-day">
            ${date.toLocaleDateString('ru-RU', { weekday: 'short' })}
          </span>
          <span class="date-number">${date.getDate()}</span>
        </button>
      `;
    }

    container.innerHTML = html;
  }

  function getScheduleForDate(date) {
    if (data.scheduleExceptions[date]) {
      return data.scheduleExceptions[date];
    }

    const day = parseDate(date).getDay();

    if (day === 0 || day === 6) return [];

    return data.schedule[day] || [];
  }

  function getDayName(date) {
    return DAYS[parseDate(date).getDay()];
  }

  function renderSelectedDay() {
    const title = $('#selected-day-title');
    const subtitle = $('#selected-day-subtitle');
    const count = $('#lesson-count');
    const list = $('#lesson-list');
    const empty = $('#empty-day');

    const lessons = getScheduleForDate(selectedDate);

    if (title) {
      title.textContent = getDayName(selectedDate);
    }

    if (subtitle) {
      subtitle.textContent = formatDate(selectedDate);
    }

    if (count) {
      count.textContent = `${lessons.length} занятий`;
    }

    if (!list) return;

    if (!lessons.length) {
      list.innerHTML = '';

      if (empty) {
        empty.hidden = false;
        empty.classList.remove('hidden');
      }

      return;
    }

    if (empty) {
      empty.hidden = true;
      empty.classList.add('hidden');
    }

    list.innerHTML = lessons.map((raw, index) => {
      const item = normalizeLesson(raw);
      const average = getSubjectAverage(item.subject);

      return `
        <button class="lesson-card" type="button"
          data-open-subject="${escapeHTML(item.subject)}">

          <span class="lesson-number">${index + 1}</span>

          <span class="lesson-main">
            <span class="lesson-name">
              ${escapeHTML(item.subject || 'Занятие')}
            </span>

            <span class="lesson-meta">
              ${item.time
                ? `<span>${escapeHTML(item.time)}</span>`
                : ''}
              ${item.room
                ? `<span>Кабинет ${escapeHTML(item.room)}</span>`
                : ''}
            </span>
          </span>

          <span class="lesson-average">
            ${average === null ? '—' : formatAverage(average)}
          </span>
        </button>
      `;
    }).join('');
  }

  /* =========================================================
     GRADES
     ========================================================= */

  function renderGrades() {
    const container = $('#grades-subject-list');

    if (!container) return;

    container.innerHTML = getAllSubjects().map(subject => {
      const grades = getGradesForSubject(subject);

      return `
        <button class="subject-row" type="button"
          data-open-subject="${escapeHTML(subject)}">

          <span class="subject-row-main">
            <span class="subject-row-name">
              ${escapeHTML(subject)}
            </span>

            <span class="subject-row-meta">
              ${grades.length} оценок
            </span>
          </span>

          <span class="subject-row-average">
            ${formatAverage(getAverage(grades))}
          </span>
        </button>
      `;
    }).join('');

    const overall = getAverage(data.grades);

    if ($('#overall-average')) {
      $('#overall-average').textContent =
        formatAverage(overall);
    }

    if ($('#overall-status')) {
      $('#overall-status').textContent =
        overall === null
          ? 'Пока нет оценок'
          : overall >= 4.5
            ? 'Отличный результат'
            : overall >= 3.5
              ? 'Хороший результат'
              : 'Есть над чем поработать';
    }
  }

  function openSubject(subject) {
    currentSubject = subject;

    if ($('#subject-title')) {
      $('#subject-title').textContent = subject;
    }

    if ($('#subject-subtitle')) {
      $('#subject-subtitle').textContent =
        'Статистика и история оценок';
    }

    setPage('subject');
  }

  function renderSubject() {
    if (!currentSubject) return;

    const grades = getGradesForSubject(currentSubject)
      .sort((a, b) => b.date.localeCompare(a.date));

    const average = getAverage(grades);

    if ($('#rating-average')) {
      $('#rating-average').textContent =
        formatAverage(average);
    }

    if ($('#rating-level')) {
      const level = average === null
        ? 0
        : average >= 4.8 ? 5
        : average >= 4.5 ? 4
        : average >= 4 ? 3
        : average >= 3 ? 2
        : 1;

      $('#rating-level').textContent =
        average === null ? '—' : `Уровень ${level}`;
    }

    if ($('#rating-status')) {
      $('#rating-status').textContent =
        average === null
          ? 'Добавь первую оценку'
          : average >= 4.5
            ? 'Отличная успеваемость'
            : average >= 3.5
              ? 'Стабильный результат'
              : 'Нужно немного подтянуть предмет';
    }

    const history = $('#grade-history');

    if (history) {
      history.innerHTML = grades.length
        ? grades.map(grade => `
          <div class="grade-row">
            <span class="grade-value">
              ${escapeHTML(grade.value)}
            </span>

            <span class="grade-info">
              <span>${escapeHTML(grade.type || 'Оценка')}</span>
              <span>${formatDate(grade.date)}</span>
            </span>

            <span class="grade-comment">
              ${escapeHTML(grade.comment || '')}
            </span>

            <span class="grade-actions">
              <button type="button"
                data-edit-grade="${escapeHTML(grade.id)}"
                aria-label="Изменить">✎</button>

              <button type="button"
                data-delete-grade="${escapeHTML(grade.id)}"
                aria-label="Удалить">×</button>
            </span>
          </div>
        `).join('')
        : '<div class="empty-state">Оценок пока нет</div>';
    }

    renderSubjectHomework();
  }

  function showModal(id) {
    const modal = $(`#${id}`);

    if (!modal) return;

    modal.hidden = false;
    modal.classList.remove('hidden');
    modal.classList.add('open');
  }

  function closeModal(id) {
    const modal = $(`#${id}`);

    if (!modal) return;

    modal.classList.remove('open');
    modal.classList.add('hidden');
    modal.hidden = true;
  }

  function openGradeModal(grade = null) {
    const modal = $('#grade-modal');
    const form = $('#grade-form');

    if (!modal || !form) return;

    form.reset();

    $('#grade-id').value = grade?.id || '';

    populateSubjectSelect(
      $('#grade-subject'),
      grade?.subject || currentSubject || ''
    );

    $('#grade-value').value = grade?.value || '5';

    const typeSelect = $('#grade-type');

    if (typeSelect) {
      const preferred = grade?.type || 'Самостоятельная работа';

      const exists = Array.from(typeSelect.options)
        .some(option => option.value === preferred);

      typeSelect.value = exists
        ? preferred
        : (typeSelect.options[0]?.value || '');
    }

    $('#grade-date').value = grade?.date || todayISO();
    $('#grade-comment').value = grade?.comment || '';

    const newSubjectInput = $('#new-subject-name');

    if (newSubjectInput) {
      newSubjectInput.value = '';
    }

    showModal('grade-modal');
  }

  function saveGrade(event) {
    event.preventDefault();

    const id = $('#grade-id')?.value || '';

    const grade = {
      id: id || uid(),
      subject: $('#grade-subject')?.value.trim() || '',
      value: Number($('#grade-value')?.value),
      type: $('#grade-type')?.value || 'Оценка',
      date: $('#grade-date')?.value || todayISO(),
      comment: $('#grade-comment')?.value.trim() || ''
    };

    if (!grade.subject || ![2, 3, 4, 5].includes(grade.value)) {
      showToast('Проверь предмет и оценку');
      return;
    }

    if (id) {
      const index = data.grades.findIndex(
        item => item.id === id
      );

      if (index !== -1) {
        data.grades[index] = grade;
      }
    } else {
      data.grades.push(grade);
    }

    saveData();

    closeModal('grade-modal');

    if (currentPage === 'subject') {
      renderSubject();
    }

    renderGrades();
    renderHome();
    renderStatistics();

    showToast(
      id ? 'Оценка обновлена' : 'Оценка добавлена'
    );
  }

  function deleteGrade(id) {
    if (!confirm('Удалить эту оценку?')) return;

    data.grades = data.grades.filter(
      grade => grade.id !== id
    );

    saveData();

    renderGrades();
    renderSubject();
    renderHome();
    renderStatistics();

    showToast('Оценка удалена');
  }

  /* =========================================================
     HOMEWORK
     ========================================================= */

  function getHomeworkForSubject(subject, completed = false) {
    return data.homework
      .filter(item =>
        item.subject === subject &&
        Boolean(item.completed) === completed
      )
      .sort((a, b) =>
        (a.date || '').localeCompare(b.date || '')
      );
  }

  function homeworkCard(item) {
    return `
      <article class="homework-card ${item.completed ? 'completed' : ''}">

        <label class="homework-check">
          <input type="checkbox"
            data-toggle-homework="${escapeHTML(item.id)}"
            ${item.completed ? 'checked' : ''}>
          <span></span>
        </label>

        <div class="homework-content">
          <div class="homework-subject">
            ${escapeHTML(item.subject)}
          </div>

          <div class="homework-text">
            ${escapeHTML(item.text)}
          </div>

          ${item.date
            ? `<div class="homework-date">До ${formatDate(item.date)}</div>`
            : ''}

          ${item.note
            ? `<div class="homework-note">${escapeHTML(item.note)}</div>`
            : ''}
        </div>

        <div class="homework-actions">
          <button type="button"
            data-edit-homework="${escapeHTML(item.id)}"
            aria-label="Изменить">✎</button>

          <button type="button"
            data-delete-homework="${escapeHTML(item.id)}"
            aria-label="Удалить">×</button>
        </div>
      </article>
    `;
  }

  function renderSubjectHomework() {
    if (!currentSubject) return;

    const active = $('#subject-homework-list');
    const completed = $('#completed-homework-list');

    if (active) {
      const items = getHomeworkForSubject(
        currentSubject,
        false
      );

      active.innerHTML = items.length
        ? items.map(homeworkCard).join('')
        : '<div class="empty-state">Нет активных заданий</div>';
    }

    if (completed) {
      const items = getHomeworkForSubject(
        currentSubject,
        true
      );

      completed.innerHTML = items.length
        ? items.map(homeworkCard).join('')
        : '<div class="empty-state">История пока пуста</div>';
    }
  }

  function renderHomework() {
    const active = $('#homework-list');
    const history = $('#homework-history');

    if (active) {
      const items = data.homework
        .filter(item => !item.completed)
        .sort((a, b) =>
          (a.date || '').localeCompare(b.date || '')
        );

      active.innerHTML = items.length
        ? items.map(homeworkCard).join('')
        : '<div class="empty-state">Все задания выполнены</div>';
    }

    if (history) {
      const items = data.homework
        .filter(item => item.completed)
        .sort((a, b) =>
          (b.completedAt || '').localeCompare(a.completedAt || '')
        );

      history.innerHTML = items.length
        ? items.map(homeworkCard).join('')
        : '<div class="empty-state">Выполненных заданий пока нет</div>';
    }
  }

  function openHomeworkModal(item = null) {
    const modal = $('#homework-modal');
    const form = $('#homework-form');

    if (!modal || !form) return;

    form.reset();

    $('#homework-id').value = item?.id || '';

    populateSubjectSelect(
      $('#homework-subject'),
      item?.subject || currentSubject || ''
    );

    $('#homework-text').value = item?.text || '';
    $('#homework-date').value =
      item?.date || selectedDate || todayISO();

    $('#homework-note').value = item?.note || '';

    showModal('homework-modal');
  }

  function saveHomework(event) {
    event.preventDefault();

    const id = $('#homework-id')?.value || '';

    const item = {
      id: id || uid(),
      subject: $('#homework-subject')?.value.trim() || '',
      text: $('#homework-text')?.value.trim() || '',
      date: $('#homework-date')?.value || '',
      note: $('#homework-note')?.value.trim() || '',
      completed: false
    };

    if (!item.subject || !item.text) {
      showToast('Заполни предмет и задание');
      return;
    }

    if (id) {
      const index = data.homework.findIndex(
        entry => entry.id === id
      );

      if (index !== -1) {
        item.completed = data.homework[index].completed;
        item.completedAt = data.homework[index].completedAt;

        data.homework[index] = item;
      }
    } else {
      data.homework.push(item);
    }

    saveData();

    closeModal('homework-modal');

    renderHomework();
    renderSubjectHomework();
    renderHome();
    renderCalendar();
    renderGrades();

    showToast(
      id ? 'Задание обновлено' : 'Задание добавлено'
    );
  }

  function toggleHomework(id, completed) {
    const item = data.homework.find(
      entry => entry.id === id
    );

    if (!item) return;

    item.completed = completed;

    item.completedAt = completed
      ? new Date().toISOString()
      : null;

    saveData();

    renderHomework();
    renderSubjectHomework();
    renderHome();
    renderCalendar();
  }

  function deleteHomework(id) {
    if (!confirm('Удалить задание?')) return;

    data.homework = data.homework.filter(
      item => item.id !== id
    );

    saveData();

    renderHomework();
    renderSubjectHomework();
    renderHome();
    renderCalendar();

    showToast('Задание удалено');
  }

  /* =========================================================
     SCHEDULE SETTINGS
     ========================================================= */

  function renderScheduleSettings() {
    const container = $('#schedule-settings-content');

    if (!container) return;

    let html = '';

    for (let day = 1; day <= 5; day++) {
      const lessons = data.schedule[day] || [];

      html += `
        <section class="schedule-day"
          data-schedule-day="${day}">

          <div class="schedule-day-header">
            <div>
              <h3>${DAYS[day]}</h3>
              <span>${lessons.length} уроков</span>
            </div>

            <button type="button"
              class="schedule-add"
              data-add-lesson="${day}">
              + Добавить
            </button>
          </div>

          <div class="schedule-day-lessons">
            ${lessons.map((raw, index) => {
              const lesson = normalizeLesson(raw);

              return `
                <div class="schedule-lesson"
                  data-lesson-id="${escapeHTML(lesson.id)}">

                  <span class="schedule-lesson-number">
                    ${index + 1}
                  </span>

                  <div class="schedule-lesson-fields">
                    <input class="schedule-subject-input"
                      data-lesson-subject="${escapeHTML(lesson.id)}"
                      value="${escapeHTML(lesson.subject)}"
                      placeholder="Название предмета">

                    <div class="schedule-extra-fields">
                      <input type="time"
                        data-lesson-time="${escapeHTML(lesson.id)}"
                        value="${escapeHTML(lesson.time)}"
                        aria-label="Время">

                      <input type="text"
                        data-lesson-room="${escapeHTML(lesson.id)}"
                        value="${escapeHTML(lesson.room)}"
                        placeholder="Кабинет"
                        aria-label="Кабинет">
                    </div>
                  </div>

                  <div class="schedule-lesson-actions">
                    <button type="button"
                      data-move-lesson-up="${escapeHTML(lesson.id)}"
                      data-day="${day}"
                      ${index === 0 ? 'disabled' : ''}>↑</button>

                    <button type="button"
                      data-move-lesson-down="${escapeHTML(lesson.id)}"
                      data-day="${day}"
                      ${index === lessons.length - 1 ? 'disabled' : ''}>↓</button>

                    <button type="button"
                      data-remove-lesson="${escapeHTML(lesson.id)}"
                      data-day="${day}">×</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }

    html += `
      <section class="schedule-exception">
        <h3>Изменить расписание на конкретную дату</h3>

        <p>
          Можно задать отдельный список уроков,
          не меняя обычное расписание.
        </p>

        <div class="schedule-editor-form">
          <input type="date"
            id="exception-date"
            value="${selectedDate}">

          <button type="button"
            id="create-exception">
            Настроить дату
          </button>
        </div>

        <div id="exception-editor"></div>
      </section>
    `;

    container.innerHTML = html;
  }

  function addScheduleLesson(day) {
    if (!data.schedule[day]) {
      data.schedule[day] = [];
    }

    data.schedule[day].push({
      id: uid(),
      subject: '',
      time: '',
      room: ''
    });

    saveData();
    renderScheduleSettings();
  }

  function updateScheduleField(day, id, field, value) {
    const lessons = data.schedule[day] || [];

    const lesson = lessons.find(
      item => item.id === id
    );

    if (!lesson) return;

    lesson[field] = value;

    saveData();
  }

  function removeScheduleLesson(day, id) {
    if (!confirm('Удалить этот урок из расписания?')) {
      return;
    }

    data.schedule[day] = (data.schedule[day] || [])
      .filter(item => item.id !== id);

    saveData();

    renderScheduleSettings();
    renderHome();

    showToast('Урок удалён');
  }

  function moveScheduleLesson(day, id, direction) {
    const lessons = data.schedule[day] || [];

    const index = lessons.findIndex(
      item => item.id === id
    );

    const target = index + direction;

    if (
      index < 0 ||
      target < 0 ||
      target >= lessons.length
    ) {
      return;
    }

    [lessons[index], lessons[target]] =
      [lessons[target], lessons[index]];

    saveData();

    renderScheduleSettings();
    renderHome();
  }

  /* =========================================================
     SCHEDULE EXCEPTIONS
     ========================================================= */

  function renderExceptionEditor(date, lessons) {
    const editor = $('#exception-editor');

    if (!editor) return;

    const day = parseDate(date).getDay();

    editor.innerHTML = `
      <div class="exception-lessons">

        <h4>
          ${DAYS[day]}, ${formatDate(date)}
        </h4>

        ${lessons.map((lesson, index) => `
          <div class="schedule-lesson">
            <span class="schedule-lesson-number">
              ${index + 1}
            </span>

            <input
              data-exception-subject="${escapeHTML(lesson.id)}"
              value="${escapeHTML(lesson.subject)}"
              placeholder="Название предмета">

            <input type="time"
              data-exception-time="${escapeHTML(lesson.id)}"
              value="${escapeHTML(lesson.time)}">

            <input
              data-exception-room="${escapeHTML(lesson.id)}"
              value="${escapeHTML(lesson.room)}"
              placeholder="Кабинет">

            <button type="button"
              data-exception-remove="${escapeHTML(lesson.id)}">
              ×
            </button>
          </div>
        `).join('')}

        <div class="exception-actions">
          <button type="button" id="exception-add">
            + Урок
          </button>

          <button type="button" id="exception-save">
            Сохранить изменения
          </button>

          <button type="button" id="exception-reset">
            Вернуть обычное расписание
          </button>
        </div>
      </div>
    `;

    editor.dataset.lessons = JSON.stringify(lessons);
  }

  function openExceptionEditor(date) {
    const editor = $('#exception-editor');

    if (!editor) return;

    const day = parseDate(date).getDay();

    if (day === 0 || day === 6) {
      editor.innerHTML = '<p>Выбери будний день.</p>';
      return;
    }

    const source = data.scheduleExceptions[date]
      ? data.scheduleExceptions[date].map(normalizeLesson)
      : (data.schedule[day] || []).map(normalizeLesson);

    editingScheduleDay = date;

    renderExceptionEditor(date, source);
  }

  function saveExceptionEditor() {
    const editor = $('#exception-editor');

    if (!editor || !editingScheduleDay) return;

    const lessons = JSON.parse(
      editor.dataset.lessons || '[]'
    );

    const updated = lessons.map(lesson => ({
      ...lesson,

      subject: $(
        `[data-exception-subject="${lesson.id}"]`,
        editor
      )?.value.trim() || '',

      time: $(
        `[data-exception-time="${lesson.id}"]`,
        editor
      )?.value || '',

      room: $(
        `[data-exception-room="${lesson.id}"]`,
        editor
      )?.value.trim() || ''
    })).filter(item => item.subject);

    data.scheduleExceptions[editingScheduleDay] = updated;

    saveData();

    renderHome();
    renderCalendar();

    showToast('Расписание на дату сохранено');
  }

  function addExceptionLesson() {
    const editor = $('#exception-editor');

    if (!editor || !editingScheduleDay) return;

    const lessons = JSON.parse(
      editor.dataset.lessons || '[]'
    );

    lessons.push({
      id: uid(),
      subject: '',
      time: '',
      room: ''
    });

    renderExceptionEditor(editingScheduleDay, lessons);
  }

  function removeExceptionLesson(id) {
    const editor = $('#exception-editor');

    if (!editor || !editingScheduleDay) return;

    const lessons = JSON.parse(
      editor.dataset.lessons || '[]'
    ).filter(item => item.id !== id);

    renderExceptionEditor(editingScheduleDay, lessons);
  }

  function resetException() {
    if (!editingScheduleDay) return;

    if (!confirm('Вернуть для этой даты обычное расписание?')) {
      return;
    }

    delete data.scheduleExceptions[editingScheduleDay];

    saveData();

    const editor = $('#exception-editor');

    if (editor) {
      editor.innerHTML = '';
    }

    editingScheduleDay = null;

    renderHome();
    renderCalendar();

    showToast('Обычное расписание восстановлено');
  }

  /* =========================================================
     CALENDAR
     ========================================================= */

  function renderCalendar() {
    const grid = $('#calendar-grid');
    const title = $('#calendar-month-title');

    if (!grid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    if (title) {
      title.textContent =
        calendarDate.toLocaleDateString('ru-RU', {
          month: 'long',
          year: 'numeric'
        });
    }

    const firstDay = new Date(year, month, 1);

    const offset = (firstDay.getDay() + 6) % 7;

    const daysInMonth =
      new Date(year, month + 1, 0).getDate();

    const weekdayLabels = [
      'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'
    ];

    let html = weekdayLabels.map(day =>
      `<div class="calendar-weekday">${day}</div>`
    ).join('');

    for (let i = 0; i < offset; i++) {
      html += '<div class="calendar-day empty"></div>';
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = dateISO(
        new Date(year, month, day)
      );

      const lessons = getScheduleForDate(date);

      const homework = data.homework.filter(item =>
        item.date === date && !item.completed
      );

      html += `
        <button type="button"
          class="calendar-day ${date === todayISO() ? 'today' : ''} ${date === selectedDate ? 'selected' : ''}"
          data-calendar-date="${date}">

          <span>${day}</span>

          ${lessons.length
            ? '<i class="calendar-dot"></i>'
            : ''}

          ${homework.length
            ? '<i class="calendar-homework-dot"></i>'
            : ''}
        </button>
      `;
    }

    grid.innerHTML = html;

    renderCalendarDetails(selectedDate);
  }

  function renderCalendarDetails(date) {
    const container = $('#calendar-day-details');

    if (!container) return;

    const lessons = getScheduleForDate(date);

    const homework = data.homework.filter(item =>
      item.date === date && !item.completed
    );

    container.innerHTML = `
      <h3>
        ${getDayName(date)}, ${formatDate(date)}
      </h3>

      <div class="calendar-detail-section">
        <h4>Занятия</h4>

        ${lessons.length
          ? lessons.map((raw, index) => {
              const lesson = normalizeLesson(raw);

              return `
                <div class="calendar-detail-row">
                  <span>
                    ${index + 1}. ${escapeHTML(lesson.subject)}
                  </span>
                </div>
              `;
            }).join('')
          : '<p>Занятий нет</p>'}
      </div>

      <div class="calendar-detail-section">
        <h4>Домашние задания</h4>

        ${homework.length
          ? homework.map(item => `
              <div class="calendar-detail-row">
                <span>
                  ${escapeHTML(item.subject)}:
                  ${escapeHTML(item.text)}
                </span>
              </div>
            `).join('')
          : '<p>Нет заданий на эту дату</p>'}
      </div>
    `;
  }

  /* =========================================================
     STATISTICS
     ========================================================= */

  function getPeriodGrades() {
    if (statisticsPeriod === 'all') {
      return data.grades;
    }

    const now = new Date();

    const year = now.getFullYear();
    const month = now.getMonth();

    const start = statisticsPeriod === 'month'
      ? new Date(year, month, 1)
      : new Date(year, Math.floor(month / 3) * 3, 1);

    const end = statisticsPeriod === 'month'
      ? new Date(year, month + 1, 1)
      : new Date(year, Math.floor(month / 3) * 3 + 3, 1);

    const startISO = dateISO(start);
    const endISO = dateISO(end);

    return data.grades.filter(grade =>
      grade.date >= startISO &&
      grade.date < endISO
    );
  }

  function renderStatistics() {
    const grades = getPeriodGrades();

    const average = getAverage(grades);

    if ($('#statistics-average')) {
      $('#statistics-average').textContent =
        formatAverage(average);
    }

    if ($('#statistics-count')) {
      $('#statistics-count').textContent =
        grades.length;
    }

    const subjects = [
      ...new Set(grades.map(grade => grade.subject))
    ];

    const averages = subjects.map(subject => ({
      subject,

      average: getAverage(
        grades.filter(grade =>
          grade.subject === subject
        )
      )
    })).filter(item => item.average !== null);

    averages.sort((a, b) => b.average - a.average);

    if ($('#strongest-subject')) {
      $('#strongest-subject').textContent =
        averages[0]?.subject || '—';
    }

    if ($('#strongest-average')) {
      $('#strongest-average').textContent =
        averages.length
          ? formatAverage(averages[0].average)
          : '—';
    }

    if ($('#weakest-subject')) {
      $('#weakest-subject').textContent =
        averages.length
          ? averages[averages.length - 1].subject
          : '—';
    }

    if ($('#weakest-average')) {
      $('#weakest-average').textContent =
        averages.length
          ? formatAverage(averages[averages.length - 1].average)
          : '—';
    }

    renderPerformanceChart(grades);
    renderRecommendations(averages);
  }

  function renderPerformanceChart(grades) {
    let container = $('#performance-chart');

    if (!container) return;

    if (container.tagName === 'CANVAS') {
      const replacement = document.createElement('div');

      replacement.id = 'performance-chart';
      replacement.className = container.className;
      replacement.style.width = '100%';
      replacement.style.height = '190px';

      container.replaceWith(replacement);

      container = replacement;
    }

    if (!grades.length) {
      container.innerHTML =
        '<div class="empty-state">Пока недостаточно данных для графика</div>';

      return;
    }

    const sorted = [...grades].sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    const grouped = {};

    sorted.forEach(grade => {
      if (!grouped[grade.date]) {
        grouped[grade.date] = [];
      }

      grouped[grade.date].push(
        Number(grade.value)
      );
    });

    const points = Object.entries(grouped).map(
      ([date, values]) => ({
        date,

        average: values.reduce((a, b) => a + b, 0) /
          values.length
      })
    );

    const width = 600;
    const height = 190;
    const padding = 25;

    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const coordinates = points.map((point, index) => ({
      x: points.length === 1
        ? width / 2
        : padding + (index / (points.length - 1)) * chartWidth,

      y: padding + ((5 - point.average) / 3) * chartHeight,

      ...point
    }));

    const line = coordinates.map((point, index) =>
      `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
    ).join(' ');

    const circles = coordinates.map(point => `
      <circle cx="${point.x}"
        cy="${point.y}"
        r="4">

        <title>
          ${formatDate(point.date)}: ${point.average.toFixed(2)}
        </title>
      </circle>
    `).join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}"
        role="img"
        aria-label="График успеваемости"
        style="display:block;width:100%;height:100%;overflow:visible">

        ${[2, 3, 4, 5].map(value => {
          const y =
            padding + ((5 - value) / 3) * chartHeight;

          return `
            <line x1="${padding}"
              y1="${y}"
              x2="${width - padding}"
              y2="${y}"
              class="chart-grid-line"/>

            <text x="5"
              y="${y + 4}"
              class="chart-label">
              ${value}
            </text>
          `;
        }).join('')}

        <path d="${line}"
          class="chart-line"
          fill="none"/>

        ${circles}
      </svg>
    `;
  }

  function renderRecommendations(averages) {
    const container = $('#recommendation-list');

    if (!container) return;

    const profileType = data.profile?.type || 'universal';

    const relevant =
      PROFILE_SUBJECTS[profileType] || SUBJECTS;

    if ($('#profile-stat-name')) {
      $('#profile-stat-name').textContent =
        PROFILE_NAMES[profileType] ||
        PROFILE_NAMES.universal;
    }

    const matching = averages.filter(item =>
      relevant.includes(item.subject)
    );

    const match = averages.length
      ? Math.round(
          (matching.length / averages.length) * 100
        )
      : 0;

    if ($('#profile-match')) {
      $('#profile-match').textContent =
        `${match}%`;
    }

    const recommendations = [];

    const weak = averages.filter(
      item => item.average < 4
    );

    const strong = averages.filter(
      item => item.average >= 4.5
    );

    if (weak.length) {
      recommendations.push(
        `Обрати внимание на предмет «${weak[weak.length - 1].subject}»: сейчас средний балл ниже 4.`
      );
    }

    if (strong.length) {
      recommendations.push(
        `Сильная сторона — ${strong.map(item => item.subject).slice(0, 2).join(' и ')}. Продолжай в том же духе.`
      );
    }

    if (data.homework.some(item => !item.completed)) {
      recommendations.push(
        'Проверь список домашних заданий и сроки выполнения.'
      );
    }

    if (!recommendations.length) {
      recommendations.push(
        'Добавляй оценки и домашние задания — здесь появится анализ успеваемости.'
      );
    }

    container.innerHTML = recommendations.map(item =>
      `<div class="recommendation-item">${escapeHTML(item)}</div>`
    ).join('');
  }

  /* =========================================================
     PROFILE
     ========================================================= */

  function renderProfile() {
    const profile = data.profile;

    if (!profile) return;

    const fullName = [
      profile.firstName,
      profile.lastName
    ].filter(Boolean).join(' ');

    if ($('#profile-name')) {
      $('#profile-name').textContent = fullName;
    }

    if ($('#profile-class')) {
      $('#profile-class').textContent =
        profile.className || '—';
    }

    if ($('#profile-school')) {
      $('#profile-school').textContent =
        profile.school || 'Не указана';
    }

    if ($('#profile-year')) {
      $('#profile-year').textContent =
        profile.academicYear || '—';
    }

    if ($('#profile-type-display')) {
      $('#profile-type-display').textContent =
        PROFILE_NAMES[profile.type] ||
        PROFILE_NAMES.universal;
    }

    const initial = (
      profile.firstName || 'У'
    ).charAt(0).toUpperCase();

    if ($('#profile-avatar-large')) {
      $('#profile-avatar-large').textContent =
        initial;
    }

    if ($('#profile-avatar')) {
      $('#profile-avatar').textContent =
        initial;
    }

    if ($('#drawer-name')) {
      $('#drawer-name').textContent =
        fullName || 'Ученик';
    }

    if ($('#drawer-class')) {
      $('#drawer-class').textContent =
        profile.className || '';
    }
  }

  /* =========================================================
     BACKUP
     ========================================================= */

  function setupBackup() {
    const exportButton = $('#backup-export-button');

    if (exportButton) {
      exportButton.disabled = false;
    }
  }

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
    link.download =
      `school-os-backup-${todayISO()}.json`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast('Резервная копия создана');
  }

  function importBackup(file) {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = event => {
      try {
        const imported = JSON.parse(
          event.target.result
        );

        if (
          !imported ||
          typeof imported !== 'object' ||
          Array.isArray(imported)
        ) {
          throw new Error('Неверный формат');
        }

        if (!confirm(
          'Импортировать данные? Текущие данные будут заменены.'
        )) {
          return;
        }

        data = normalizeImportedData(imported);

        saveData();

        location.reload();

      } catch (error) {
        console.error(error);

        showToast(
          'Не удалось прочитать резервную копию'
        );
      }
    };

    reader.readAsText(file);
  }

  /* =========================================================
     SETTINGS
     ========================================================= */

  function renderSettings() {
    const checkbox = $('#settings-animations');
    const themeSelect = $('#settings-theme');

    if (checkbox) {
      checkbox.checked =
        data.settings.animations !== false;
    }

    if (themeSelect) {
      themeSelect.value =
        data.settings.theme || 'dark';
    }

    applySettings();
  }

  function clearAllData() {
    if (!confirm(
      'Удалить все данные School OS? Это действие нельзя отменить.'
    )) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);

    location.reload();
  }

  /* =========================================================
     REGISTRATION
     ========================================================= */

  function completeRegistration(event) {
    event.preventDefault();

    const firstName =
      $('#first-name')?.value.trim();

    const lastName =
      $('#last-name')?.value.trim();

    const className =
      $('#class-name')?.value.trim();

    const academicYear =
      $('#academic-year')?.value;

    const school =
      $('#school-name')?.value.trim();

    const type =
      $('#profile-type')?.value || 'universal';

    if (!firstName || !className || !academicYear) {
      showToast('Заполни обязательные поля');
      return;
    }

    data.profile = {
      firstName,
      lastName,
      className,
      academicYear,
      school,
      type
    };

    saveData();

    showApp();
  }

  function showApp() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) {
      registration.hidden = true;
      registration.classList.add('hidden');
    }

    if (app) {
      app.hidden = false;
      app.classList.remove('hidden');
    }

    applySettings();

    refreshSubjectSelectors();

    renderProfile();
    renderHome();
    renderGrades();
    renderStatistics();
    renderHomework();
    renderCalendar();

    setPage('home');

    const loader = $('#loader');

    if (loader) {
      loader.classList.add('hidden');
      loader.hidden = true;

      setTimeout(() => loader.remove(), 500);
    }
  }

  function showRegistration() {
    const registration = $('#registration-screen');
    const app = $('#app');

    if (registration) {
      registration.hidden = false;
      registration.classList.remove('hidden');
    }

    if (app) {
      app.hidden = true;
      app.classList.add('hidden');
    }

    const loader = $('#loader');

    if (loader) {
      loader.classList.add('hidden');
      loader.hidden = true;

      setTimeout(() => loader.remove(), 500);
    }
  }

  /* =========================================================
     FATAL ERROR SCREEN
     ========================================================= */

  function showFatalError(error) {
    console.error(
      'School OS initialization error:',
      error
    );

    $('#loader')?.remove();

    const app = $('#app');
    const registration = $('#registration-screen');

    if (app) {
      app.hidden = true;
      app.classList.add('hidden');
    }

    if (registration) {
      registration.hidden = true;
      registration.classList.add('hidden');
    }

    let panel = $('#schoolos-error');

    if (!panel) {
      panel = document.createElement('div');

      panel.id = 'schoolos-error';

      Object.assign(panel.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '99999',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '25px',
        background: '#090a0f',
        color: '#f3f3f8',
        fontFamily: 'Arial, sans-serif',
        overflowY: 'auto'
      });

      document.body.appendChild(panel);
    }

    panel.innerHTML = `
      <h2 style="color:#ff727f">
        Ошибка запуска School OS
      </h2>

      <p>
        Приложение не смогло запуститься.
        Текст ошибки:
      </p>

      <pre style="
        white-space:pre-wrap;
        overflow-wrap:anywhere;
        padding:15px;
        border-radius:12px;
        background:#171a24;
        color:#ffb5bd;
        font-size:12px;
      "></pre>

      <button id="schoolos-reload" style="
        margin-top:15px;
        padding:14px;
        border:0;
        border-radius:12px;
        background:#a78bfa;
        color:white;
        font-weight:bold;
      ">
        Перезагрузить
      </button>
    `;

    $('pre', panel).textContent =
      `${error?.name || 'Error'}: ${error?.message || error}\n\n${error?.stack || ''}`;

    $('#schoolos-reload', panel)?.addEventListener(
      'click',
      () => location.reload()
    );
  }

  /* =========================================================
     EVENT BINDINGS
     ========================================================= */

  function bindEvents() {
    $('#menu-button')?.addEventListener(
      'click',
      openDrawer
    );

    $('#drawer-close')?.addEventListener(
      'click',
      closeDrawer
    );

    $('#drawer-overlay')?.addEventListener(
      'click',
      closeDrawer
    );

    $$('[data-page]').forEach(button => {
      button.addEventListener('click', () => {
        setPage(button.dataset.page);
      });
    });

    $('#registration-form')?.addEventListener(
      'submit',
      completeRegistration
    );

    $('#grade-form')?.addEventListener(
      'submit',
      saveGrade
    );

    $('#homework-form')?.addEventListener(
      'submit',
      saveHomework
    );

    $('#add-grade-button')?.addEventListener(
      'click',
      () => openGradeModal()
    );

    $('#subject-add-grade')?.addEventListener(
      'click',
      () => openGradeModal()
    );

    $('#add-homework-button')?.addEventListener(
      'click',
      () => openHomeworkModal()
    );

    $('#homework-page-add')?.addEventListener(
      'click',
      () => openHomeworkModal()
    );

    $('#back-to-grades')?.addEventListener(
      'click',
      () => setPage('grades')
    );

    /* Custom subject creation */

    $('#add-subject-button')?.addEventListener(
      'click',
      () => {
        const input = $('#new-subject-name');

        if (!input) return;

        const name = input.value.trim();

        if (addCustomSubject(name)) {
          const select = $('#grade-subject');

          if (select) {
            select.value = name;
          }

          input.value = '';
        }
      }
    );

    $('#new-subject-name')?.addEventListener(
      'keydown',
      event => {
        if (event.key !== 'Enter') return;

        event.preventDefault();

        $('#add-subject-button')?.click();
      }
    );

    /* Home date selector */

    $('#today-button')?.addEventListener(
      'click',
      () => {
        selectedDate = todayISO();

        renderHome();
      }
    );

    $('#date-selector')?.addEventListener(
      'click',
      event => {
        const button =
          event.target.closest('[data-select-date]');

        if (!button) return;

        selectedDate = button.dataset.selectDate;

        renderDateSelector();
        renderSelectedDay();
      }
    );

    /* Subject navigation */

    $('#lesson-list')?.addEventListener(
      'click',
      event => {
        const button =
          event.target.closest('[data-open-subject]');

        if (button) {
          openSubject(button.dataset.openSubject);
        }
      }
    );

    $('#grades-subject-list')?.addEventListener(
      'click',
      event => {
        const button =
          event.target.closest('[data-open-subject]');

        if (button) {
          openSubject(button.dataset.openSubject);
        }
      }
    );

    /* Grade history */

    $('#grade-history')?.addEventListener(
      'click',
      event => {
        const edit =
          event.target.closest('[data-edit-grade]');

        const remove =
          event.target.closest('[data-delete-grade]');

        if (edit) {
          const grade = data.grades.find(item =>
            item.id === edit.dataset.editGrade
          );

          if (grade) {
            openGradeModal(grade);
          }
        }

        if (remove) {
          deleteGrade(remove.dataset.deleteGrade);
        }
      }
    );

    /* Global actions */

    document.addEventListener('click', event => {
      const close =
        event.target.closest('[data-close-modal]');

      if (close) {
        closeModal(close.dataset.closeModal);
      }

      const editHomework =
        event.target.closest('[data-edit-homework]');

      if (editHomework) {
        const item = data.homework.find(entry =>
          entry.id === editHomework.dataset.editHomework
        );

        if (item) {
          openHomeworkModal(item);
        }
      }

      const deleteHomeworkButton =
        event.target.closest('[data-delete-homework]');

      if (deleteHomeworkButton) {
        deleteHomework(
          deleteHomeworkButton.dataset.deleteHomework
        );
      }

      const openSubjectButton =
        event.target.closest('[data-open-subject]');

      if (
        openSubjectButton &&
        !openSubjectButton.closest('#lesson-list') &&
        !openSubjectButton.closest('#grades-subject-list')
      ) {
        openSubject(
          openSubjectButton.dataset.openSubject
        );
      }
    });

    /* Global changes */

    document.addEventListener('change', event => {
      const checkbox =
        event.target.closest('[data-toggle-homework]');

      if (checkbox) {
        toggleHomework(
          checkbox.dataset.toggleHomework,
          checkbox.checked
        );
      }

      if (event.target.id === 'settings-animations') {
        setAnimations(event.target.checked);
      }

      if (event.target.id === 'settings-theme') {
        setTheme(event.target.value);
      }

      if (event.target.id === 'import-backup') {
        importBackup(event.target.files?.[0]);
      }

      const subjectInput =
        event.target.closest('[data-lesson-subject]');

      const timeInput =
        event.target.closest('[data-lesson-time]');

      const roomInput =
        event.target.closest('[data-lesson-room]');

      if (subjectInput || timeInput || roomInput) {
        const input =
          subjectInput || timeInput || roomInput;

        const id =
          input.dataset.lessonSubject ||
          input.dataset.lessonTime ||
          input.dataset.lessonRoom;

        const day = Number(
          input.closest('[data-schedule-day]')
            ?.dataset.scheduleDay
        );

        if (!day) return;

        const field = subjectInput
          ? 'subject'
          : timeInput
            ? 'time'
            : 'room';

        updateScheduleField(
          day,
          id,
          field,
          input.value
        );

        if (field === 'subject') {
          refreshSubjectSelectors();
        }
      }
    });

    /* Schedule editor */

    $('#schedule-settings-content')?.addEventListener(
      'click',
      event => {
        const add =
          event.target.closest('[data-add-lesson]');

        const remove =
          event.target.closest('[data-remove-lesson]');

        const up =
          event.target.closest('[data-move-lesson-up]');

        const down =
          event.target.closest('[data-move-lesson-down]');

        if (add) {
          addScheduleLesson(
            Number(add.dataset.addLesson)
          );
        }

        if (remove) {
          removeScheduleLesson(
            Number(remove.dataset.day),
            remove.dataset.removeLesson
          );
        }

        if (up) {
          moveScheduleLesson(
            Number(up.dataset.day),
            up.dataset.moveLessonUp,
            -1
          );
        }

        if (down) {
          moveScheduleLesson(
            Number(down.dataset.day),
            down.dataset.moveLessonDown,
            1
          );
        }

        if (event.target.closest('#create-exception')) {
          const date = $('#exception-date')?.value;

          if (date) {
            openExceptionEditor(date);
          }
        }

        if (event.target.closest('#exception-add')) {
          addExceptionLesson();
        }

        if (event.target.closest('#exception-save')) {
          saveExceptionEditor();
        }

        if (event.target.closest('#exception-reset')) {
          resetException();
        }

        const removeException =
          event.target.closest('[data-exception-remove]');

        if (removeException) {
          removeExceptionLesson(
            removeException.dataset.exceptionRemove
          );
        }
      }
    );

    $('#save-schedule-button')?.addEventListener(
      'click',
      () => {
        saveData();

        renderHome();

        showToast('Расписание сохранено');
      }
    );

    /* Calendar navigation */

    $('#calendar-prev')?.addEventListener(
      'click',
      () => {
        calendarDate.setMonth(
          calendarDate.getMonth() - 1
        );

        renderCalendar();
      }
    );

    $('#calendar-next')?.addEventListener(
      'click',
      () => {
        calendarDate.setMonth(
          calendarDate.getMonth() + 1
        );

        renderCalendar();
      }
    );

    $('#calendar-grid')?.addEventListener(
      'click',
      event => {
        const button =
          event.target.closest('[data-calendar-date]');

        if (!button) return;

        selectedDate = button.dataset.calendarDate;

        renderCalendar();
        renderCalendarDetails(selectedDate);
      }
    );

    /* Statistics periods */

    $$('[data-period]').forEach(button => {
      button.addEventListener('click', () => {
        statisticsPeriod = button.dataset.period;

        $$('[data-period]').forEach(item => {
          item.classList.toggle(
            'active',
            item === button
          );
        });

        renderStatistics();
      });
    });

    /* Backup and profile */

    $('#backup-export-button')?.addEventListener(
      'click',
      exportBackup
    );

    $('#clear-data-button')?.addEventListener(
      'click',
      clearAllData
    );

    $('#avatar-button')?.addEventListener(
      'click',
      () => setPage('profile')
    );

    /* Keyboard */

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeDrawer();

        closeModal('grade-modal');
        closeModal('homework-modal');
      }
    });
  }

  /* =========================================================
     INITIALIZATION
     ========================================================= */

  function init() {
    try {
      loadData();

      bindEvents();

      applySettings();

      refreshSubjectSelectors();

      if (data.profile) {
        showApp();
      } else {
        showRegistration();
      }

    } catch (error) {
      showFatalError(error);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      init,
      { once: true }
    );
  } else {
    init();
  }
})();
