'use strict';

/* =========================================================
 * Лабораторна робота №4. Робота з JavaScript
 * Варіант 6
 * ========================================================= */

const VARIANT = 6;
const COMMENTS_URL = `https://jsonplaceholder.typicode.com/posts/${VARIANT}/comments`;
const MODAL_DELAY_MS = 60 * 1000; // 1 хвилина
const DAY_START_HOUR = 7;         // денна тема з 07:00
const DAY_END_HOUR = 21;          // до 21:00

/* ---------------------------------------------------------
 * 1. Зберігання даних у браузері (localStorage)
 * --------------------------------------------------------- */

/** Збирає всю доступну інформацію про ОС та браузер. */
function collectSystemInfo() {
  const nav = window.navigator;
  const info = {
    userAgent: nav.userAgent,
    platform: nav.platform,
    os: detectOS(nav.userAgent),
    browser: detectBrowser(nav.userAgent),
    language: nav.language,
    languages: (nav.languages || []).join(', '),
    cookieEnabled: nav.cookieEnabled,
    onLine: nav.onLine,
    hardwareConcurrency: nav.hardwareConcurrency ?? 'невідомо',
    deviceMemory: nav.deviceMemory !== undefined ? `${nav.deviceMemory} ГБ` : 'невідомо',
    maxTouchPoints: nav.maxTouchPoints,
    screenResolution: `${screen.width}×${screen.height}`,
    windowSize: `${window.innerWidth}×${window.innerHeight}`,
    colorDepth: `${screen.colorDepth} біт`,
    pixelRatio: window.devicePixelRatio,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    visitTime: new Date().toLocaleString('uk-UA'),
  };
  return info;
}

/** Спрощене визначення ОС за рядком User-Agent. */
function detectOS(ua) {
  if (/windows nt/i.test(ua)) return 'Windows';
  if (/android/i.test(ua)) return 'Android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS';
  if (/mac os x/i.test(ua)) return 'macOS';
  if (/cros/i.test(ua)) return 'ChromeOS';
  if (/linux/i.test(ua)) return 'Linux';
  return 'Невідома ОС';
}

/** Спрощене визначення браузера за рядком User-Agent (порядок перевірок важливий). */
function detectBrowser(ua) {
  const rules = [
    ['Edge', /edg\/([\d.]+)/i],
    ['Opera', /opr\/([\d.]+)/i],
    ['Firefox', /firefox\/([\d.]+)/i],
    ['Chrome', /chrome\/([\d.]+)/i],
    ['Safari', /version\/([\d.]+).*safari/i],
  ];
  for (const [name, regex] of rules) {
    const match = ua.match(regex);
    if (match) return `${name} ${match[1]}`;
  }
  return 'Невідомий браузер';
}

/** Зберігає кожне поле в localStorage окремим ключем + весь об'єкт як JSON. */
function saveSystemInfo(info) {
  try {
    for (const [key, value] of Object.entries(info)) {
      localStorage.setItem(key, String(value));
    }
    localStorage.setItem('systemInfo', JSON.stringify(info));
  } catch (error) {
    console.error('Не вдалося записати в localStorage:', error);
  }
}

/** Виводить у футер усі пари ключ/значення, які зараз є у localStorage. */
function renderLocalStorage() {
  const tbody = document.getElementById('system-info-body');
  tbody.innerHTML = '';

  if (localStorage.length === 0) {
    tbody.innerHTML = '<tr><td colspan="2">localStorage порожній</td></tr>';
    return;
  }

  // Порядок ключів у localStorage не гарантований, тому спершу виводимо
  // поля в порядку збору (з JSON-копії), а потім усі інші наявні ключі
  const savedOrder = Object.keys(JSON.parse(localStorage.getItem('systemInfo') || '{}'));
  const allKeys = [];
  for (let i = 0; i < localStorage.length; i++) {
    allKeys.push(localStorage.key(i));
  }
  const keys = [
    ...savedOrder.filter((key) => allKeys.includes(key)),
    ...allKeys.filter((key) => !savedOrder.includes(key)).sort(),
  ];

  for (const key of keys) {
    if (key === 'systemInfo') continue; // JSON-копія дублює ті самі дані

    const row = document.createElement('tr');
    const keyCell = document.createElement('td');
    const valueCell = document.createElement('td');
    keyCell.textContent = key;
    valueCell.textContent = localStorage.getItem(key);
    row.append(keyCell, valueCell);
    tbody.appendChild(row);
  }
}

/* ---------------------------------------------------------
 * 2. Відображення динамічного вмісту, отриманого із сервера
 * --------------------------------------------------------- */

