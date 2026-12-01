// Request に付ける視聴者の「名前」（7.7）。**自由入力ではなく、動物の絵文字と色の選択式**で、許可リストのIDだけを受け付ける
// （匿名の視聴者が、不適切な言葉・個人情報・連絡先を、所有者の受信箱へ送れないようにするため。docs §8「Requests（7.6）」）。
//
// 保存・送信の形は文字列1つ `"<動物のID>:<色のID>"`。どちらかだけでもよく（`"fox:"`・`":red"`）、何も選ばなければ空文字（匿名）。
// DB の列名・API の項目名は `nickname` のまま（一度適用した migration は書き換えない。値の意味だけが変わった）。
// 文字数の CHECK（30字以内）には、いちばん長い組（`butterfly:orange`）でも収まる。
//
// **この表は、アプリ（`src/domain/requestNickname.ts`）にも、同じ ID・絵文字・色で別に持つ**（コードは共有しない）。
// `src/domain/requestNickname.test.ts` が、一致と、アプリの文言（`requests.animal.*`・`requests.color.*`）の過不足を確かめる。
// 足す・直すときは、この表・アプリの表・アプリの文言（`en.ts`・`ja.ts`）の3か所を直す。公開ページの名前は、この表（`en`・`ja`）から描画する（別に持たない）。
// 絵文字は、1つのコードポイントで、Emoji 5.0（2017）までのもの（古い OS でも出る。異体字セレクタも要らない）。
// 誤解を招きやすい動物（豚・猿・蛇など）は入れない。

export interface RequestAnimal {
  readonly id: string;
  readonly emoji: string;
  readonly en: string;
  readonly ja: string;
}

export interface RequestColor {
  readonly id: string;
  /** 塗りの色。絵文字の背景として、明るい面でも暗い面でも、絵文字が読める中間の明るさ。 */
  readonly hex: string;
  readonly en: string;
  readonly ja: string;
}

export const REQUEST_ANIMALS: readonly RequestAnimal[] = [
  { id: 'dog', emoji: '🐶', en: 'Dog', ja: 'イヌ' },
  { id: 'cat', emoji: '🐱', en: 'Cat', ja: 'ネコ' },
  { id: 'mouse', emoji: '🐭', en: 'Mouse', ja: 'ネズミ' },
  { id: 'hamster', emoji: '🐹', en: 'Hamster', ja: 'ハムスター' },
  { id: 'rabbit', emoji: '🐰', en: 'Rabbit', ja: 'ウサギ' },
  { id: 'fox', emoji: '🦊', en: 'Fox', ja: 'キツネ' },
  { id: 'bear', emoji: '🐻', en: 'Bear', ja: 'クマ' },
  { id: 'panda', emoji: '🐼', en: 'Panda', ja: 'パンダ' },
  { id: 'koala', emoji: '🐨', en: 'Koala', ja: 'コアラ' },
  { id: 'tiger', emoji: '🐯', en: 'Tiger', ja: 'トラ' },
  { id: 'lion', emoji: '🦁', en: 'Lion', ja: 'ライオン' },
  { id: 'frog', emoji: '🐸', en: 'Frog', ja: 'カエル' },
  { id: 'chick', emoji: '🐤', en: 'Chick', ja: 'ヒヨコ' },
  { id: 'penguin', emoji: '🐧', en: 'Penguin', ja: 'ペンギン' },
  { id: 'owl', emoji: '🦉', en: 'Owl', ja: 'フクロウ' },
  { id: 'duck', emoji: '🦆', en: 'Duck', ja: 'アヒル' },
  { id: 'unicorn', emoji: '🦄', en: 'Unicorn', ja: 'ユニコーン' },
  { id: 'bee', emoji: '🐝', en: 'Bee', ja: 'ミツバチ' },
  { id: 'butterfly', emoji: '🦋', en: 'Butterfly', ja: 'チョウ' },
  { id: 'turtle', emoji: '🐢', en: 'Turtle', ja: 'カメ' },
  { id: 'octopus', emoji: '🐙', en: 'Octopus', ja: 'タコ' },
  { id: 'dolphin', emoji: '🐬', en: 'Dolphin', ja: 'イルカ' },
  { id: 'whale', emoji: '🐳', en: 'Whale', ja: 'クジラ' },
  { id: 'elephant', emoji: '🐘', en: 'Elephant', ja: 'ゾウ' },
];

export const REQUEST_COLORS: readonly RequestColor[] = [
  { id: 'red', hex: '#F87171', en: 'Red', ja: '赤' },
  { id: 'orange', hex: '#FB923C', en: 'Orange', ja: 'オレンジ' },
  { id: 'yellow', hex: '#FACC15', en: 'Yellow', ja: '黄色' },
  { id: 'green', hex: '#4ADE80', en: 'Green', ja: '緑' },
  { id: 'blue', hex: '#60A5FA', en: 'Blue', ja: '青' },
  { id: 'purple', hex: '#A78BFA', en: 'Purple', ja: '紫' },
  { id: 'pink', hex: '#F472B6', en: 'Pink', ja: 'ピンク' },
  { id: 'brown', hex: '#B08968', en: 'Brown', ja: '茶色' },
];

const ANIMAL_IDS: ReadonlySet<string> = new Set(REQUEST_ANIMALS.map((animal) => animal.id));
const COLOR_IDS: ReadonlySet<string> = new Set(REQUEST_COLORS.map((color) => color.id));

/**
 * 受け取った `nickname` を、保存する形にする。**許可リストのIDだけを通す**（空白・大文字・余分な文字は、黙って直さず断る）。
 * 無い（`undefined`・`null`）・空文字は匿名（`''`）。形が違う・リストに無いものは `null`（400）。
 */
export function parseRequestNickname(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') return null;
  const parts = value.split(':');
  if (parts.length !== 2) return null;
  const [animal, color] = parts as [string, string];
  if (animal !== '' && !ANIMAL_IDS.has(animal)) return null;
  if (color !== '' && !COLOR_IDS.has(color)) return null;
  if (animal === '' && color === '') return null;
  return value;
}
