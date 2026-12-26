import { searchURL } from './data.js';

const dialog = document.querySelector('#picker');
const field = document.querySelector('#query');
const feedback = document.querySelector('#feedback');
const results = document.querySelector('#matches');
let timer;
let searchNumber = 0;
let choices = [];

export function openDialog(reason = '') {
  document.querySelector('#reason').textContent = reason;
  if (!dialog.open) dialog.showModal();
  field.focus();
}

async function search(term, number) {
  try {
    const params = new URLSearchParams({ name: term, count: 15, language: 'ru' });
    const answer = await fetch(searchURL + '?' + params, { signal: AbortSignal.timeout(9000) });
    if (!answer.ok) throw new Error('HTTP ' + answer.status);
    const data = await answer.json();
    if (number !== searchNumber) return;
    choices = (data.results || []).filter(item =>
      item.feature_code?.startsWith('PPL') && item.name && Number.isInteger(item.id)
      && Number.isFinite(item.latitude) && Number.isFinite(item.longitude)
    ).slice(0, 7).map(item => ({
      id: String(item.id),
      title: item.name,
      region: [...new Set([item.admin1, item.country].filter(Boolean))].join(', '),
      latitude: item.latitude,
      longitude: item.longitude
    }));
    results.hidden = !choices.length;
    feedback.textContent = choices.length ? 'Выберите город из списка.' : 'Город не найден. Проверьте название.';
    choices.forEach((city, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = index;
      button.textContent = [city.title, city.region].filter(Boolean).join(' · ');
      results.append(button);
    });
  } catch (error) {
    if (number !== searchNumber) return;
    console.warn('Поиск города', error);
    feedback.textContent = 'Поиск недоступен. Проверьте сеть и нажмите Enter, чтобы повторить.';
  }
}

function suggest() {
  clearTimeout(timer);
  const number = ++searchNumber;
  const term = field.value.trim();
  choices = [];
  results.hidden = true;
  results.replaceChildren();
  feedback.textContent = term ? 'Введите хотя бы две буквы.' : '';
  if (term.length < 2) return;
  if (!/\p{L}/u.test(term)) {
    feedback.textContent = 'Название города должно содержать буквы.';
    return;
  }
  feedback.textContent = 'Ищем города…';
  timer = setTimeout(() => search(term, number), 320);
}

export function setupSearch(onPick) {
  document.querySelector('#open').onclick = () => openDialog();
  document.querySelector('#close').onclick = () => dialog.close();
  field.oninput = suggest;
  dialog.onclose = () => {
    field.value = '';
    suggest();
  };
  function choose(city) {
    if (!city) return;
    if (onPick(city)) dialog.close();
    else feedback.textContent = 'Этот город уже добавлен.';
  }
  results.onclick = event => {
    const button = event.target.closest('button');
    if (button) choose(choices[button.dataset.index]);
  };
  document.querySelector('#lookup').onsubmit = event => {
    event.preventDefault();
    const matches = choices.filter(city => city.title.toLowerCase() === field.value.trim().toLowerCase());
    if (matches.length === 1) choose(matches[0]);
    else if (choices.length) feedback.textContent = 'Уточните место, выбрав строку ниже.';
    else if (!field.value.trim()) feedback.textContent = 'Сначала введите город.';
    else suggest();
  };
}
