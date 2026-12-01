import { getLocales } from 'expo-localization';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import type { Appearance, Language } from '../src/domain/types';
import { getServices } from '../src/services';
import { I18nProvider } from '../ui/i18n';
import { applyAppearance, ThemeProvider } from '../ui/theme';

// 起動時の失敗（DBを開けない・アプリより新しいDB）や、画面の描画の失敗を出すエラー画面。
// このレイアウトが例外を投げると、Expo Routerがレイアウトの代わりに描画する（このとき
// スプラッシュも閉じる）。Providerの外で描画されるため、端末の言語で出す（ui/ErrorScreen）。
export { ErrorScreen as ErrorBoundary } from '../ui/ErrorScreen';

// 画面は、全タブをこのStackの1画面（(tabs)）として載せる。Song Detail・Add / Edit Song
// （app/song/）は、このStackに載せ、タブバーを隠して全画面で出す（ヘッダーは各画面が指定する）。
// Show Mode（app/show.tsx）も、このStackに載せ、タブバーを隠して全画面で出す。Settingsの、Tags・Account・About
// （app/tags.tsx・app/account.tsx・app/about.tsx）と、Aboutから開く Open source licenses（app/licenses.tsx）と、
// Profileから開く Public Profile（app/public-profile.tsx）・Requests（app/requests.tsx）と、Public Profile から開く Public Tags（app/public-tags.tsx）も同じ。
// 下の `initialRouteName` は、ディープリンクで詳細画面だけが開かれたとき、下にタブが無く、
// 戻る操作でアプリが終了するのを防ぐ。
export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  // 保存済みの設定。読み込み（と、外観の端末への反映）が終わるまでは null。
  const [settings, setSettings] = useState<{
    appearance: Appearance;
    language: Language;
  } | null>(null);
  // reject の値が undefined などでも失敗を検知できるよう、包んで保持する。
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);

  // DBを開いてマイグレーションが終わるまで、画面を出さない。
  // 画面からDB（getDatabase）を直接使わず、Serviceだけを使う。
  useEffect(() => {
    getServices()
      .then(async ({ settings: service }) => ({
        appearance: await service.getAppearance(),
        // 初回起動は、端末の言語から決めて保存する（以後は、端末の言語に追従しない）。
        language: await service.ensureLanguage(getLocales().map((locale) => locale.languageTag)),
      }))
      .then((saved) => {
        // 最初の画面を描く前に端末へ反映する。描いた後だと、既定の配色が一瞬見える。
        applyAppearance(saved.appearance);
        setSettings(saved);
      })
      .catch((error) => setFailure({ error }));
  }, []);

  // 起動時のDB初期化に失敗したらアプリとして動作できないため、例外にして、上でexportした
  // ErrorBoundary（エラー画面）に任せる。再試行（エラー画面のボタン）はこのレイアウトを
  // 作り直すので、起動処理が最初からやり直される（getServices は失敗を覚えない）。
  // Errorでない値は包む。Expo Routerの Try は、falsyな値（undefinedなど）を「エラーなし」と
  // 見て、エラー画面を出さずにレイアウトを描き直す（ソースを読んで確認。実機では未確認）。
  if (failure) throw failure.error instanceof Error ? failure.error : new Error(String(failure.error));
  // スプラッシュは、Expo Routerがナビゲーションの準備完了（下のStackを描画した後）に
  // 閉じる。そのため、ここでnullを返している間（DB初期化中）はスプラッシュが残る。
  // 失敗したときは、上のエラー画面を描画するときにExpo Routerが閉じる。
  // settings より前に別のナビゲーターを描画したり、アプリ側で
  // SplashScreen.preventAutoHideAsync() を呼んだりすると、閉じるタイミングが変わる
  // （後者はアプリ自身がhideAsync()を呼ぶ必要がある）。
  if (settings === null) return null;

  return (
    // ThemeProvider は、ナビゲーションの書体を表示言語から決めるため、I18nProvider の内側。
    <I18nProvider initialLanguage={settings.language}>
      <ThemeProvider initialAppearance={settings.appearance}>
        <StatusBar style="auto" />
        {/* iOSの戻るボタンの長押しメニューは、前の画面の題を並べる。下の画面は `(tabs)`（題を付けて
            いない画面は、ルート名がそのまま出る）で、意味のある文字にならない。Stackは浅く、
            まとめて戻るメニューも要らないので、全画面で出さない（画面ごとに指定すると、画面を足した
            ときに `(tabs)` が復活する）。 */}
        <Stack screenOptions={{ headerShown: false, headerBackButtonMenuEnabled: false }}>
          {/* 同じ曲の画面を、素早い連打で重ねて開かないようにする（`push` は、既に同じ画面が
              あっても、毎回積む）。重なると、戻る操作が増えるだけでなく、下の Edit Song は
              開いた時点の内容のままで、上で保存した内容を、下で保存して上書きしてしまう
              （iOSシミュレータで確認）。同じ画面を開こうとすると、既にある画面が最前面に出る
              （閉じずに積み直すので、その上に積んでいた画面は下に回る）。
              IDは、画面名の `[id]` を曲のIDに置き換えたもの（曲ごとに別の画面）。 */}
          <Stack.Screen name="song/new" dangerouslySingular />
          <Stack.Screen name="song/[id]/index" dangerouslySingular />
          <Stack.Screen name="song/[id]/edit" dangerouslySingular />
          {/* Show Mode も、素早い連打で重ねて開かないようにする（重なると、`×` で1枚しか閉じない）。 */}
          <Stack.Screen name="show" dangerouslySingular />
          {/* Tags・Artists・About・Open source licenses も同じ（Settings・About の行の連打で、同じ画面が重なる）。 */}
          <Stack.Screen name="tags" dangerouslySingular />
          <Stack.Screen name="artists" dangerouslySingular />
          <Stack.Screen name="about" dangerouslySingular />
          <Stack.Screen name="account" dangerouslySingular />
          <Stack.Screen name="public-profile" dangerouslySingular />
          <Stack.Screen name="public-tags" dangerouslySingular />
          <Stack.Screen name="requests" dangerouslySingular />
          <Stack.Screen name="licenses" dangerouslySingular />
        </Stack>
      </ThemeProvider>
    </I18nProvider>
  );
}
