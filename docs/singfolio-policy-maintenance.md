# プライバシーポリシー・利用規約の保守メモ

`docs/privacy-policy.md` と `docs/terms.md` は、main に push した時点で GitHub Pages に公開される（Primer で描画。front matter は付けない）。
アカウントを出す版のリリース（WBS 7.7、2026-12-05）で、下書き（`singfolio-privacy-policy-next.md`・`singfolio-terms-next.md`）の内容を、この2つへ反映した。
このファイルは、その下書きの先頭にあった保守メモ（公開のページには出さない。`singfolio-*.md` は Jekyll の exclude で公開されない）を移したもの。
文面を変えるときは、施行日を直し、変更の内容と施行日を、施行日より前にこのページでお知らせする（利用規約 §12）。
アプリの `src/legal/legalUrls.ts` のURLと、ストア・Google の同意画面に登録したURLは、同じにする。

## プライバシーポリシー

見出しの `{#…}` は kramdown の明示的なアンカー。Google Play の「アカウントの削除」のURLは、
`https://yskms.github.io/singfolio/privacy-policy.html#delete-account` を使う（公開後に、実際にこの位置へ飛ぶことを確かめる）。
日本語の見出しにはアンカー（`#delete-account-ja`）を明示する（自動の ID は、日本語の見出しでは当てにしない）。
**`{#…}` の前には空白が要る**（空白が無いと、kramdown 2.6.1 は、`{#…}` を文字のまま出し、ID も付かない。空白を入れて描画し直して確かめた。
確かめ方は、kramdown と kramdown-parser-gfm を入れて、`Kramdown::Document.new(src, input: 'GFM').to_html` の `<h3 id=…>` を見る）。

事実の出どころ: docs/singfolio-publishing-backend.md §8（保存するもの・期限・削除・自動削除・Google/Appleのトークン）。
書いてある数字（90日・1年・30日）を変えるときは、コードの定数（`SESSION_TTL_MS`・`INACTIVE_ACCOUNT_TTL_MS`）とdocsを一緒に直す。

7.4.10: 公開機能（Public Profile・Publish。7.4）の内容を足した（「Public profile」の節。要約・保存するもの・削除・自動削除の説明も直した）。
公開ページ（7.5）が出る版と一緒に出す前提で書いている（公開ページが無いと「誰でも開ける」が成り立たない）。
7.5（公開ページ）: 「Visitors to a public profile」の節（視聴者のアクセス）を足し、取り下げの窓口（ページ末尾の「Report this page」とメール）を書いた。
公開ページは、スナップショットの `version`・`publishedAt`（最後に公開した時刻と内部の版の番号）と、曲の識別子を出さないので、
前者は「What is published」から外し、保存するものの側（R2 の公開用のコピー）に書き直した。**7.6（Requests）で曲の識別子をページに出すなら、
「What is published」の曲の項目は、そのままでよい（識別子は、すでに載せてある）。**
7.7: Request のニックネームの自由入力をやめ、動物の絵文字と色の選択式にした（不適切な言葉・個人情報が持ち主へ届かない）。公開ページが、送った曲のIDと時刻を、見る人のブラウザのローカルストレージに約24時間覚える（連打対策。サーバーへは送らない）ので、Visitors の節に書いた。
7.6（Requests）: 「Public profile」に Requests（視聴者の入力・ニックネーム・Turnstile・保存・削除）を足し、「Visitors」の「外へ読みに行かない」に、Turnstile の例外を書いた。
**Turnstile の記述は、2026-12-01 に Cloudflare の資料（Turnstile Privacy Addendum、2025-06-18 更新）と照らして直した**: Turnstile には、通常のプライバシーポリシーを補う別の文書（Addendum）があり、
Cloudflare が、見る人のブラウザの信号（IPアドレス・TLS のフィンガープリント・User-Agent・サイトキーとオリジン）を、開発者の代わりに確認へ使う（処理者）ほか、Turnstile の改善のために自分の目的でも使う（管理者）と書かれている。
両方へのリンクと、改善にも使うことを書いた。Cookie・保存領域は、Addendum は何も言っていない（Cookie の節は Cloudflare の Cookie Policy を指すだけで、Cookie Policy は Cloudflare 自身のサイトの話）。
**実測**（ヘッドレス Chrome。Cloudflare のテスト用サイトキー `1x…AA`。本番のサイトキーではない）: Cookie は0件、Cloudflare の iframe（`challenges.cloudflare.com`）のローカルストレージに `cf.turnstile.u` が1つ。ページ自身の保存領域は空。
そのため「ページは Cookie を置かない」はそのままで、Cloudflare の確認が小さな値をローカルストレージに残しうることを足した。本番のサイトキーでの実測は、していない（テスト用キーと同じとは限らない）。
**「Visitors」の節の事実（Cloudflare が扱う情報、開発者が個別の閲覧のログを持たないこと）は、アカウントを出す版のリリースの前に、実際の設定で確かめる**
（Workers Logs は無効で、`worker/test/config.test.ts` が固定している。Cloudflare のダッシュボードの解析・セキュリティのイベントに、何が出るかは、本番で見る。WBS 7.7）。
事実の出どころは §8 の「Publish と Unpublish のエンドポイント」「公開スナップショットの形と上限」「公開するタグの選び方」「Auto Publish」
「未使用のアカウントの自動削除」。公開する項目・自動削除の対象外の条件を変えるときは、ここも一緒に直す。

## 利用規約

根拠: 取り下げ・停止の権限は、公開ページの通報（「Report this page」。docs §8「公開ページ（7.5）」）と、公開ページの取り下げの手順（運営者の判断）の法的な裏付け。
Apple のガイドライン 1.2（ユーザー生成コンテンツ）の備え（禁止する内容・通報・対応・連絡先）にもなる。書式と条文の組み立ては、同じ作者の別アプリの利用規約に倣った。
**法律の専門家の確認は受けていない下書き**。免責・責任の範囲の条文（日本の消費者契約法の求めに合わせた書き方）は、リリースの前に、読み直す。
事実の出どころは、プライバシーポリシーの下書き（公開されるもの・自動削除・Requests）。そちらの数字・仕様を変えたら、ここも直す。
