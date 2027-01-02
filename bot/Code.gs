const SHEET_NAME = 'Задача 2';
const EMAIL = /[\p{L}\p{N}._%+-]+@(?:[\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]{2,}/gu;

// Telegram присылает сюда каждое сообщение боту.
function doPost(e) {
  const props = PropertiesService.getScriptProperties();
  if (e.parameter.key === props.getProperty('WEBHOOK_KEY')) {
    handleUpdate(JSON.parse(e.postData.contents), props.getProperty('BOT_TOKEN'));
  }
  // HtmlService отвечает кодом 200. ContentService отдаёт редирект, и Telegram повторяет запрос.
  return HtmlService.createHtmlOutput('ok');
}

function handleUpdate(update, token) {
  const message = update.message;
  if (!message || !message.text) return;

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const emails = message.text.match(EMAIL) || [];
  try {
    const cache = CacheService.getScriptCache();
    const cacheKey = `update-${update.update_id}`;
    if (cache.get(cacheKey)) return; // повторная доставка того же сообщения

    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    // Апостроф не даёт таблице принять адрес вида +name@site.ru за формулу.
    emails.forEach((email) => sheet.appendRow([`'${email}`, new Date()]));
    cache.put(cacheKey, '1', 21600);
  } finally {
    lock.releaseLock();
  }

  callTelegram(token, 'sendMessage', {
    chat_id: message.chat.id,
    text: emails.length
      ? `Записал в таблицу: ${emails.join(', ')}`
      : 'Пришлите имейл, например name@example.com, и я добавлю его в таблицу.',
  });
}

function callTelegram(token, method, payload) {
  return UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
}

// Запустить один раз из редактора после развёртывания.
function connectBot() {
  const props = PropertiesService.getScriptProperties();
  const url = `${props.getProperty('WEB_APP_URL')}?key=${encodeURIComponent(props.getProperty('WEBHOOK_KEY'))}`;
  const response = callTelegram(props.getProperty('BOT_TOKEN'), 'setWebhook', { url });
  console.log(response.getContentText());
}
