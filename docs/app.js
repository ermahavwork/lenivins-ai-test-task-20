import {
  FUNNELS, LAUNCH, MONTHS, eveningManagers, hoursForContacts, shiftLoad, staffFor,
} from './calc.js';

const $ = (id) => document.getElementById(id);
const format = (value, digits = 0) =>
  value.toLocaleString('ru-RU', { maximumFractionDigits: digits });
const selected = (name) => document.querySelector(`input[name="${name}"]:checked`).value;

function renderDay() {
  // 48 получасовых столбиков, вечернее окно 18:30–22:30 занимает 8 из них.
  $('day-bars').innerHTML = Array.from({ length: 48 }, (_, i) => {
    const evening = i >= 37 && i < 45;
    const share = evening ? 64 / 8 : 36 / 40;
    return `<i class="${evening ? 'evening' : ''}" style="height:${(share / 8) * 100}%"></i>`;
  }).join('');
}

function growthNote(key, field) {
  const keys = Object.keys(MONTHS);
  const previous = MONTHS[keys[keys.indexOf(key) - 1]];
  if (!previous) return 'начало периода';
  const growth = (MONTHS[key][field] / previous[field] - 1) * 100;
  return `+${format(growth)} % к предыдущему месяцу`;
}

function renderPeriod() {
  const key = selected('period');
  const { contacts, hot } = MONTHS[key];
  $('kpi-contacts').textContent = contacts;
  $('kpi-contacts-note').textContent = growthNote(key, 'contacts');
  $('kpi-hot').textContent = hot;
  $('kpi-hot-note').textContent = growthNote(key, 'hot');
  $('kpi-ratio').textContent = format(contacts / hot, 1);
  $('kpi-hours').textContent = `${format(hoursForContacts(contacts))} ч`;
  $('kpi-hours-note').textContent = key === 'august' ? 'по исходным данным' : 'оценка по числу контактов';

  const rows = [
    ...Object.entries(MONTHS).map(([id, month]) => [month.name, month.contacts, id === key ? 'on' : '']),
    ['Запуск', LAUNCH.average, 'launch'],
    ['Пик запуска', LAUNCH.peak, 'launch'],
  ];
  $('flow-chart').innerHTML = rows.map(([name, value, style]) => `
    <div class="bar ${style}"><span>${name}</span><div class="track"><i style="width:${(value / LAUNCH.peak) * 100}%"></i></div><b>${value}</b></div>`).join('');
}

const STAGES = ['Обратились', 'Начали диалог', 'Оформили заказ или внесли деньги', 'Полностью оплатили за 14 дней'];
const FUNNEL_NOTES = {
  warm: 'Больше всего тёплых контактов теряется между диалогом и заказом: из 64 остаются 18.',
  hot: 'Из 100 горячих заявок полностью оплачивают 43, из 100 тёплых контактов 7. Поэтому горячие заявки менеджер берёт первыми.',
};

function renderFunnel() {
  const key = selected('funnel');
  const values = FUNNELS[key];
  $('funnel-chart').innerHTML = values.map((value, i) => `
    <li><span>${STAGES[i]}</span><div class="track"><i style="width:${value}%"></i></div><b>${value}</b>
    <small>${i ? `${format((value / values[i - 1]) * 100)} % от прошлого этапа` : ''}</small></li>`).join('');
  $('funnel-note').textContent = FUNNEL_NOTES[key];
}

const STATUS = { deficit: 'Дефицит', balance: 'Баланс', reserve: 'Резерв' };
const CHART_HOURS = 14; // верх шкалы, норма 7 ч проходит посередине

function renderShift() {
  const contacts = Number(selected('day'));
  const managers = Number($('managers').value);
  const hours = hoursForContacts(contacts);
  const { perPerson, load, status } = shiftLoad(hours, managers);
  const evening = eveningManagers(hours);

  $('managers-out').textContent = managers;
  $('day-note').textContent = `${contacts} контактов в день, это около ${format(hours)} ч полезной работы.`;
  $('result').dataset.status = status;
  $('status').textContent = `${STATUS[status]}: загрузка ${format(load * 100)} %`;
  $('per-person').textContent = `${format(perPerson, 1)} ч`;
  $('columns').innerHTML = `<i style="height:${Math.min(perPerson / CHART_HOURS, 1) * 100}%"></i>`.repeat(managers);
  $('evening').textContent = managers >= evening
    ? `Вечером людей хватает: одновременно нужно ${format(evening, 1)}, в смене ${managers}.`
    : `Вечером копится очередь: одновременно нужно ${format(evening, 1)}, в смене ${managers}.`;
  $('staff').textContent = contacts === MONTHS.august.contacts
    ? `Чтобы держать такую смену каждый день при графике 5/2, нужен штат ${staffFor(managers)}.`
    : 'Такая смена нужна только на дни запуска, постоянный штат под неё не набираем.';
}

$('period').addEventListener('change', renderPeriod);
$('funnel').addEventListener('change', renderFunnel);
$('day').addEventListener('change', renderShift);
$('managers').addEventListener('input', renderShift);

const plan = $('plan');
document.querySelectorAll('[data-open-plan]').forEach((button) =>
  button.addEventListener('click', () => plan.showModal()));
plan.addEventListener('click', (event) => {
  if (event.target === plan) plan.close(); // клик по фону вокруг окна
});

renderDay();
renderPeriod();
renderFunnel();
renderShift();
