import { setupSearch, openDialog } from './search.js';
import { fetchGroup, paint } from './forecast.js';
import { read, write } from './storage.js';

const stations = new Map();
const switcher = document.querySelector('#switcher');
const heading = document.querySelector('h1');
const status = document.querySelector('#status');
let selected = '';
let weather = {};
let controller;
let updated = '';
const reload = document.querySelector('#reload');

async function loadAll() {
  controller?.abort();
  const request = new AbortController();
  controller = request;
  weather = {};
  if (!stations.size) {
    render();
    return;
  }
  render();
  const timeout = setTimeout(() => request.abort(), 12000);
  try {
    const data = await fetchGroup([...stations.values()], request.signal);
    if (controller !== request) return;
    weather = data;
    updated = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  } catch (error) {
    if (controller !== request) return;
    console.warn('Прогноз не загрузился', error);
    for (const id of stations.keys()) weather[id] = null;
  } finally {
    clearTimeout(timeout);
    if (controller === request) render();
  }
}

reload.onclick = loadAll;

function render() {
  switcher.replaceChildren();
  for (const [id, city] of stations) {
    const button = document.createElement('button');
    button.dataset.id = id;
    button.setAttribute('aria-pressed', String(selected === id));
    const repeated = [...stations.values()].some(other => other.id !== id && other.title === city.title);
    button.textContent = repeated ? city.title + ', ' + city.region : city.title;
    switcher.append(button);
  }
  const city = stations.get(selected);
  heading.textContent = city?.title || 'Погода на пять дней';
  status.textContent = city?.region || (city ? '' : 'Добавьте город, чтобы открыть прогноз.');
  document.querySelector('#drop').hidden = !city;
  reload.disabled = !city;
  const report = weather[selected];
  document.querySelector('#reading').hidden = !report;
  document.querySelector('#week').hidden = !report;
  if (!city) return;
  if (report === undefined) status.textContent = 'Получаем прогноз…';
  else if (report === null) status.textContent = 'Нет данных. Проверьте соединение и нажмите «Обновить».';
  else paint(report, updated);
}

switcher.onclick = event => {
  const id = event.target.closest('button')?.dataset.id;
  if (!stations.has(id)) return;
  selected = id;
  write(stations, selected);
  render();
  switcher.querySelector('[aria-pressed="true"]').focus();
};

function selectCity(city) {
  if (city.id !== 'gps' && stations.has(city.id)) return false;
  stations.set(city.id, city);
  selected = city.id;
  document.querySelector('#notice').textContent = '';
  write(stations, selected);
  loadAll();
  return true;
}

setupSearch(selectCity);
function locate() {
  const gps = document.querySelector('#gps');
  const notice = document.querySelector('#notice');
  const start = selected;
  gps.disabled = true;
  notice.textContent = 'Ждём разрешения на определение местоположения…';
  function failed() {
    gps.disabled = false;
    notice.textContent = 'Местоположение недоступно. Можно выбрать город вручную.';
    if (!stations.size) openDialog(notice.textContent);
  }
  if (!navigator.geolocation) return failed();
  navigator.geolocation.getCurrentPosition(position => {
    gps.disabled = false;
    notice.textContent = '';
    if (selected !== start) return;
    selectCity({
      id: 'gps', title: 'Текущее местоположение', region: '',
      latitude: +position.coords.latitude.toFixed(3),
      longitude: +position.coords.longitude.toFixed(3)
    });
  }, failed, { timeout: 10000 });
}

document.querySelector('#gps').onclick = locate;
const saved = read();
if (saved) {
  for (const city of saved.stations) stations.set(city.id, city);
  selected = stations.has(saved.selected) ? saved.selected : stations.keys().next().value || '';
}
document.querySelector('#drop').onclick = () => {
  stations.delete(selected);
  selected = stations.keys().next().value || '';
  write(stations, selected);
  loadAll();
  if (!stations.size) openDialog();
};

render();
if (!stations.size) locate();
else loadAll();
