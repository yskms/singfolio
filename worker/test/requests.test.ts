/// <reference types="node" />
// Requests（POST /requests・GET /me/requests・POST /me/requests/delete）を、ローカルD1・ローカルR2・模擬の Turnstile で確かめる。
// 視聴者の受付の順序（形 → Turnstile → R2 → D1）、サーバーの値（曲名・アーティスト）を使うこと、上限、受付を閉じる条件、
// 所有者だけが読み・消せること、アカウントの削除で消えることを見る。ネットワークには出ない。
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { deleteUserAccount } from '../src/account.ts';
import worker from '../src/index.ts';
import { resolveIdentity } from '../src/identity.ts';
import { handleCreateRequest, REQUEST_LIMITS, requestsSiteKey } from '../src/requests.ts';
import { createSession } from '../src/session.ts';
import type { TurnstileResult, TurnstileVerifier } from '../src/turnstile.ts';
import { openLocalDatabase, type LocalDatabase } from './localDatabase.ts';

const NOW = 1_800_000_000_000;
const ID_1 = '11111111-1111-4111-8111-111111111111';
const ID_2 = '22222222-2222-4222-8222-222222222222';
const ID_UNKNOWN = '99999999-9999-4999-8999-999999999999';

interface RequestRow {
  id: string;
  user_id: string;
  song_id: string;
  song_title: string;
  song_artist: string;
  nickname: string;
  created_at: number;
}

