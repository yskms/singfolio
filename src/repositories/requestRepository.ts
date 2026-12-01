// Requests（7.6）のHTTP（GET /me/requests・POST /me/requests/delete）。Serviceからだけ使う。画面・Serviceは、URLやレスポンスの形を知らない
// （publishRepository と同じ）。形は docs/singfolio-publishing-backend.md §8「Requests（7.6）」が正で、Worker（worker/）とはコードを共有しない。
//
// 認証が要る。セッションの値は、呼び出し側（`requestService`。`accountService` の `withSession` 経由）が渡す。失敗は `AuthError`
// （通信・認証。`apiClient` が分類する）。Request の本文（ニックネーム・曲名）・セッションの値を、エラーの `message` にもログにも出さない。
import type { ViewerRequest } from '../domain/types.ts';
import { createApiClient, isRecord, type ApiFetchLike } from './apiClient.ts';
import { AuthError } from './authError.ts';

/** サーバーの Request 1件。形が違えば `null`。許可リストの項目だけで、新しく作る。 */
function parseRequest(value: unknown): ViewerRequest | null {
  if (!isRecord(value)) return null;
  const { id, songId, title, artist, nickname, createdAt } = value;
  if (typeof id !== 'string' || id === '' || typeof songId !== 'string' || songId === '') return null;
  if (typeof title !== 'string' || typeof artist !== 'string' || typeof nickname !== 'string') return null;
  if (typeof createdAt !== 'number' || !Number.isSafeInteger(createdAt) || createdAt < 0) return null;
  return { id, songId, title, artist, nickname, createdAt };
}

function readDeleted(data: unknown): number {
  if (!isRecord(data)) throw new AuthError('invalid-response');
  const { deleted } = data;
  if (typeof deleted !== 'number' || !Number.isSafeInteger(deleted) || deleted < 0) throw new AuthError('invalid-response');
  return deleted;
}

export function createRequestRepository(fetchImpl: ApiFetchLike, options: { origin?: string; timeoutMs?: number } = {}) {
  const client = createApiClient(fetchImpl, options);

  return {
    /**
     * `GET /me/requests`。受信箱のすべて（新しい順）。公開をやめたあとも読める。
     * **認証つきの通信なので、サーバーでは「最後に使った時刻」が進む**（アプリは、Requests の画面を開いたときだけ呼ぶ）。
     * 1件でも形が違えば、応答の不備（`invalid-response`）。
     */
    list(session: string): Promise<ViewerRequest[]> {
      return client.request('GET', '/me/requests', { session }, async (response) => {
        const data = await response.json();
        if (!isRecord(data) || !Array.isArray(data.requests)) throw new AuthError('invalid-response');
        const requests: ViewerRequest[] = [];
        for (const item of data.requests as unknown[]) {
          const request = parseRequest(item);
          if (request === null) throw new AuthError('invalid-response');
          requests.push(request);
        }
        return requests;
      });
    },

    /** `POST /me/requests/delete`（`{id}`）。その1件を消す。消した件数（無い・他人の ID は 0。何度呼んでも同じ）。 */
    remove(session: string, id: string): Promise<number> {
      return client.request('POST', '/me/requests/delete', { session, json: { id } }, async (response) => readDeleted(await response.json()));
    },

    /**
     * `POST /me/requests/delete`（`{songId, before}`）。その曲の Request のうち、受け取った時刻が `before`（ミリ秒）以前のものを消す。消した件数。
     * `before` は、画面がその曲に見せている最新の Request の時刻（読んだあとに届いた Request を、見ないまま消さない）。
     */
    removeSong(session: string, songId: string, before: number): Promise<number> {
      return client.request('POST', '/me/requests/delete', { session, json: { songId, before } }, async (response) => readDeleted(await response.json()));
    },
  };
}

export type RequestRepository = ReturnType<typeof createRequestRepository>;
