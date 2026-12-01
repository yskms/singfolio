// Request の視聴者の名前（動物 × 色）。Worker の許可リストとの一致、文言の過不足、表示の形を確かめる。
/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { REQUEST_ANIMALS as WORKER_ANIMALS, REQUEST_COLORS as WORKER_COLORS } from '../../worker/src/requestNickname.ts';
import { en } from '../i18n/en.ts';
import { createAppTranslator } from '../i18n/index.ts';
import { ja } from '../i18n/ja.ts';
import { requestNicknameLabel } from '../i18n/requestNicknameLabel.ts';
import { parseRequestNickname, REQUEST_ANIMALS, REQUEST_COLORS } from './requestNickname.ts';

describe('Request の名前: Worker の許可リストとの一致', () => {
  it('動物・色の ID・絵文字・色が、Worker の表と、同じ並びで一致する（Worker が受け付けない値を、アプリが出さない・逆もない）', () => {
    assert.deepEqual(
      REQUEST_ANIMALS.map(({ id, emoji }) => ({ id, emoji })),
      WORKER_ANIMALS.map(({ id, emoji }) => ({ id, emoji })),
    );
    assert.deepEqual(
      REQUEST_COLORS.map(({ id, hex }) => ({ id, hex })),
      WORKER_COLORS.map(({ id, hex }) => ({ id, hex })),
    );
  });

  it('文言（英語・日本語）に、全ての動物・色の名前があり、公開ページの名前（Worker の表）と同じ', () => {
    for (const animal of WORKER_ANIMALS) {
      assert.equal((en as Record<string, unknown>)[`requests.animal.${animal.id}`], animal.en, animal.id);
      assert.equal((ja as Record<string, unknown>)[`requests.animal.${animal.id}`], animal.ja, animal.id);
    }
    for (const color of WORKER_COLORS) {
      assert.equal((en as Record<string, unknown>)[`requests.color.${color.id}`], color.en, color.id);
      assert.equal((ja as Record<string, unknown>)[`requests.color.${color.id}`], color.ja, color.id);
    }
    // 表に無い名前の文言が、残らない。
    const named = (catalog: Record<string, unknown>, prefix: string) => Object.keys(catalog).filter((key) => key.startsWith(prefix));
    assert.equal(named(en, 'requests.animal.').length, WORKER_ANIMALS.length);
    assert.equal(named(en, 'requests.color.').length, WORKER_COLORS.length);
  });
});

describe('parseRequestNickname', () => {
  it('動物と色を、表の項目として返す。片方だけでもよい', () => {
    assert.deepEqual(parseRequestNickname('fox:red'), {
      animal: { id: 'fox', emoji: '🦊' },
      color: { id: 'red', hex: '#F87171' },
    });
    assert.deepEqual(parseRequestNickname('fox:'), { animal: { id: 'fox', emoji: '🦊' }, color: null });
    assert.deepEqual(parseRequestNickname(':blue'), { animal: null, color: { id: 'blue', hex: '#60A5FA' } });
  });

  it('匿名（空）と、表に無い値は null（知らない文字列を、そのまま出さない）。片方だけ知っていれば、そちらだけ', () => {
    for (const code of ['', ':', 'fox', 'Hana', 'さくら', 'dragon:crimson', 'fox:red:blue', 'red:fox']) {
      assert.equal(parseRequestNickname(code), null, code);
    }
    assert.deepEqual(parseRequestNickname('dragon:red'), { animal: null, color: { id: 'red', hex: '#F87171' } });
    assert.deepEqual(parseRequestNickname('fox:crimson'), { animal: { id: 'fox', emoji: '🦊' }, color: null });
  });
});

describe('requestNicknameLabel（語順は言語ごと）', () => {
  const tEn = createAppTranslator('en');
  const tJa = createAppTranslator('ja');
  it('動物と色の両方: 英語は「Red Fox」、日本語は「赤のキツネ」', () => {
    assert.equal(requestNicknameLabel(parseRequestNickname('fox:red'), tEn), 'Red Fox');
    assert.equal(requestNicknameLabel(parseRequestNickname('fox:red'), tJa), '赤のキツネ');
    assert.equal(requestNicknameLabel(parseRequestNickname('whale:orange'), tJa), 'オレンジのクジラ');
  });
  it('片方だけ: その名前だけ。匿名・知らない値: 「Anonymous」「匿名」', () => {
    assert.equal(requestNicknameLabel(parseRequestNickname('owl:'), tEn), 'Owl');
    assert.equal(requestNicknameLabel(parseRequestNickname(':pink'), tJa), 'ピンク');
    assert.equal(requestNicknameLabel(parseRequestNickname(''), tEn), 'Anonymous');
    assert.equal(requestNicknameLabel(parseRequestNickname('Hana'), tJa), '匿名');
  });
});