describe('Requests', () => {
  let local: LocalDatabase;
  let db: D1Database;
  let bucket: R2Bucket;
  let env: Env;
  before(async () => {
    local = await openLocalDatabase();
    db = local.db;
    bucket = local.env.SNAPSHOTS;
    env = { DB: db, SNAPSHOTS: bucket, TURNSTILE_SITE_KEY: 'site-key', TURNSTILE_SECRET_KEY: 'secret-key' } as unknown as Env;
  });
  after(async () => {
    await local.dispose();
  });

  // 模擬の Turnstile。呼ばれた回数と、渡された値を記録する。
  let verifyCalls: Array<{ secret: string; token: string }>;
  let verifyResult: TurnstileResult;
  const verify: TurnstileVerifier = (secret, token) => {
    verifyCalls.push({ secret, token });
    return Promise.resolve(verifyResult);
  };
  const reset = () => {
    verifyCalls = [];
    verifyResult = { ok: true };
  };
  reset();

  let counter = 0;
  // テストごとに別のアカウント・別の username。公開中（Publish 済み）にする。`publish: false` なら、username だけ（非公開）。
  const newAccount = async ({ publish = true, songs = [song(ID_1, 'Blue Hour', 'Aoi Lane'), song(ID_2, 'さくら', 'Aoi Lane')] } = {}) => {
    const n = counter++;
    const { identityId, userId } = await resolveIdentity(db, 'apple', `requests-test-${n}`, NOW);
    const token = (await createSession(db, identityId, NOW))!;
    const username = `req_user_${n}`;
    await db.prepare('INSERT INTO profiles (user_id, username, created_at) VALUES (?, ?, ?)').bind(userId, username, NOW).run();
    if (publish) {
      const response = await ownerCall('/me/publish', token, {
        baseVersion: 0,
        profile: { displayName: 'Yu', bio: '' },
        songs,
      });
      assert.equal(response.status, 200);
    }
    return { userId, token, username };
  };
  const song = (id: string, title: string, artist: string, sortOrder = 0) => ({ id, title, artist, publicTags: [], sortOrder });

  const ownerCall = (path: string, token: string | null, payload?: unknown, method = 'POST') =>
    worker.fetch(
      new Request(`https://singfolio.app${path}`, {
        method,
        headers: {
          ...(token === null ? {} : { authorization: `Bearer ${token}` }),
          ...(payload === undefined ? {} : { 'content-type': 'application/json' }),
        },
        ...(payload === undefined ? {} : { body: typeof payload === 'string' ? payload : JSON.stringify(payload) }),
      }),
      env,
    );
  const viewer = (payload: unknown, testEnv: Env = env, method = 'POST') =>
    handleCreateRequest(
      new Request('https://singfolio.app/requests', {
        method,
        headers: { 'content-type': 'application/json' },
        ...(method === 'GET' ? {} : { body: typeof payload === 'string' ? payload : JSON.stringify(payload) }),
      }),
      testEnv,
      NOW,
      verify,
    );
  const rows = (userId: string) =>
    db
      .prepare('SELECT id, user_id, song_id, song_title, song_artist, nickname, created_at FROM requests WHERE user_id = ? ORDER BY created_at, id')
      .bind(userId)
      .all<RequestRow>()
      .then((result) => result.results);
  const valid = (username: string, overrides: Record<string, unknown> = {}) => ({
    username,
    songId: ID_1,
    nickname: 'fox:red',
    token: 'viewer-token',
    ...overrides,
  });

  describe('受付（POST /requests）', () => {
    it('Turnstile を通ると、受信箱に入れる。曲名・アーティストは、公開スナップショットの値を使う（視聴者の入力ではない）', async () => {
      reset();
      const { userId, username } = await newAccount();
      const response = await viewer(valid(username, { title: 'Injected', artist: 'Injected' }));
      assert.equal(response.status, 201);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.deepEqual(await response.json(), {});
      const stored = await rows(userId);
      assert.equal(stored.length, 1);
      assert.deepEqual(
        { ...stored[0]!, id: 'x' },
        { id: 'x', user_id: userId, song_id: ID_1, song_title: 'Blue Hour', song_artist: 'Aoi Lane', nickname: 'fox:red', created_at: NOW },
      );
      assert.match(stored[0]!.id, /^[0-9a-f-]{36}$/);
      assert.deepEqual(verifyCalls, [{ secret: 'secret-key', token: 'viewer-token' }]);
    });

    it('ニックネームは任意（無い・null・空文字は匿名）。選ぶなら、動物と色の許可リストのIDで、どちらか片方だけでもよい', async () => {
      reset();
      const { userId, username } = await newAccount();
      for (const nickname of [undefined, null, '', 'fox:red', 'fox:', ':red', 'butterfly:orange']) {
        assert.equal((await viewer(valid(username, { nickname }))).status, 201, String(nickname));
      }
      assert.deepEqual((await rows(userId)).map((row) => row.nickname).sort(), ['', '', '', ':red', 'butterfly:orange', 'fox:', 'fox:red']);
    });

    it('ニックネームは、許可リストに無いものを、黙って直さず断る（自由入力を受け付けない）。Turnstile にも D1 にも触れない', async () => {
      reset();
      const { userId, username } = await newAccount();
      const bad: unknown[] = [
        'Hana', // 自由な文字
        'さくら',
        ' fox:red', // 余分な空白
        'fox:red ',
        'FOX:RED', // 大文字
        'fox', // 区切りが無い
        'fox:red:blue',
        ':', // 何も選んでいない形
        'dragon:red', // リストに無い動物
        'fox:black', // リストに無い色
        'red:fox', // 逆順
        '🦊:red', // 絵文字そのもの
        '🦊',
        'a\nb',
        'fox:red‮',
        12,
        true,
        ['fox:red'],
        { animal: 'fox' },
      ];
      for (const nickname of bad) {
        const response = await viewer(valid(username, { nickname }));
        assert.equal(response.status, 400, JSON.stringify(nickname));
        assert.deepEqual(await response.json(), { error: 'invalid_request' });
      }
      assert.deepEqual(verifyCalls, []);
      assert.deepEqual(await rows(userId), []);
    });

    it('形の不備は 400。Turnstile にも D1 にも触れない', async () => {
      reset();
      const { userId, username } = await newAccount();
      const bad: unknown[] = [
        'not json',
        '[]',
        {},
        valid(username, { username: 'Req_User' }),
        valid(username, { username: 'ab' }),
        valid(username, { username: 5 }),
        valid(username, { songId: 'not-a-uuid' }),
        valid(username, { songId: undefined }),
        valid(username, { token: '' }),
        valid(username, { token: undefined }),
        valid(username, { token: 'x'.repeat(REQUEST_LIMITS.tokenChars + 1) }),
      ];
      for (const payload of bad) {
        const response = await viewer(payload);
        assert.equal(response.status, 400, JSON.stringify(payload));
        assert.deepEqual(await response.json(), { error: 'invalid_request' });
      }
      assert.deepEqual(verifyCalls, []);
      assert.deepEqual(await rows(userId), []);
    });

    it('本文が大きすぎれば 413。GET は 405', async () => {
      reset();
      const { username } = await newAccount();
      const big = await viewer(valid(username, { title: 'a'.repeat(REQUEST_LIMITS.bodyBytes) }));
      assert.equal(big.status, 413);
      const get = await viewer('', env, 'GET');
      assert.equal(get.status, 405);
      assert.equal(get.headers.get('allow'), 'POST');
      assert.deepEqual(verifyCalls, []);
    });

    it('受付を閉じているとき（サイトキーが空・秘密鍵が無い）は 404。何にも触れない', async () => {
      reset();
      const { userId, username } = await newAccount();
      for (const closed of [
        { ...env, TURNSTILE_SITE_KEY: '' },
        { ...env, TURNSTILE_SECRET_KEY: '' },
        { ...env, TURNSTILE_SECRET_KEY: undefined },
      ] as Env[]) {
        const response = await viewer(valid(username), closed);
        assert.equal(response.status, 404);
        assert.deepEqual(await response.json(), { error: 'not_found' });
      }
      assert.deepEqual(verifyCalls, []);
      assert.deepEqual(await rows(userId), []);
      assert.equal(requestsSiteKey(env), 'site-key');
      assert.equal(requestsSiteKey({ TURNSTILE_SITE_KEY: '', TURNSTILE_SECRET_KEY: 'x' } as unknown as Env), null);
    });

    it('Turnstile を通らなければ 403（やり直せる）。検証が使えなければ 503。どちらも、R2 にも D1 にも触れない', async () => {
      reset();
      const { userId, username } = await newAccount();
      // R2 と D1 を壊した環境でも、検証より先には触れない（触れれば例外になる）。
      const touching = {
        ...env,
        SNAPSHOTS: { get: () => Promise.reject(new Error('must not read R2')) },
        DB: { prepare: () => { throw new Error('must not touch D1'); } },
      } as unknown as Env;
      verifyResult = { ok: false, reason: 'rejected' };
      const rejected = await viewer(valid(username), touching);
      assert.equal(rejected.status, 403);
      assert.deepEqual(await rejected.json(), { error: 'verification_failed' });
      verifyResult = { ok: false, reason: 'unavailable' };
      const unavailable = await viewer(valid(username), touching);
      assert.equal(unavailable.status, 503);
      assert.deepEqual(await unavailable.json(), { error: 'service_unavailable' });
      assert.deepEqual(await rows(userId), []);
    });

    it('公開中でない・公開中の曲に無い: 404。D1 には書かない（検証は、先に済んでいる）', async () => {
      reset();
      const published = await newAccount();
      const none = await viewer(valid('req_nobody_here'));
      assert.equal(none.status, 404);
      assert.deepEqual(await none.json(), { error: 'not_found' });
      const missing = await viewer(valid(published.username, { songId: ID_UNKNOWN }));
      assert.equal(missing.status, 404);
      assert.deepEqual(await missing.json(), { error: 'song_not_found' });
      assert.equal(verifyCalls.length, 2);
      assert.deepEqual(await rows(published.userId), []);

      // Unpublish したあと（R2 のスナップショットが無い）は、受け付けない。
      const unpublished = await newAccount();
      assert.equal((await ownerCall('/me/unpublish', unpublished.token)).status, 200);
      assert.equal((await viewer(valid(unpublished.username))).status, 404);
      assert.deepEqual(await rows(unpublished.userId), []);
    });

    it('R2 に本文があっても、D1 の「公開中」の印が無ければ 409（受け付けない）', async () => {
      reset();
      const { userId, username } = await newAccount();
      await db.prepare('UPDATE profiles SET published_at = NULL WHERE user_id = ?').bind(userId).run();
      const response = await viewer(valid(username));
      assert.equal(response.status, 409);
      assert.deepEqual(await response.json(), { error: 'closed' });
      assert.deepEqual(await rows(userId), []);
    });

    it('受信箱の上限（500件）: 超えたら 409。1件消せば、また受け付ける', async () => {
      reset();
      const { userId, username } = await newAccount();
      const insert = db.prepare(
        "INSERT INTO requests (id, user_id, song_id, song_title, song_artist, nickname, created_at) VALUES (?, ?, ?, 't', 'a', '', ?)",
      );
      await db.batch(
        Array.from({ length: REQUEST_LIMITS.inboxMax }, (_, index) =>
          insert.bind(`00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`, userId, ID_1, NOW + index),
        ),
      );
      const full = await viewer(valid(username));
      assert.equal(full.status, 409);
      assert.deepEqual(await full.json(), { error: 'closed' });
      assert.equal((await rows(userId)).length, REQUEST_LIMITS.inboxMax);

      await db.prepare('DELETE FROM requests WHERE user_id = ? AND id = ?').bind(userId, '00000000-0000-4000-8000-000000000000').run();
      assert.equal((await viewer(valid(username))).status, 201);
      assert.equal((await rows(userId)).length, REQUEST_LIMITS.inboxMax);
    });

    it('上限は、アカウントごと（別のアカウントの受信箱は数えない）', async () => {
      reset();
      const a = await newAccount();
      const b = await newAccount();
      assert.equal((await viewer(valid(a.username))).status, 201);
      assert.equal((await viewer(valid(b.username))).status, 201);
      assert.equal((await rows(a.userId)).length, 1);
      assert.equal((await rows(b.userId)).length, 1);
    });

    it('R2・D1 が使えなければ 503（値は出さない）', async () => {
      reset();
      const { userId, username } = await newAccount();
      const logs: string[] = [];
      const original = console.error;
      console.error = (...args: unknown[]) => void logs.push(args.map(String).join(' '));
      try {
        const brokenR2 = { ...env, SNAPSHOTS: { get: () => Promise.reject(new Error('R2 is down: SECRET-DETAIL')) } } as unknown as Env;
        const r2 = await viewer(valid(username), brokenR2);
        assert.equal(r2.status, 503);
        const brokenD1 = {
          ...env,
          DB: { prepare: () => ({ bind: () => ({ run: () => Promise.reject(new Error('D1 is down: SECRET-DETAIL')) }) }) },
        } as unknown as Env;
        const d1 = await viewer(valid(username), brokenD1);
        assert.equal(d1.status, 503);
        assert.equal(JSON.stringify(await d1.json()).includes('SECRET'), false);
      } finally {
        console.error = original;
      }
      assert.equal(logs.some((line) => line.includes('SECRET-DETAIL') || line.includes('viewer-token')), false);
      assert.deepEqual(await rows(userId), []);
    });

    it('入口: 受付を閉じている本番の設定（サイトキーが空）では、POST /requests は 404', async () => {
      const response = await worker.fetch(
        new Request('https://singfolio.app/requests', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(valid('req_user_0')),
        }),
        { ...env, TURNSTILE_SITE_KEY: '' } as unknown as Env,
      );
      assert.equal(response.status, 404);
    });
  });

  describe('所有者の読み取り・削除（/me/requests）', () => {
    const seed = async (userId: string, entries: Array<{ id: string; songId: string; title: string; at: number; nickname?: string }>) => {
      await db.batch(
        entries.map((entry) =>
          db
            .prepare(
              'INSERT INTO requests (id, user_id, song_id, song_title, song_artist, nickname, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            )
            .bind(entry.id, userId, entry.songId, entry.title, 'Aoi Lane', entry.nickname ?? '', entry.at),
        ),
      );
    };
    // 受信箱の ID は表全体で一意。テストごとに、別の ID を使う。
    let idSeq = 0;
    const newIds = (): [string, string, string] => {
      const make = () => `aaaaaaaa-aaaa-4aaa-8aaa-${(idSeq++).toString(16).padStart(12, '0')}`;
      return [make(), make(), make()];
    };

    it('一覧は、自分の分だけ。新しい順。曲名・アーティストは、受け取った時点の値', async () => {
      const [R1, R2, R3] = newIds();
      const mine = await newAccount();
      const other = await newAccount();
      await seed(mine.userId, [
        { id: R1, songId: ID_1, title: 'Blue Hour', at: 100, nickname: 'fox:red' },
        { id: R2, songId: ID_2, title: 'さくら', at: 300 },
        { id: R3, songId: ID_1, title: 'Blue Hour', at: 200, nickname: ':blue' },
      ]);
      await seed(other.userId, [{ id: 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001', songId: ID_1, title: 'Other', at: 400 }]);
      const response = await ownerCall('/me/requests', mine.token, undefined, 'GET');
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.deepEqual(await response.json(), {
        requests: [
          { id: R2, songId: ID_2, title: 'さくら', artist: 'Aoi Lane', nickname: '', createdAt: 300 },
          { id: R3, songId: ID_1, title: 'Blue Hour', artist: 'Aoi Lane', nickname: ':blue', createdAt: 200 },
          { id: R1, songId: ID_1, title: 'Blue Hour', artist: 'Aoi Lane', nickname: 'fox:red', createdAt: 100 },
        ],
      });
    });

    it('Unpublish しても、受信済みの Request は読める（受付は止まる）', async () => {
      reset();
      const { userId, token, username } = await newAccount();
      assert.equal((await viewer(valid(username))).status, 201);
      assert.equal((await ownerCall('/me/unpublish', token)).status, 200);
      const response = await ownerCall('/me/requests', token, undefined, 'GET');
      assert.equal(((await response.json()) as { requests: unknown[] }).requests.length, 1);
      assert.equal((await viewer(valid(username))).status, 404);
      assert.equal((await rows(userId)).length, 1);
    });

    it('認証が要る（セッションが無い・でたらめ → 401。メソッドが違えば 405）', async () => {
      const [R1, R2, R3] = newIds();
      assert.equal((await ownerCall('/me/requests', null, undefined, 'GET')).status, 401);
      assert.equal((await ownerCall('/me/requests', 'x'.repeat(43), undefined, 'GET')).status, 401);
      assert.equal((await ownerCall('/me/requests/delete', null, { id: R1 })).status, 401);
      assert.equal((await ownerCall('/me/requests', 'x'.repeat(43), undefined, 'POST')).status, 405);
      assert.equal((await ownerCall('/me/requests/delete', 'x'.repeat(43), undefined, 'GET')).status, 405);
    });

    it('1件を消す。他人の ID・無い ID は、0件の成功（他人の Request を消せず、有無も教えない）', async () => {
      const [R1, R2, R3] = newIds();
      const mine = await newAccount();
      const other = await newAccount();
      await seed(mine.userId, [{ id: R1, songId: ID_1, title: 'Blue Hour', at: 1 }, { id: R2, songId: ID_1, title: 'Blue Hour', at: 2 }]);
      await seed(other.userId, [{ id: R3, songId: ID_1, title: 'Blue Hour', at: 3 }]);
      const stolen = await ownerCall('/me/requests/delete', mine.token, { id: R3 });
      assert.deepEqual(await stolen.json(), { deleted: 0 });
      assert.equal((await rows(other.userId)).length, 1);
      const ok = await ownerCall('/me/requests/delete', mine.token, { id: R1 });
      assert.equal(ok.status, 200);
      assert.deepEqual(await ok.json(), { deleted: 1 });
      assert.deepEqual((await rows(mine.userId)).map((row) => row.id), [R2]);
      // 何度呼んでも同じ。
      assert.deepEqual(await (await ownerCall('/me/requests/delete', mine.token, { id: R1 })).json(), { deleted: 0 });
    });

    it('曲を指定して、その曲の Request を `before` 以前まで消す（ほかの曲・他人の分は残る）', async () => {
      const [R1, R2, R3] = newIds();
      const mine = await newAccount();
      const other = await newAccount();
      await seed(mine.userId, [
        { id: R1, songId: ID_1, title: 'Blue Hour', at: 1 },
        { id: R2, songId: ID_1, title: 'Blue Hour', at: 2 },
        { id: R3, songId: ID_2, title: 'さくら', at: 3 },
      ]);
      await seed(other.userId, [{ id: 'bbbbbbbb-bbbb-4bbb-8bbb-000000000002', songId: ID_1, title: 'Blue Hour', at: 4 }]);
      const response = await ownerCall('/me/requests/delete', mine.token, { songId: ID_1, before: 2 });
      assert.deepEqual(await response.json(), { deleted: 2 });
      assert.deepEqual((await rows(mine.userId)).map((row) => row.id), [R3]);
      assert.equal((await rows(other.userId)).length, 1);
    });

    it('曲ごとの削除は、`before` より後に届いた Request を消さない（読んだあとに届いた分を、見ないまま消さない）', async () => {
      const [R1, R2, R3] = newIds();
      const mine = await newAccount();
      await seed(mine.userId, [
        { id: R1, songId: ID_1, title: 'Blue Hour', at: 100 },
        { id: R2, songId: ID_1, title: 'Blue Hour', at: 200 },
        // 画面が読んだあと（最新は 200）に届いた Request。
        { id: R3, songId: ID_1, title: 'Blue Hour', at: 201 },
      ]);
      const response = await ownerCall('/me/requests/delete', mine.token, { songId: ID_1, before: 200 });
      assert.deepEqual(await response.json(), { deleted: 2 });
      assert.deepEqual((await rows(mine.userId)).map((row) => row.id), [R3]);
      // `before` が 0 なら、何も消えない（0件の成功）。
      assert.deepEqual(await (await ownerCall('/me/requests/delete', mine.token, { songId: ID_1, before: 0 })).json(), { deleted: 0 });
      assert.equal((await rows(mine.userId)).length, 1);
    });

    it('指定は id か、songId と before の組のどちらか。形が違えば 400', async () => {
      const { token } = await newAccount();
      const payloads = [
        {},
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-ffffffffffff', songId: ID_1 },
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-ffffffffffff', songId: ID_1, before: 1 },
        // id に before は付けない。songId には before が必須（整数・0以上）。
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-ffffffffffff', before: 1 },
        { songId: ID_1 },
        { songId: ID_1, before: '5' },
        { songId: ID_1, before: -1 },
        { songId: ID_1, before: 1.5 },
        { songId: ID_1, before: null },
        { songId: ID_1, before: Number.MAX_SAFE_INTEGER + 2 },
        { before: 1 },
        { id: 'nope' },
        { songId: 'nope', before: 1 },
        { id: 5 },
        { songId: null, before: 1 },
        '[]',
        'not json',
      ];
      for (const payload of payloads) {
        const response = await ownerCall('/me/requests/delete', token, payload);
        assert.equal(response.status, 400, JSON.stringify(payload));
      }
    });

    it('アカウントを削除すると、Request も消える（ON DELETE CASCADE）', async () => {
      reset();
      const { userId, username } = await newAccount();
      assert.equal((await viewer(valid(username))).status, 201);
      assert.equal((await rows(userId)).length, 1);
      assert.equal(await deleteUserAccount({ DB: db, SNAPSHOTS: bucket }, userId, NOW), true);
      assert.deepEqual(await rows(userId), []);
    });
  });
});
