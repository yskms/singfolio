import type { Language } from '../domain/types.ts';
import { en, type MessageKey } from './en.ts';
import { ja } from './ja.ts';
import { createTranslator, type Translator } from './translate.ts';
import type { Message } from './types.ts';

export {
  accountErrorMessageKey,
  type AccountAction,
  type AccountErrorMessageKey,
} from './authErrors.ts';
export {
  needsProfileReload,
  publicProfileErrorMessageKey,
  type PublicProfileAction,
  type PublicProfileErrorMessageKey,
  requestErrorMessageKey,
  type RequestErrorMessageKey,
} from './publishErrors.ts';
export {
  errorMessageKey,
  errorScreenContent,
  type ErrorMessageKey,
  type ErrorScreenContent,
} from './errors.ts';
export { deviceLanguage } from './deviceLanguage.ts';
export type { MessageKey } from './en.ts';

/** 言語ごとの文言。言語を足すと、ここに足すまで型エラーになる。 */
export const catalogs: Record<Language, Readonly<Record<MessageKey, Message>>> = { en, ja };

/**
 * 言語の選択肢に出す名前。どの表示言語でも、その言語自身の名前で出す
 * （言語が分からなくなっても選び直せるように）ため、文言のカタログには入れない。
 */
export const languageNames: Record<Language, string> = {
  en: 'English',
  ja: '日本語',
};

/** アプリの文言を引く関数。キーごとに、必要な値（`{name}`、件数の `count`）を型で要求する。 */
export type Translate = Translator<typeof en>;

/** `language` の文言を引く関数。型（必要な値）は、キーの正である English から決まる。 */
export function createAppTranslator(language: Language): Translate {
  return createTranslator<typeof en>(catalogs[language], language);
}
