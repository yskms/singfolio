// Requests のHTTPのテスト。`npm test` で実行する。偽の `fetch` で動かすので、実際のサーバーには通信しない
// （応答の形は docs/singfolio-publishing-backend.md §8「Requests（7.6）」と worker/src/requests.ts による）。
/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ApiFetchLike } from './apiClient.ts';
import { AuthError } from './authError.ts';
import { createRequestRepository } from './requestRepository.ts';

type Init = Parameters<ApiFetchLike>[1];

function fakeFetch(respond: (url: string, init: Init) => ReturnType<ApiFetchLike> | Error) {
  const calls: { url: string; init: Init }[] = [];
  const fetchImpl: ApiFetchLike = async (url, init) => {
    calls.push({ url, init });
    const result = respond(url, init);
    if (result instanceof Error) throw result;
    return result;
  };
  return { fetchImpl, calls };
}

const reply = (status: number, body: unknown = {}) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body });

const SESSION = 'S'.repeat(43);
const item = (overrides: Record<string, unknown> = {}) => ({
  id: 'r-1',
  songId: 's-1',
  title: 'Blue Hour',
  artist: 'Aoi Lane',
  nickname: 'fox:red',
  createdAt: 1_700_000_000_000,
  ...overrides,
});

async function rejectsAuth(promise: Promise<unknown>, code: string): Promise<void> {
  await assert.rejects(promise, (error) => error instanceof AuthError && error.code === code);
}

describe('requestRepository', () => {
  it('list: GET /me/requests に、セッションを Bearer で付けて送る（Cookie は送らない）。許可リストの項目だけで返す', async () => {
    const { fetchImpl, calls } = fakeFetch(() => reply(200, { requests: [{ ...item(), extra: 'x', ip: '1.2.3.4' }] }));
    const result = await createRequestRepository(fetchImpl).list(SESSION);
    assert.deepEqual(result, [item()]);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]!.url, 'https://singfolio.app/me/requests');
    assert.equal(calls[0]!.init.method, 'GET');
    assert.equal(calls[0]!.init.headers.Authorization, `Bearer ${SESSION}`);
    assert.equal(calls[0]!.init.credentials, 'omit');
    assert.equal(calls[0]!.init.body, undefined);
  });

  it('list: 空の受信箱は空の配列', async () => {
    const { fetchImpl } = fakeFetch(() => reply(200, { requests: [] }));
    assert.deepEqual(await createRequestRepository(fetchImpl).list(SESSION), []);
  });

  it('list: 形が違えば（配列でない・1件でも項目が違う）応答の不備', async () => {
    for (const body of [
      {},
      { requests: {} },
      { requests: [item(), 5] },
      { requests: [item({ id: '' })] },
      { requests: [item({ songId: 1 })] },
      { requests: [item({ nickname: null })] },
      { requests: [item({ createdAt: 1.5 })] },
      { requests: [item({ createdAt: -1 })] },
      [],
    ]) {
      const { fetchImpl } = fakeFetch(() => reply(200, body));
      await rejectsAuth(createRequestRepository(fetchImpl).list(SESSION), 'invalid-response');
    }
  });

  it('失敗の分類は、apiClient のとおり（401: unauthorized、429・5xx: unavailable、通信の失敗: network、その他の4xx: invalid-request）', async () => {
    const cases: Array<[number | Error, string]> = [
      [401, 'unauthorized'],
      [429, 'unavailable'],
      [503, 'unavailable'],
      [400, 'invalid-request'],
      [new Error('offline'), 'network'],
    ];
    for (const [status, code] of cases) {
      const { fetchImpl } = fakeFetch(() => (status instanceof Error ? status : reply(status)));
      await rejectsAuth(createRequestRepository(fetchImpl).list(SESSION), code);
    }
  });

  it('remove: POST /me/requests/delete に {id} を送り、消した件数を返す', async () => {
    const { fetchImpl, calls } = fakeFetch(() => reply(200, { deleted: 1 }));
    assert.equal(await createRequestRepository(fetchImpl).remove(SESSION, 'r-1'), 1);
    assert.equal(calls[0]!.url, 'https://singfolio.app/me/requests/delete');
    assert.equal(calls[0]!.init.method, 'POST');
    assert.deepEqual(JSON.parse(calls[0]!.init.body as string), { id: 'r-1' });
    assert.equal(calls[0]!.init.headers.Authorization, `Bearer ${SESSION}`);
  });

  it('removeSong: {songId, before} を送る。0件も成功', async () => {
    const { fetchImpl, calls } = fakeFetch(() => reply(200, { deleted: 0 }));
    assert.equal(await createRequestRepository(fetchImpl).removeSong(SESSION, 's-1', 1700000000000), 0);
    assert.deepEqual(JSON.parse(calls[0]!.init.body as string), { songId: 's-1', before: 1700000000000 });
  });

  it('削除の応答が読めなければ、応答の不備', async () => {
    for (const body of [{}, { deleted: '1' }, { deleted: -1 }, { deleted: 1.5 }, []]) {
      const { fetchImpl } = fakeFetch(() => reply(200, body));
      await rejectsAuth(createRequestRepository(fetchImpl).remove(SESSION, 'r-1'), 'invalid-response');
    }
  });

  it('エラーの message に、セッション・ニックネーム・曲名を載せない', async () => {
    const { fetchImpl } = fakeFetch(() => new Error(`down ${SESSION} Hana`));
    try {
      await createRequestRepository(fetchImpl).list(SESSION);
      assert.fail('投げるはず');
    } catch (error) {
      assert.ok(error instanceof AuthError);
      assert.equal(error.message.includes(SESSION), false);
      assert.equal(error.message.includes('Hana'), false);
    }
  });
});
