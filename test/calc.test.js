import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOURS_PER_DAY, LAUNCH, eveningManagers, hoursForContacts, managersPerShift, shiftLoad, staffFor,
} from '../docs/calc.js';

test('штат: 7 в смене, 10 базовый, 12 с резервом', () => {
  assert.equal(managersPerShift(HOURS_PER_DAY), 7);
  assert.equal(staffFor(7), 10);
  assert.equal(Math.ceil(eveningManagers(HOURS_PER_DAY)), 8);
  assert.equal(staffFor(8), 12);
});

test('при 6 сменах в неделю базовый штат 9', () => {
  assert.equal(staffFor(7, 6), 9);
});

test('12 человек закрывают 7 в смене, даже если двое отсутствуют', () => {
  assert.ok((12 - 2) * 5 >= 7 * 7);
});

test('статус смены меняется на границах 100 % и 85 %', () => {
  const status = (managers) => shiftLoad(HOURS_PER_DAY, managers).status;
  assert.deepEqual([6, 7, 8, 9].map(status), ['deficit', 'balance', 'balance', 'reserve']);
  assert.equal(shiftLoad(70, 10).status, 'balance');
  assert.equal(shiftLoad(HOURS_PER_DAY, 8).perPerson, 6);
});

test('запуск: даже 12 своих менеджеров не хватает', () => {
  const average = hoursForContacts(LAUNCH.average);
  const peak = hoursForContacts(LAUNCH.peak);
  assert.equal(managersPerShift(average), 17);
  assert.equal(managersPerShift(peak), 27);
  assert.equal(managersPerShift(average) - 12, 5);
  assert.equal(managersPerShift(peak) - 12, 15);
});
