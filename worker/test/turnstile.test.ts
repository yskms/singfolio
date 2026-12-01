/// <reference types="node" />
// Turnstile の検証（src/turnstile.ts）。模擬の fetch で、結果の分け方と、値を漏らさないことを確かめる（ネットワークには出ない）。
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createTurnstileVerifier, type TurnstileFetch } from '../src/turnstile.ts';

const SECRET = 'SECRET-KEY-VALUE';
const TOKEN = 'VIEWER-TOKEN-VALUE';

describe('createTurnstileVerifier', () => {
  let logs: string[];
  let original: typeof console.error;
  beforeEach(() => {
    logs = [];
    original = console.error;
    console.error = (...args: unknown[]) => void logs.push(args.map(String).join(' '));
  });
  afterEach(() => {
    console.error = original;
  });

  const verifierFor = (respond: () => Response | Promise<Response>, calls: Array<{ url: string; init: RequestInit }> = []) =>
    createTurnstileVerifier({
      fetch: ((url, init) => {
        calls.push({ url, init });
        return Promise.resolve(respond());
      }) satisfies TurnstileFetch,
    });
  const reply = (body: unknown, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

  it('通った: siteverify へ、秘密鍵とトークンだけをフォームで送る（IPアドレスは送らない）', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const verify = verifierFor(() => reply({ success: true, 'error-codes': [] }), calls);
    assert.deepEqual(await verify(SECRET, TOKEN), { ok: true });
    assert.equal(calls.length, 1);
    assert.equal(calls[0]!.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(calls[0]!.init.method, 'POST');
    const form = new URLSearchParams(String(calls[0]!.init.body));
    assert.deepEqual([...form.keys()].sort(), ['response', 'secret']);
    assert.equal(form.get('secret'), SECRET);
    assert.equal(form.get('response'), TOKEN);
    assert.deepEqual(logs, []);
  });

  it('視聴者の側の失敗（トークンが無効・使用済み・期限切れ）は rejected（やり直せる）', async () => {
    for (const code of ['invalid-input-response', 'timeout-or-duplicate', 'missing-input-response']) {
      const verify = verifierFor(() => reply({ success: false, 'error-codes': [code] }));
      assert.deepEqual(await verify(SECRET, TOKEN), { ok: false, reason: 'rejected' }, code);
    }
    assert.deepEqual(logs, []);
  });

  it('こちらの設定の不備・Cloudflare 側の不調は unavailable（視聴者のやり直しでは直らない）。ログには、エラー名だけを出す', async () => {
    for (const code of ['invalid-input-secret', 'missing-input-secret', 'bad-request', 'internal-error']) {
      const verify = verifierFor(() => reply({ success: false, 'error-codes': [code] }));
      assert.deepEqual(await verify(SECRET, TOKEN), { ok: false, reason: 'unavailable' }, code);
    }
    // 視聴者の失敗と設定の不備が混じっていれば、設定の不備として扱う。
    const mixed = verifierFor(() => reply({ success: false, 'error-codes': ['invalid-input-response', 'invalid-input-secret'] }));
    assert.deepEqual(await mixed(SECRET, TOKEN), { ok: false, reason: 'unavailable' });
    assert.equal(logs.length, 5);
    for (const line of logs) {
      assert.equal(line.includes(SECRET), false);
      assert.equal(line.includes(TOKEN), false);
    }
  });

  it('知らないエラー名・エラー名なしの失敗は rejected。未知の文字列はログに出さない', async () => {
    const unknown = verifierFor(() => reply({ success: false, 'error-codes': ['some-new-code-SECRET-LEAK'] }));
    assert.deepEqual(await unknown(SECRET, TOKEN), { ok: false, reason: 'rejected' });
    const none = verifierFor(() => reply({ success: false }));
    assert.deepEqual(await none(SECRET, TOKEN), { ok: false, reason: 'rejected' });
    assert.equal(logs.some((line) => line.includes('SECRET-LEAK')), false);
  });

  it('通信の失敗・5xx・読めない応答・形の違う応答は unavailable。値は出さない', async () => {
    const cases: Array<() => Response | Promise<Response>> = [
      () => reply({ success: true }, 503),
      () => reply('<html>error</html>'),
      () => reply('[]'),
      () => reply({ success: 'yes' }),
      () => reply('null'),
    ];
    for (const respond of cases) {
      assert.deepEqual(await verifierFor(respond)(SECRET, TOKEN), { ok: false, reason: 'unavailable' });
    }
    const failing = createTurnstileVerifier({ fetch: () => Promise.reject(new Error(`network down ${SECRET} ${TOKEN}`)) });
    assert.deepEqual(await failing(SECRET, TOKEN), { ok: false, reason: 'unavailable' });
    for (const line of logs) {
      assert.equal(line.includes(SECRET), false);
      assert.equal(line.includes(TOKEN), false);
    }
  });
});
