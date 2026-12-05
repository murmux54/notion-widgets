const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const habitId = '1'.repeat(32);
const habitsSource = '2'.repeat(32);
const logSource = '3'.repeat(32);
const key = 'test-only-'.repeat(4);
const properties = {
  HABITS_DATA_SOURCE_ID: habitsSource, HABIT_LOG_DATA_SOURCE_ID: logSource, WIDGET_KEY: key,
};
const context = vm.createContext({
  Utilities: { formatDate: (date, zone) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: name => properties[name] }) },
  CacheService: { getScriptCache: () => ({ get: () => 0, put() {} }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  console: { error() {} },
});
const source = fs.readFileSync(__dirname + '/Code.gs', 'utf8');
vm.runInContext(source, context);
const run = script => vm.runInContext(script, context);
run("today_ = () => '2026-12-05'; json_ = value => value");
let inserted = 0;
let patched = 0;
let logs = [];
let reads = 0;
const definition = {
  id: habitId,
  parent: { data_source_id: habitsSource },
  properties: {
    '名前': { title: [{ plain_text: 'Test habit' }] },
    '開始日': { date: { start: '2026-12-01' } },
    '状態': { select: { name: '有効' } },
    '頻度': { select: { name: '曜日指定' } },
    '対象曜日': { multi_select: [{ name: '土' }] },
  },
};
context.query_ = id => {
  reads++;
  if (id === logSource) return { results: logs, has_more: false };
  return { results: [definition], has_more: false };
};
context.notion_ = (method, path, body) => {
  if (method === 'get') return definition;
  if (method === 'post') {
    assert.equal(body.parent.data_source_id, logSource);
    assert.equal(body.properties['ログキー'].rich_text[0].text.content, habitId + ':2026-12-05');
    inserted++;
    logs = [{ id: '4'.repeat(32), properties: body.properties }];
  } else {
    patched++;
    Object.assign(logs[0].properties, body.properties);
  }
  return logs[0];
};
const request = (action, token, payload = {}) => context.doPost({
  postData: { contents: JSON.stringify({ action, token, payload }) },
});
const toggle = (done, date = '2026-12-05') => request('toggleHabit', key, { habitId, date, done });
assert.deepEqual(Object.keys(context.doGet()).sort(), ['authenticated', 'ok', 'service']);
assert.equal(request('habits', '').code, 'UNAUTHORIZED');
assert.equal(reads, 0);
assert.equal(request('habits', key).habits.length, 1);
assert.equal(toggle(true, '2026-12-04').code, 'NOT_ALLOWED');
assert.equal(toggle(true, '2026-12-06').code, 'INVALID_INPUT');
assert.equal(toggle(true).log.done, true);
assert.equal(toggle(true).changed, false);
assert.equal(inserted, 1);
assert.equal(toggle(false).log, null);
assert.equal(logs.length, 1);
assert.equal(toggle(true).log.done, true);
assert.equal(patched, 2);
logs.push(logs[0]);
assert.equal(toggle(true).code, 'DUPLICATE_LOG');
assert.equal(inserted, 1);
const html = fs.readFileSync(__dirname + '/../habit.html', 'utf8');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
console.log('Habit API and widget syntax checks passed');
