// Requests（7.6）。視聴者が公開ページから「この曲を歌ってほしい」を送り（POST /requests。匿名）、所有者がアプリで読む
// （GET /me/requests・POST /me/requests/delete。認証が要る）。スキーマは migrations/0005、方針は
// docs/singfolio-publishing-backend.md §7「Requests」、§8「Requests（7.6）」。
//
// **視聴者の受付（POST /requests）の順序は変えない**: 形の検査（何にも触れない）→ Turnstile の検証 → 曲のIDの確認（R2だけ）→ D1。
// 認証の要らない経路なので、**D1に書く前に、費用の小さい順に弾く**（D1の Free は書き込み 10万行/日。使い切られると、ログイン・Publish・
// Request の受付が止まる。nonce を D1 に書かないのと同じ理由）。Turnstile の検証を R2 の読み取りより先にするのは、R2 の操作を、
// 検証の通らない呼び出しに使わせないため。D1 へは、**1文**（受信箱の件数の上限の確認と、挿入）で書く。
//
// 受信箱の件数の上限（`REQUEST_LIMITS.inboxMax`）は、1人の受信箱があふれるのを防ぐだけで、多数のアカウントに分けた書き込みから、
// 全体の書き込み枠は守れない。全体を守るのは Turnstile（ここまで来るのに、ブラウザでの検証が1回要る）。**緊急に止めるには、
// wrangler.jsonc の `TURNSTILE_SITE_KEY` を空にして、デプロイする**（公開ページは受付の操作を出さなくなり、受付は 404 になる）。
// 視聴者を指す値（IPアドレスなど）は、保存しない・Turnstile にも送らない。
import { invalidRequest, json, methodNotAllowed, readJsonObject, serviceUnavailable, unauthorized } from './http.ts';
import { parsePublishedSnapshot } from './publicPageRender.ts';
import { authenticateSession, sessionTokenFromRequest } from './session.ts';
import { cleanLine, SONG_ID } from './snapshot.ts';
import { verifyTurnstile, type TurnstileVerifier } from './turnstile.ts';
import { snapshotKey, USERNAME_PATTERN } from './username.ts';

export const REQUEST_LIMITS = {
  /** 受付の本文（バイト）。 */
  bodyBytes: 4096,
  /** ニックネーム（任意）の文字数。 */
  nicknameChars: 30,
  /** Turnstile のトークンの長さの上限（資料: 2048文字）。 */
  tokenChars: 2048,
  /** 1人の受信箱の件数。超えたら、受け付けない（古い Request を所有者が消せば、また受け付ける）。 */
  inboxMax: 500,
} as const;

/**
 * Request を受け付けるか。サイトキー（vars。空なら、受付を閉じる）と、秘密鍵（secret）の両方があるときだけ。
 * 公開ページは、これが真のときだけ、受付の操作を出す（src/publicPage.ts）。
 */
export function requestsSiteKey(env: Pick<Env, 'TURNSTILE_SITE_KEY' | 'TURNSTILE_SECRET_KEY'>): string | null {
  const siteKey: unknown = env.TURNSTILE_SITE_KEY;
  const secret: unknown = env.TURNSTILE_SECRET_KEY;
  if (typeof siteKey !== 'string' || siteKey === '' || typeof secret !== 'string' || secret === '') return null;
  return siteKey;
}

/** `{"error": …}`。視聴者のブラウザのスクリプトが、この語彙で文言を選ぶ（src/publicPageRender.ts）。 */
const failure = (error: string, status: number): Response => json({ error }, status);

/**
 * POST /requests。`{"username","songId","nickname"?,"token"}` を受け取り、201 `{}`。
 * 400 `invalid_request`: 形の不備。403 `verification_failed`: Turnstile のトークンが通らない（やり直せる）。
 * 404 `not_found`: 受付を閉じている・公開中のページが無い。404 `song_not_found`: 公開中の曲にない。
 * 409 `closed`: 受信箱が上限・公開を取り下げた直後（受け付けない）。413: 本文が大きすぎる。503: 検証・R2・D1 が使えない（やり直せる）。
 */
export async function handleCreateRequest(
  request: Request,
  env: Env,
  now: number,
  verify: TurnstileVerifier = verifyTurnstile,
): Promise<Response> {
  if (request.method !== 'POST') return methodNotAllowed('POST');
  if (requestsSiteKey(env) === null) return failure('not_found', 404);

  const parsed = await readJsonObject(request, REQUEST_LIMITS.bodyBytes);
  if (!parsed.ok) return parsed.response;
  const { username, songId, nickname: rawNickname, token } = parsed.body;
  if (typeof username !== 'string' || !USERNAME_PATTERN.test(username)) return invalidRequest();
  if (typeof songId !== 'string' || !SONG_ID.test(songId)) return invalidRequest();
  if (typeof token !== 'string' || token === '' || token.length > REQUEST_LIMITS.tokenChars) return invalidRequest();
  // ニックネームは任意。空・空白だけは「無し」。使えない文字（制御文字・向きを強制する制御）・長すぎるものは、黙って直さず断る。
  let nickname = '';
  if (rawNickname !== undefined && rawNickname !== null) {
    if (typeof rawNickname !== 'string') return invalidRequest();
    if (rawNickname.trim() !== '') {
      const cleaned = cleanLine(rawNickname, REQUEST_LIMITS.nicknameChars);
      if (cleaned === null) return invalidRequest();
      nickname = cleaned;
    }
  }

  const verified = await verify(env.TURNSTILE_SECRET_KEY, token);
  if (!verified.ok) return verified.reason === 'rejected' ? failure('verification_failed', 403) : serviceUnavailable();

  let text: string | null;
  try {
    text = await (await env.SNAPSHOTS.get(snapshotKey(username)))?.text() ?? null;
  } catch {
    console.error('request: snapshot read failed');
    return serviceUnavailable();
  }
  if (text === null) return failure('not_found', 404);
  const snapshot = parsePublishedSnapshot(text);
  if (snapshot === null) {
    console.error('request: unreadable snapshot');
    return serviceUnavailable();
  }
  const song = snapshot.songs.find((candidate) => candidate.id === songId);
  if (song === undefined) return failure('song_not_found', 404);

  try {
    // 1文: 公開中のアカウント（`username` から引く。`published_at` の印）で、受信箱が上限未満のときだけ入れる。
    const result = await env.DB
      .prepare(
        `INSERT INTO requests (id, user_id, song_id, song_title, song_artist, nickname, created_at)
         SELECT ?1, p.user_id, ?2, ?3, ?4, ?5, ?6 FROM profiles p
         WHERE p.username = ?7 AND p.published_at IS NOT NULL
           AND (SELECT COUNT(*) FROM requests r WHERE r.user_id = p.user_id) < ?8`,
      )
      .bind(crypto.randomUUID(), song.id, song.title, song.artist, nickname, now, username, REQUEST_LIMITS.inboxMax)
      .run();
    if (result.meta.changes === 0) return failure('closed', 409);
  } catch {
    console.error('request: write failed');
    return serviceUnavailable();
  }
  return json({}, 201);
}

