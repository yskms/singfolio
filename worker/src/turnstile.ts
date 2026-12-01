// Cloudflare Turnstile のトークンの検証（siteverify）。匿名の視聴者の Request（src/requests.ts）が、D1に触れる前に使う。
// 方針は docs/singfolio-publishing-backend.md §8「Requests（7.6）」。
//
// - 検証は、秘密鍵（`TURNSTILE_SECRET_KEY`）と、視聴者のブラウザが得たトークンを、Cloudflare に送って行う。IPアドレスは送らない
//   （`remoteip` は任意。視聴者の情報を増やさない）。
// - 結果は3つ: 通った（ok）、トークンが通らなかった（rejected。視聴者がやり直せる）、検証そのものができなかった（unavailable。
//   Cloudflare 側の不調、または設定の不備。**設定の不備は、視聴者の問題ではない**ので rejected にしない）。
// - トークン・秘密鍵・応答の本文は、ログにも結果にも出さない。ログに出すのは、許可リストのエラー名だけ（切り分けのため）。

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 5000;

export type TurnstileResult = { ok: true } | { ok: false; reason: 'rejected' | 'unavailable' };

/** `fetch` と同じ形（テストで差し替える）。 */
export type TurnstileFetch = (url: string, init: RequestInit) => Promise<Response>;

export type TurnstileVerifier = (secret: string, token: string) => Promise<TurnstileResult>;

// 視聴者の側の問題（トークンが無い・形が違う・使用済み・期限切れ）。やり直せる。
const VIEWER_ERRORS = new Set(['missing-input-response', 'invalid-input-response', 'timeout-or-duplicate']);
// こちらの設定の不備（秘密鍵が無い・違う、リクエストの形）。視聴者の問題ではない。
const SETUP_ERRORS = new Set(['missing-input-secret', 'invalid-input-secret', 'bad-request', 'invalid-widget-id', 'invalid-parsed-secret']);
const KNOWN_ERRORS = new Set([...VIEWER_ERRORS, ...SETUP_ERRORS, 'internal-error', 'invalid-idempotency-key']);

export function createTurnstileVerifier(options: { fetch?: TurnstileFetch } = {}): TurnstileVerifier {
  const fetchFunction: TurnstileFetch = options.fetch ?? ((url, init) => fetch(url, init));
  return async (secret, token) => {
    let response: Response;
    try {
      response = await fetchFunction(SITEVERIFY_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ secret, response: token }).toString(),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      console.error('turnstile: request failed');
      return { ok: false, reason: 'unavailable' };
    }
    if (!response.ok) {
      console.error(`turnstile: status ${response.status}`);
      return { ok: false, reason: 'unavailable' };
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      console.error('turnstile: unreadable response');
      return { ok: false, reason: 'unavailable' };
    }
    if (typeof body !== 'object' || body === null) return { ok: false, reason: 'unavailable' };
    const { success, 'error-codes': codes } = body as { success?: unknown; 'error-codes'?: unknown };
    if (success === true) return { ok: true };
    if (success !== false) return { ok: false, reason: 'unavailable' };

    const names = Array.isArray(codes) ? codes.filter((code): code is string => typeof code === 'string' && KNOWN_ERRORS.has(code)) : [];
    // 設定の不備・Cloudflare 側の不調が混じっていれば、視聴者のやり直しでは直らない。
    if (names.length === 0 || names.some((name) => !VIEWER_ERRORS.has(name))) {
      console.error(`turnstile: rejected (${names.join(',') || 'no known code'})`);
      return { ok: false, reason: names.length === 0 ? 'rejected' : 'unavailable' };
    }
    return { ok: false, reason: 'rejected' };
  };
}

/** 本番の検証。 */
export const verifyTurnstile: TurnstileVerifier = createTurnstileVerifier();
