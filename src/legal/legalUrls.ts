// アプリから開く、法務のページのURL。GitHub Pages（このリポジトリの `docs/`）で公開する。
// App Store の審査は、プライバシーポリシーへのリンクを、ストア掲載情報とアプリの中の両方に
// 求める（App Store Review Guidelines 5.1.1(i)）。ストアに入れるURLは `docs/singfolio-store-listing.md`
// と同じにする（`legalUrls.test.ts` が、`docs/privacy-policy.md` との対応を確認する）。

export const PRIVACY_POLICY_URL = 'https://yskms.github.io/singfolio/privacy-policy.html';

// 利用規約（アカウントを出した版から。公開ページ・Requests・取り下げ・停止の根拠）。Google の同意画面の「アプリケーション利用規約」にも
// 同じURLを登録する。Aboutに、プライバシーポリシーと並べて出す。
export const TERMS_OF_USE_URL = 'https://yskms.github.io/singfolio/terms.html';

// アーティストの読みの辞書の出どころ（MusicBrainz）。About に載せ、ブラウザで開く行にする。
// 辞書はコアデータ（CC0）から作っていて、帰属表示は求められないが、出どころを示す。
export const MUSICBRAINZ_URL = 'https://musicbrainz.org/';
