import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../bot/Code.gs', import.meta.url), 'utf8');

// Сервисы Google подменены, проверяется логика самого скрипта.
function startBot() {
  const rows = [];
  const requests = [];
  const cache = new Map();
  const props = { BOT_TOKEN: 'token', WEBHOOK_KEY: 'key', WEB_APP_URL: 'https://example.com/exec' };
  const context = vm.createContext({
    console: { log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (name) => props[name] }) },
    HtmlService: { createHtmlOutput: (text) => text },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k), put: (k, v) => cache.set(k, v) }) },
    SpreadsheetApp: {
      getActive: () => ({
        getSheetByName: (name) => {
          assert.equal(name, 'Задача 2');
          return { appendRow: (row) => rows.push(row[0]) };
        },
      }),
    },
    UrlFetchApp: {
      fetch: (endpoint, options) => {
        requests.push({ endpoint, ...JSON.parse(options.payload) });
        return { getContentText: () => '{"ok":true}' };
      },
    },
  });
  vm.runInContext(code, context);
  const send = (text, { id = 1, key = 'key' } = {}) => context.doPost({
    parameter: { key },
    postData: { contents: JSON.stringify({ update_id: id, message: { chat: { id: 5 }, text } }) },
  });
  return { rows, requests, send, context };
}

test('имейл попадает в таблицу, пользователь получает ответ', () => {
  const bot = startBot();
  assert.equal(bot.send('Мой адрес: anna.k+1@mail.example.com.'), 'ok');
  assert.deepEqual(bot.rows, ["'anna.k+1@mail.example.com"]);
  assert.equal(bot.requests[0].chat_id, 5);
  assert.match(bot.requests[0].text, /Записал/);
});

test('несколько адресов и кириллический домен', () => {
  const bot = startBot();
  bot.send('a@example.com, почта@пример.рф');
  assert.deepEqual(bot.rows, ["'a@example.com", "'почта@пример.рф"]);
});

test('сообщение без имейла не пишется, бот подсказывает формат', () => {
  const bot = startBot();
  bot.send('/start');
  assert.deepEqual(bot.rows, []);
  assert.match(bot.requests[0].text, /Пришлите имейл/);
});

test('повторная доставка не создаёт дубль', () => {
  const bot = startBot();
  bot.send('a@example.com');
  bot.send('a@example.com');
  assert.equal(bot.rows.length, 1);
});

test('запрос с чужим ключом игнорируется', () => {
  const bot = startBot();
  bot.send('a@example.com', { key: 'wrong' });
  assert.deepEqual([bot.rows, bot.requests], [[], []]);
});

test('connectBot регистрирует вебхук с ключом', () => {
  const bot = startBot();
  bot.context.connectBot();
  assert.equal(bot.requests[0].endpoint, 'https://api.telegram.org/bottoken/setWebhook');
  assert.equal(bot.requests[0].url, 'https://example.com/exec?key=key');
});
