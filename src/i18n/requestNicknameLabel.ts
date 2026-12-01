// Request の視聴者の名前（動物 × 色）の、読める文字列。画面の見出し・読み上げに使う。
// 匿名（空）と、知らない値は「匿名」。両方あるときは言語ごとの語順（英語は「Red Fox」、日本語は「赤のキツネ」）。
import type { RequestNickname } from '../domain/requestNickname.ts';
import type { Translate } from './index.ts';

export function requestNicknameLabel(nickname: RequestNickname | null, t: Translate): string {
  if (nickname === null) return t('requests.anonymous');
  const animal = nickname.animal === null ? null : t(`requests.animal.${nickname.animal.id}`);
  const color = nickname.color === null ? null : t(`requests.color.${nickname.color.id}`);
  if (animal !== null && color !== null) return t('requests.nameBoth', { color, animal });
  return animal ?? color ?? t('requests.anonymous');
}
