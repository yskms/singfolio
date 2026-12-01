import type { RequestedSong, ViewerRequest } from '../domain/types.ts';
import { AuthError } from '../repositories/authError.ts';
import type { RequestRepository } from '../repositories/requestRepository.ts';
import type { SessionAccess } from './accountService.ts';
import { sortKey } from './text.ts';

export interface RequestServiceDeps {
  /** 認証が要る呼び出しの入口（`accountService`）。サインインしていなければ、すべて `not-signed-in` */
  access: SessionAccess;
  requests: RequestRepository;
}

/**
 * Request を曲ごとにまとめる。曲は、Request の数が多い順（同数なら、最後に受け取った Request が新しい順。それも同じなら曲名順）。
 * 1つの曲の中は新しい順。曲名・アーティスト名は、その曲の最後の Request の値。
 */
export function groupRequests(requests: readonly ViewerRequest[]): RequestedSong[] {
  const bySong = new Map<string, ViewerRequest[]>();
  for (const request of requests) {
    const list = bySong.get(request.songId);
    if (list === undefined) bySong.set(request.songId, [request]);
    else list.push(request);
  }
  const groups: RequestedSong[] = [];
  for (const [songId, list] of bySong) {
    // 新しい順。同じ時刻は、受け取った順（サーバーが返す順）のまま（安定ソート）。
    const sorted = [...list].sort((a, b) => b.createdAt - a.createdAt);
    const latest = sorted[0] as ViewerRequest;
    groups.push({ songId, title: latest.title, artist: latest.artist, requests: sorted });
  }
  return groups.sort((a, b) => {
    if (a.requests.length !== b.requests.length) return b.requests.length - a.requests.length;
    const latest = (b.requests[0] as ViewerRequest).createdAt - (a.requests[0] as ViewerRequest).createdAt;
    if (latest !== 0) return latest;
    // 曲名順は、ほかの並び替えと同じ `sortKey`（ひらがなとカタカナを混ぜる）。同じ並びのものだけ、文字コード順（並びを決まった形にするため）。
    const titleA = sortKey(a.title);
    const titleB = sortKey(b.title);
    if (titleA !== titleB) return titleA < titleB ? -1 : 1;
    return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
  });
}

/**
 * Requests（視聴者が公開ページから送った「この曲を歌ってほしい」。所有者が、アプリの中で読む）。**ログインを要求しない**
 * （サインインしていなければ、どの操作も `not-signed-in`。画面は、`account.available` が偽のビルドでは入口ごと出さない）。
 * 失敗は、すべて `AuthError`（通信・認証。それ以外は `unexpected` に包む。元の例外は載せない）。
 *
 * **`list` は、認証つきの通信で、サーバーの「最後に使った時刻」を進める**（公開していないアカウントの自動削除の基準）。画面を開いたときと、
 * 利用者が読み直したときだけ呼び、バッジの件数のために、起動時・Profile の表示・背景で呼ばない（端末の中だけの利用で時刻を進めない決まり）。
 */
export function createRequestService({ access, requests }: RequestServiceDeps) {
  async function known<T>(task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw new AuthError('unexpected');
    }
  }

  return {
    /** 受信箱のすべてを、曲ごとにまとめて返す（`groupRequests`）。 */
    list(): Promise<RequestedSong[]> {
      return known(async () => groupRequests(await access.withSession((session) => requests.list(session))));
    },

    /** その1件を消す。無い（すでに消えた）ときも成功。 */
    remove(id: string): Promise<void> {
      return known(async () => {
        await access.withSession((session) => requests.remove(session, id));
      });
    },

    /**
     * その曲の Request のうち、受け取った時刻が `before`（ミリ秒）以前のものを消す。`before` には、画面がその曲に見せている最新の Request の
     * `createdAt` を渡す（画面は読み直さないので、読んだあとに届いた Request を、所有者が見ないまま消さないため。「その曲のすべて」に「簡略化」しない）。
     */
    removeSong(songId: string, before: number): Promise<void> {
      return known(async () => {
        await access.withSession((session) => requests.removeSong(session, songId, before));
      });
    },
  };
}

export type RequestService = ReturnType<typeof createRequestService>;
