import { Redirect, Stack } from 'expo-router';

import { getServices } from '../src/services';
import { useI18n } from '../ui/i18n';
import { RequestsSection } from '../ui/RequestsSection';
import { useLoad } from '../ui/useLoad';

// ヘッダーの題は、画面の中で足す（言語に従う）。戻るボタンの文字は出さない（Public Tags と同じ）。
const SCREEN_OPTIONS = {
  headerShown: true,
  headerBackButtonDisplayMode: 'minimal',
  headerTitleAlign: 'left',
} as const;

// Requests。Profile から開く。公開ページを見た人が送った「この曲を歌ってほしい」を読む・消す（7.6）。中身は `RequestsSection`。
//
// **アカウントが使えないビルド（`account.available` が偽）では、画面ごと開かない**。Profile の入口を出さないだけでは、
// `singfolio://requests` のリンクで開けてしまう（Public Profile と同じ）。先頭の画面へ戻す。
export default function RequestsScreen() {
  const { t } = useI18n();
  const available = useLoad(async () => (await getServices()).account.available);
  if (available === undefined) return null;
  if (!available) return <Redirect href="/" />;
  return (
    <>
      <Stack.Screen options={{ ...SCREEN_OPTIONS, title: t('requests.title') }} />
      <RequestsSection />
    </>
  );
}
