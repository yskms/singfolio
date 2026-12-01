/// <reference types="node" />
// Request の「名前」（動物の絵文字 × 色。src/requestNickname.ts）の許可リストと、受け取りの検証。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseRequestNickname, REQUEST_ANIMALS, REQUEST_COLORS } from '../src/requestNickname.ts';

describe('Request の名前（動物 × 色）', () => {
  it('ID は、小文字の英字だけで、重複しない（`:` で区切るので、`:` を含めない）', () => {
    for (const list of [REQUEST_ANIMALS, REQUEST_COLORS]) {
      const ids = list.map((item) => item.id);
      assert.equal(new Set(ids).size, ids.length);
      for (const id of ids) assert.match(id, /^[a-z]+$/);
    }
  });

  it('絵文字は、1つのコードポイント（異体字セレクタ・結合を使わない）で、重複しない。名前は、英語・日本語とも空でない', () => {
    const emojis = REQUEST_ANIMALS.map((animal) => animal.emoji);
    assert.equal(new Set(emojis).size, emojis.length);
    for (const animal of REQUEST_ANIMALS) {
      assert.equal(Array.from(animal.emoji).length, 1, animal.id);
      assert.ok(animal.en !== '' && animal.ja !== '', animal.id);
    }
    for (const color of REQUEST_COLORS) {
      assert.match(color.hex, /^#[0-9A-F]{6}$/);
      assert.ok(color.en !== '' && color.ja !== '', color.id);
    }
  });

  it('いちばん長い組でも、DB の列の上限（30字。migration 0005 の CHECK）に収まる', () => {
    const longest = (list: ReadonlyArray<{ id: string }>) => Math.max(...list.map((item) => item.id.length));
    assert.ok(longest(REQUEST_ANIMALS) + 1 + longest(REQUEST_COLORS) <= 30);
  });

  it('すべての組み合わせ（片方だけも）を受け付け、そのまま返す。無い・null・空文字は匿名', () => {
    for (const animal of ['', ...REQUEST_ANIMALS.map((a) => a.id)]) {
      for (const color of ['', ...REQUEST_COLORS.map((c) => c.id)]) {
        const code = `${animal}:${color}`;
        assert.equal(parseRequestNickname(code), animal === '' && color === '' ? null : code, code);
      }
    }
    for (const none of [undefined, null, '']) assert.equal(parseRequestNickname(none), '');
  });

  it('リスト以外は、すべて断る（自由な文字・空白・大文字・余分な区切り・文字以外）', () => {
    for (const bad of ['fox', 'Fox:red', 'fox: red', 'fox:red:', 'fox:crimson', 'wolf:red', 'あ', '🦊:', ' ', ':', 5, {}, [], true]) {
      assert.equal(parseRequestNickname(bad), null, JSON.stringify(bad));
    }
  });
});