/** アプリに返す Request。 */
export interface RequestItem {
  id: string;
  songId: string;
  title: string;
  artist: string;
  /** 視聴者が入れたニックネーム。無ければ空。 */
  nickname: string;
  /** 受け取った時刻（ミリ秒）。 */
  createdAt: number;
}

interface RequestRow {
  id: string;
  song_id: string;
  song_title: string;
  song_artist: string;
  nickname: string;
  created_at: number;
}

/**
 * GET /me/requests。200 `{"requests": [<RequestItem>…]}`（新しい順。最大で `REQUEST_LIMITS.inboxMax` 件）。曲ごとにまとめる・数えるのは、アプリがする。
 * 401: セッションが無い・無効。Unpublish したあとも読める（受信済みの Request は残す）。
 * 認証つきの通信なので、`users.last_active_at` が進む（`authenticateSession`。アプリは、Requests の画面を開いたときだけ呼ぶ）。
 */
export async function handleListRequests(request: Request, env: Env, now: number): Promise<Response> {
  if (request.method !== 'GET') return methodNotAllowed('GET');
  const token = sessionTokenFromRequest(request);
  if (token === null) return unauthorized();
  const session = await authenticateSession(env.DB, token, now);
  if (session === null) return unauthorized();

  const { results } = await env.DB
    .prepare(
      `SELECT id, song_id, song_title, song_artist, nickname, created_at FROM requests
       WHERE user_id = ?1 ORDER BY created_at DESC, id LIMIT ?2`,
    )
    .bind(session.userId, REQUEST_LIMITS.inboxMax)
    .all<RequestRow>();
  const requests: RequestItem[] = results.map((row) => ({
    id: row.id,
    songId: row.song_id,
    title: row.song_title,
    artist: row.song_artist,
    nickname: row.nickname,
    createdAt: row.created_at,
  }));
  return json({ requests });
}

// `crypto.randomUUID()` が作る形（小文字）。
const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * POST /me/requests/delete。`{"id":"…"}`（その1件）か `{"songId":"…","before":<ミリ秒>}`（その曲の Request のうち、受け取った時刻が `before` 以前のもの）を、
 * 自分の受信箱から消す（受け付けない・拒否する手段も、これ。不適切なニックネームの Request も、消せる）。200 `{"deleted": <件数>}`。
 * **曲ごとの削除に `before` を必須にするのは、画面が読んだあとに届いた Request を、所有者が見ないまま消さないため**（画面は読み直さない。`before` には、
 * 画面がその曲に見せている最新の Request の時刻を渡す）。同じミリ秒に届いた Request は、一緒に消える（許容）。
 * 無い・他人の ID は、0件の成功（何度呼んでも同じ。他人の ID の有無を教えない）。400: `id` と `songId` の指定が、ちょうど1つでない・形が違う・
 * `songId` に `before` が無い（`id` に付いている）。401: セッションが無い・無効。
 */
export async function handleDeleteRequests(request: Request, env: Env, now: number): Promise<Response> {
  if (request.method !== 'POST') return methodNotAllowed('POST');
  const token = sessionTokenFromRequest(request);
  if (token === null) return unauthorized();
  const parsed = await readJsonObject(request, 1024);
  if (!parsed.ok) return parsed.response;
  const { id, songId, before } = parsed.body;
  let target: { id: string } | { songId: string; before: number };
  if (songId === undefined) {
    if (typeof id !== 'string' || !REQUEST_ID.test(id) || before !== undefined) return invalidRequest();
    target = { id };
  } else {
    if (id !== undefined || typeof songId !== 'string' || !SONG_ID.test(songId)) return invalidRequest();
    if (typeof before !== 'number' || !Number.isSafeInteger(before) || before < 0) return invalidRequest();
    target = { songId, before };
  }

  const session = await authenticateSession(env.DB, token, now);
  if (session === null) return unauthorized();

  const statement =
    'id' in target
      ? env.DB.prepare('DELETE FROM requests WHERE user_id = ?1 AND id = ?2').bind(session.userId, target.id)
      : env.DB
          .prepare('DELETE FROM requests WHERE user_id = ?1 AND song_id = ?2 AND created_at <= ?3')
          .bind(session.userId, target.songId, target.before);
  const result = await statement.run();
  return json({ deleted: result.meta.changes });
}
