// Requests の Service のテスト。偽の Repository と、偽の SessionAccess（サインイン中・していない）で動かす。
/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ViewerRequest } from '../domain/types.ts';
import { AuthError } from '../repositories/authError.ts';
import type { RequestRepository } from '../repositories/requestRepository.ts';
import type { SessionAccess } from './accountService.ts';
import { createRequestService, groupRequests } from './requestService.ts';

const req = (id: string, songId: string, at: number, overrides: Partial<ViewerRequest> = {}): ViewerRequest => ({
  id,
  songId,
  title: `Title ${songId}`,
  artist: 'Aoi Lane',
  nickname: '',
  createdAt: at,
  ...overrides,
});

const signedIn: SessionAccess = { withSession: (task) => task('SESSION') };
const signedOut: SessionAccess = {
  withSession: async () => {
    throw new AuthError('not-signed-in');
  },
};

describe('groupRequests（曲ごとにまとめる）', () => {
  it('Request の数が多い曲が先。同数なら、最後に受け取ったのが新しい曲が先。それも同じなら曲名順', () => {
    const groups = groupRequests([
      req('1', 'a', 100),
      req('2', 'b', 300),
      req('3', 'b', 200),
      req('4', 'c', 400),
      req('5', 'd', 400, { title: 'Alpha' }),
      req('6', 'e', 50),
      req('7', 'e', 60),
      req('8', 'e', 70),
    ]);
    // e は3件、b は2件、c と d は同数・同時刻（曲名順: Alpha の d が先）、a は100。
    assert.deepEqual(groups.map((g) => g.songId), ['e', 'b', 'd', 'c', 'a']);
  });

  it('曲名順は sortKey（ひらがなとカタカナを混ぜる）。文字コード順ではない', () => {
    // 同数・同時刻。文字コード順なら「かき」(U+304B) が「アイ」(U+30A2) より先だが、読み順では「アイ」が先。
    const groups = groupRequests([req('1', 'a', 100, { title: 'かき' }), req('2', 'b', 100, { title: 'アイ' })]);
    assert.deepEqual(groups.map((g) => g.title), ['アイ', 'かき']);
  });

  it('1つの曲の中は新しい順。曲名・アーティスト名は、その曲の最後の Request の値', () => {
    const [group] = groupRequests([
      req('1', 's', 100, { title: 'Old title', nickname: 'A' }),
      req('2', 's', 300, { title: 'New title', artist: 'New artist', nickname: 'C' }),
      req('3', 's', 200, { nickname: 'B' }),
    ]);
    assert.deepEqual(group!.requests.map((r) => r.nickname), ['C', 'B', 'A']);
    assert.equal(group!.title, 'New title');
    assert.equal(group!.artist, 'New artist');
  });

  it('空は空。入力の配列を並べ替えない', () => {
    assert.deepEqual(groupRequests([]), []);
    const input = [req('1', 's', 1), req('2', 's', 2)];
    const copy = [...input];
    groupRequests(input);
    assert.deepEqual(input, copy);
  });
});

describe('requestService', () => {
  const repo = (overrides: Partial<RequestRepository> = {}) => {
    const calls: string[] = [];
    const requests: RequestRepository = {
      list: async (session) => {
        calls.push(`list:${session}`);
        return [req('1', 's', 1)];
      },
      remove: async (session, id) => {
        calls.push(`remove:${session}:${id}`);
        return 1;
      },
      removeSong: async (session, songId, before) => {
        calls.push(`removeSong:${session}:${songId}:${before}`);
        return 2;
      },
      ...overrides,
    };
    return { requests, calls };
  };

  it('サインイン中のセッションで、読む・消す', async () => {
    const { requests, calls } = repo();
    const service = createRequestService({ access: signedIn, requests });
    const groups = await service.list();
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.songId, 's');
    await service.remove('r-1');
    await service.removeSong('s', 123);
    assert.deepEqual(calls, ['list:SESSION', 'remove:SESSION:r-1', 'removeSong:SESSION:s:123']);
  });

  it('サインインしていなければ、どの操作も not-signed-in（通信しない）', async () => {
    const { requests, calls } = repo();
    const service = createRequestService({ access: signedOut, requests });
    for (const task of [() => service.list(), () => service.remove('r'), () => service.removeSong('s', 1)]) {
      await assert.rejects(task(), (error) => error instanceof AuthError && error.code === 'not-signed-in');
    }
    assert.deepEqual(calls, []);
  });

  it('AuthError はそのまま。それ以外の失敗は unexpected に包む（元の例外・値は載せない）', async () => {
    const unauthorized = repo({
      list: async () => {
        throw new AuthError('unauthorized');
      },
    });
    await assert.rejects(
      createRequestService({ access: signedIn, requests: unauthorized.requests }).list(),
      (error) => error instanceof AuthError && error.code === 'unauthorized',
    );
    const boom = repo({
      remove: async () => {
        throw new Error('db exploded: Hana');
      },
    });
    await assert.rejects(createRequestService({ access: signedIn, requests: boom.requests }).remove('r'), (error) => {
      return error instanceof AuthError && error.code === 'unexpected' && !error.message.includes('Hana');
    });
  });
});
