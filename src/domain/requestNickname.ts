// Request に付いた視聴者の「名前」（動物の絵文字 × 色）。公開ページで視聴者が選び、Worker が許可リストで検証して保存し、
// 所有者のこのアプリが読んで表示する（7.7）。保存・送信の形は文字列1つ `"<動物のID>:<色のID>"`（どちらかだけでもよく、
// 何も選ばなければ空。匿名）。値の意味は docs/singfolio-publishing-backend.md §8「Requests（7.6）」。
//
// **この表は、Worker（worker/src/requestNickname.ts）と、同じ ID・絵文字・色で、別に持つ**（コードは共有しない）。
// `requestNickname.test.ts` が、Worker の表との一致と、文言（`requests.animal.*`・`requests.color.*`。英語・日本語とも Worker の公開ページと同じ名前）の過不足を確かめる。
// 足す・直すときは、Worker の表・公開ページの文言・この表・`en.ts`・`ja.ts` を一緒に直す。
// 絵文字は、OS の絵文字フォントで出る（同梱の書体には無い）。

export const REQUEST_ANIMALS = [
  { id: 'dog', emoji: '🐶' },
  { id: 'cat', emoji: '🐱' },
  { id: 'mouse', emoji: '🐭' },
  { id: 'hamster', emoji: '🐹' },
  { id: 'rabbit', emoji: '🐰' },
  { id: 'fox', emoji: '🦊' },
  { id: 'bear', emoji: '🐻' },
  { id: 'panda', emoji: '🐼' },
  { id: 'koala', emoji: '🐨' },
  { id: 'tiger', emoji: '🐯' },
  { id: 'lion', emoji: '🦁' },
  { id: 'frog', emoji: '🐸' },
  { id: 'chick', emoji: '🐤' },
  { id: 'penguin', emoji: '🐧' },
  { id: 'owl', emoji: '🦉' },
  { id: 'duck', emoji: '🦆' },
  { id: 'unicorn', emoji: '🦄' },
  { id: 'bee', emoji: '🐝' },
  { id: 'butterfly', emoji: '🦋' },
  { id: 'turtle', emoji: '🐢' },
  { id: 'octopus', emoji: '🐙' },
  { id: 'dolphin', emoji: '🐬' },
  { id: 'whale', emoji: '🐳' },
  { id: 'elephant', emoji: '🐘' },
] as const;

export const REQUEST_COLORS = [
  { id: 'red', hex: '#F87171' },
  { id: 'orange', hex: '#FB923C' },
  { id: 'yellow', hex: '#FACC15' },
  { id: 'green', hex: '#4ADE80' },
  { id: 'blue', hex: '#60A5FA' },
  { id: 'purple', hex: '#A78BFA' },
  { id: 'pink', hex: '#F472B6' },
  { id: 'brown', hex: '#B08968' },
] as const;

export type RequestAnimalId = (typeof REQUEST_ANIMALS)[number]['id'];
export type RequestColorId = (typeof REQUEST_COLORS)[number]['id'];

export interface RequestNickname {
  /** 選ばれていなければ `null`。 */
  animal: (typeof REQUEST_ANIMALS)[number] | null;
  color: (typeof REQUEST_COLORS)[number] | null;
}

/**
 * 保存された `nickname` を、表示できる形にする。**匿名（空）と、知らない値（この版の表に無い動物・色。あとの版で足されたもの、壊れた値）は `null`**
 * （`null` は匿名として出す。知らない文字列を、そのまま画面に出さない）。片方だけ知っているときは、知っているほうだけを返す。
 */
export function parseRequestNickname(code: string): RequestNickname | null {
  const parts = code.split(':');
  if (parts.length !== 2) return null;
  const animal = REQUEST_ANIMALS.find((item) => item.id === parts[0]) ?? null;
  const color = REQUEST_COLORS.find((item) => item.id === parts[1]) ?? null;
  return animal === null && color === null ? null : { animal, color };
}
