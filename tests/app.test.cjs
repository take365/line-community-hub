const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('ローカル確認版の主要ファイルが揃っている', () => {
  for (const file of ['index.html', 'app.js', 'styles.css', 'LINE公式アカウント連携コミュニティシステム仕様書.md']) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `${file} がありません`);
  }
});

test('シードデータが主要ドメインを含んでいる', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of ['members:', 'events:', 'registrations:', 'posts:', 'inquiries:', 'notifications:']) {
    assert.match(app, new RegExp(marker));
  }
  assert.match(app, /参加申込を受け付けました/);
  assert.match(app, /問い合わせを作成/);
});

test('外部LINE認証をローカルデモに持ち込まず、差し替え境界が明示されている', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(app, /認証・LINE連携はモックです/);
  assert.match(app, /localStorage/);
  assert.doesNotMatch(app, /channel secret|access token/i);
});
