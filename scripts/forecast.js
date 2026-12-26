import { weatherURL, labels } from './data.js';

function convert({ current, daily }) {
  const values = [current.temperature_2m, current.apparent_temperature, current.weather_code];
  if (!values.every(Number.isFinite) || daily.time.length !== 5) throw new Error('Пустой прогноз');
  const days = daily.time.map((date, index) => {
    const low = daily.temperature_2m_min[index];
    const high = daily.temperature_2m_max[index];
    const code = daily.weather_code[index];
    if (![low, high, code].every(Number.isFinite) || !Number.isFinite(Date.parse(date))) {
      throw new Error('Пропущены данные за день');
    }
    return { date, low, high, title: labels[code] || 'Нет описания', rain: daily.precipitation_sum?.[index] };
  });
  return {
    degrees: Math.round(current.temperature_2m),
    feels: Math.round(current.apparent_temperature),
    title: labels[current.weather_code] || 'Нет описания',
    days
  };
}

export async function fetchGroup(cities, signal) {
  // У Open-Meteo координаты нескольких мест можно передать в одном запросе.
  const query = new URLSearchParams({
    latitude: cities.map(city => city.latitude).join(','),
    longitude: cities.map(city => city.longitude).join(','),
    current: 'temperature_2m,apparent_temperature,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code',
    forecast_days: 5,
    timezone: 'auto'
  });
  const reply = await fetch(weatherURL + '?' + query, { signal, cache: 'no-store' });
  if (!reply.ok) throw new Error('HTTP ' + reply.status);
  const json = await reply.json();
  const group = Array.isArray(json) ? json : [json];
  if (group.length !== cities.length) throw new Error('Количество мест не совпало');
  const weather = {};
  cities.forEach(({ id }, index) => {
    try {
      weather[id] = convert(group[index]);
    } catch (error) {
      console.warn('Неполный ответ для одного места', error);
      weather[id] = null;
    }
  });
  return weather;
}

export function paint(report, time) {
  document.querySelector('#temp').textContent = report.degrees + '°';
  document.querySelector('#sky').textContent = report.title;
  document.querySelector('#extra').textContent = 'Ощущается как ' + report.feels + ' °C · Обновлено в ' + time;
  const strip = document.querySelector('#strip');
  strip.replaceChildren();
  report.days.forEach((day, index) => {
    const item = document.querySelector('#day').content.cloneNode(true);
    const date = new Date(day.date + 'T12:00:00');
    item.querySelector('h3').textContent = index === 0 ? 'Сегодня' :
      date.toLocaleDateString('ru', { weekday: 'short', day: 'numeric', month: 'short' });
    item.querySelector('.label').textContent = day.title;
    const min = Math.round(day.low);
    const max = Math.round(day.high);
    item.querySelector('.range').textContent = 'от ' + min + ' до ' + max + ' °C';
    item.querySelector('.rain').textContent = Number.isFinite(day.rain) ? 'Осадки ' + day.rain + ' мм' : 'Осадки —';
    strip.append(item);
  });
}
