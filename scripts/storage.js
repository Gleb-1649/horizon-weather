import { key } from './data.js';

function isCity(city) {
  return city && typeof city.id === 'string' && /^(gps|\d+)$/.test(city.id)
    && typeof city.title === 'string' && city.title.trim() && typeof city.region === 'string'
    && Number.isFinite(city.latitude) && Math.abs(city.latitude) <= 90
    && Number.isFinite(city.longitude) && Math.abs(city.longitude) <= 180;
}

export function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data === null) return null;
    if (!Array.isArray(data.stations) || !data.stations.every(isCity)
      || new Set(data.stations.map(city => city.id)).size !== data.stations.length) {
      throw new Error('Неверные данные городов');
    }
    return data;
  } catch (error) {
    console.warn('Чтение списка', error);
    document.querySelector('#disk').textContent = 'Не удалось прочитать список. Выберите место заново.';
    return null;
  }
}

export function write(stations, selected) {
  const notice = document.querySelector('#disk');
  try {
    localStorage.setItem(key, JSON.stringify({ stations: [...stations.values()], selected }));
    notice.textContent = '';
  } catch (error) {
    console.warn('Запись списка', error);
    notice.textContent = 'Не удалось запомнить города. Они доступны до закрытия страницы.';
  }
}