async function loadReviews() {
  const status = document.getElementById('reviews-status');
  const list = document.getElementById('reviews-list');

  try {
    const response = await fetch(COMMENTS_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const comments = await response.json();

    // Коментарі виводяться в тому порядку, в якому їх повернув сервер
    comments.forEach((comment) => list.appendChild(createReviewCard(comment)));
    status.textContent = `Отримано відгуків: ${comments.length}`;
  } catch (error) {
    console.error('Помилка завантаження відгуків:', error);
    status.textContent = 'Не вдалося завантажити відгуки. Спробуйте пізніше.';
    status.classList.add('error');
  }
}

/** Створює картку відгуку. textContent захищає від XSS у даних із сервера. */
function createReviewCard({ id, name, email, body }) {
  const item = document.createElement('li');
  item.className = 'review';

  const title = document.createElement('h3');
  title.textContent = name;

  const author = document.createElement('a');
  author.className = 'review__author';
  author.href = `mailto:${email}`;
  author.textContent = email;

  const text = document.createElement('p');
  text.textContent = body;

  const number = document.createElement('span');
  number.className = 'review__id';
  number.textContent = `#${id}`;

  item.append(number, title, author, text);
  return item;
}

/* ---------------------------------------------------------
 * 3. Модальне вікно з формою зворотного зв'язку
 * --------------------------------------------------------- */

const modal = document.getElementById('feedback-modal');

function openModal() {
  modal.hidden = false;
  document.body.classList.add('no-scroll');
  modal.querySelector('input[name="name"]').focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove('no-scroll');
  // Запам'ятовуємо, що користувач уже бачив форму в цій сесії
  sessionStorage.setItem('feedbackShown', 'true');
}

function initModal() {
  modal.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeModal));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });

  document.getElementById('open-feedback').addEventListener('click', openModal);

  // Автоматичний показ через 1 хвилину перебування на сайті (один раз за сесію)
  if (sessionStorage.getItem('feedbackShown') !== 'true') {
    setTimeout(() => {
      if (modal.hidden) openModal();
    }, MODAL_DELAY_MS);
  }

  // Надсилання форми на Formspree через Fetch API (без перезавантаження сторінки)
  const form = document.getElementById('feedback-form');
  const formStatus = document.getElementById('form-status');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formStatus.className = 'form-status';
    formStatus.textContent = 'Надсилання…';

    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });

      if (response.ok) {
        formStatus.textContent = 'Дякую! Повідомлення надіслано.';
        formStatus.classList.add('success');
        form.reset();
        setTimeout(closeModal, 2000);
      } else {
        const data = await response.json().catch(() => ({}));
        const message = data.errors ? data.errors.map((e) => e.message).join(', ') : `HTTP ${response.status}`;
        throw new Error(message);
      }
    } catch (error) {
      formStatus.textContent = `Помилка надсилання: ${error.message}`;
      formStatus.classList.add('error');
    }
  });
}

/* ---------------------------------------------------------
 * 4. Перехід на нічний / денний режим
 * --------------------------------------------------------- */

/** Повертає тему за поточним часом: 07:00–21:00 — денна, інакше — нічна. */
function getThemeByTime(date = new Date()) {
  const hours = date.getHours();
  return hours >= DAY_START_HOUR && hours < DAY_END_HOUR ? 'light' : 'dark';
}

function applyTheme(theme) {
  document.body.classList.toggle('dark-mode', theme === 'dark');

  const button = document.getElementById('theme-toggle');
  const isDark = theme === 'dark';
  button.querySelector('.theme-toggle__icon').textContent = isDark ? '☀️' : '🌙';
  button.querySelector('.theme-toggle__text').textContent = isDark ? 'Денна тема' : 'Нічна тема';
}

function initTheme() {
  const info = document.getElementById('theme-info');
  let theme = getThemeByTime();
  let manual = false;

  const updateInfo = () => {
    const time = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    const name = theme === 'dark' ? 'нічна' : 'денна';
    info.textContent = manual
      ? `Тема: ${name} (обрано вручну)`
      : `Тема: ${name} (автоматично, зараз ${time})`;
  };

  applyTheme(theme);
  updateInfo();

  document.getElementById('theme-toggle').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    manual = true;
    applyTheme(theme);
    updateInfo();
  });

  // Щохвилини перевіряємо час: якщо користувач не обирав тему вручну —
  // тема автоматично зміниться о 07:00 та о 21:00
  setInterval(() => {
    if (manual) return;
    const autoTheme = getThemeByTime();
    if (autoTheme !== theme) {
      theme = autoTheme;
      applyTheme(theme);
    }
    updateInfo();
  }, 60 * 1000);
}

/* ---------------------------------------------------------
 * Ініціалізація
 * --------------------------------------------------------- */

initTheme();
saveSystemInfo(collectSystemInfo());
renderLocalStorage();
loadReviews();
initModal();
