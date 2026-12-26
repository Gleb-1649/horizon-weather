import { setupSearch } from './search.js';

const stations = new Map();
const switcher = document.querySelector('#switcher');
const heading = document.querySelector('h1');
const status = document.querySelector('#status');
let selected = '';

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
}

switcher.onclick = event => {
  const id = event.target.closest('button')?.dataset.id;
  if (!stations.has(id)) return;
  selected = id;
  render();
  switcher.querySelector('[aria-pressed="true"]').focus();
};

function selectCity(city) {
  if (city.id !== 'gps' && stations.has(city.id)) return false;
  stations.set(city.id, city);
  selected = city.id;
  document.querySelector('#notice').textContent = '';
  render();
  return true;
}

setupSearch(selectCity);

render();
