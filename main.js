'use strict';

// Единственное место с настройками. Каждый год ничего менять не нужно:
// следующий день рождения и возраст считаются автоматически.
const BIRTHDAY = {
  year: 1991,
  month: 2, // февраль (1–12)
  day: 25,
  utcOffsetHours: 2, // полночь по Калининграду (UTC+2, без перехода на летнее время)
};

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const UNITS = [
  { key: 'days', ms: DAY, forms: { one: 'День', few: 'Дня', many: 'Дней' } },
  { key: 'hours', ms: HOUR, forms: { one: 'Час', few: 'Часа', many: 'Часов' } },
  { key: 'minutes', ms: MINUTE, forms: { one: 'Минуту', few: 'Минуты', many: 'Минут' } },
  { key: 'seconds', ms: SECOND, forms: { one: 'Секунду', few: 'Секунды', many: 'Секунд' } },
];

const pluralRules = new Intl.PluralRules('ru');

function plural(n, forms) {
  return forms[pluralRules.select(n)] || forms.many;
}

/** Момент начала дня рождения в указанном году (timestamp, мс). */
function birthdayStart(year) {
  const { month, day, utcOffsetHours } = BIRTHDAY;
  return Date.UTC(year, month - 1, day) - utcOffsetHours * HOUR;
}

/**
 * Что показывать сейчас: отсчёт до ближайшего дня рождения
 * или поздравление, если день рождения идёт прямо сейчас (сутки по калининградскому времени).
 */
function getState(now) {
  // Год по часовому поясу именинницы
  const year = new Date(now + BIRTHDAY.utcOffsetHours * HOUR).getUTCFullYear();
  const start = birthdayStart(year);

  if (now < start) {
    return { party: false, age: year - BIRTHDAY.year, target: start };
  }
  if (now < start + DAY) {
    return { party: true, age: year - BIRTHDAY.year };
  }
  return { party: false, age: year + 1 - BIRTHDAY.year, target: birthdayStart(year + 1) };
}

function splitDuration(ms) {
  const parts = {};
  for (const unit of UNITS) {
    parts[unit.key] = Math.floor(ms / unit.ms);
    ms %= unit.ms;
  }
  return parts;
}

const pad2 = (n) => String(n).padStart(2, '0');

function formatForCopy(parts) {
  const chunks = UNITS.map(({ key, forms }) => {
    const value = key === 'days' ? parts[key] : pad2(parts[key]);
    return `${value} ${plural(parts[key], forms)}`;
  });
  const last = chunks.pop();
  return `${chunks.join(' ')} и ${last}`;
}

function init() {
  const els = {
    title: document.getElementById('countdownTitle'),
    countdown: document.getElementById('countdown'),
    party: document.getElementById('partyMessage'),
    copyBtn: document.getElementById('copyText'),
  };
  const cells = UNITS.map((unit) => ({
    ...unit,
    value: els.countdown.querySelector(`[data-unit="${unit.key}"] .countdown-time`),
    label: els.countdown.querySelector(`[data-unit="${unit.key}"] .countdown-text`),
  }));

  let parts = null;

  function render() {
    const now = Date.now();
    const state = getState(now);

    document.title = state.party ? `🎉 Гале ${state.age}!` : `⏳ Гале скоро ${state.age}`;
    els.title.textContent = state.party ? `Гале ёбнуло ${state.age}` : `Гале ёбнет ${state.age} через:`;
    els.countdown.hidden = state.party;
    els.copyBtn.hidden = state.party;
    els.party.hidden = !state.party;

    if (state.party) {
      parts = null;
      return;
    }

    parts = splitDuration(state.target - now);
    for (const cell of cells) {
      const n = parts[cell.key];
      cell.value.textContent = cell.key === 'days' ? n : pad2(n);
      cell.label.textContent = plural(n, cell.forms);
    }
  }

  els.copyBtn.addEventListener('click', async () => {
    if (!parts) return;
    const original = els.copyBtn.textContent;
    try {
      await navigator.clipboard.writeText(formatForCopy(parts));
      els.copyBtn.textContent = 'Скопировано!';
    } catch (err) {
      console.error('Не удалось скопировать:', err);
      els.copyBtn.textContent = 'Не получилось 😢';
    }
    setTimeout(() => { els.copyBtn.textContent = original; }, 1500);
  });

  render();
  // Синхронизируемся с началом секунды, чтобы цифры менялись ровно
  setTimeout(() => {
    render();
    setInterval(render, SECOND);
  }, SECOND - (Date.now() % SECOND));
}

document.addEventListener('DOMContentLoaded', init);
