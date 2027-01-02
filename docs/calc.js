export const MONTHS = {
  june: { name: 'Июнь', contacts: 92, hot: 9 },
  july: { name: 'Июль', contacts: 127, hot: 14 },
  august: { name: 'Август', contacts: 176, hot: 18 },
};

export const LAUNCH = { average: 420, peak: 690 };

export const FUNNELS = {
  warm: [100, 64, 18, 7],
  hot: [100, 82, 61, 43],
};

export const HOURS_PER_DAY = 48; // полезная работа в день при текущем (августовском) потоке
export const HOURS_PER_SHIFT = 7;
const EVENING_SHARE = 0.64;
const EVENING_HOURS = 4; // 18:30–22:30

// Трудозатраты считаем пропорционально числу контактов.
export const hoursForContacts = (contacts) =>
  (HOURS_PER_DAY * contacts) / MONTHS.august.contacts;

export function shiftLoad(hours, managers) {
  const perPerson = hours / managers;
  const load = perPerson / HOURS_PER_SHIFT;
  const status = load > 1 ? 'deficit' : load >= 0.85 ? 'balance' : 'reserve';
  return { perPerson, load, status };
}

export const managersPerShift = (hours) => Math.ceil(hours / HOURS_PER_SHIFT);

// Сколько человек должно отвечать одновременно, чтобы вечерний поток не копился.
export const eveningManagers = (hours) => (hours * EVENING_SHARE) / EVENING_HOURS;

// Отдел работает 7 дней в неделю, сотрудник выходит на shiftsPerWeek смен.
export const staffFor = (perShift, shiftsPerWeek = 5) =>
  Math.ceil((perShift * 7) / shiftsPerWeek);
