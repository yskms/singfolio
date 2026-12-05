# Singfolio ストア掲載情報

App Store（iOS）と Google Play（Android）の掲載文・申告の内容。掲載文は、English（既定）と
日本語の2言語。仕様の正は、要件定義・画面設計・`privacy-policy.md`。機能を変えたら、ここも直す。

-   掲載文に書くのは、アプリにある機能だけ。採点・ランキング・歌唱分析・楽曲再生・SNS・公開プロフィール・
    リクエスト（将来機能）は書かない（要件定義 §7）。
-   候補（Suggestions）で、入力した曲名・アーティスト名を Apple へ送ることは、掲載文にも、
    プライバシーの申告にも書く（`privacy-policy.md`）。商標の都合で、掲載文に「iTunes」「Apple Music」
    とは書かない（画面の表記は `Suggestions from Apple`）。

## 1. 共通

| 項目 | 内容 |
|---|---|
| アプリ名 | Singfolio |
| タグライン | Your songs, ready to sing. / 歌える曲を、ひとつの場所に。 |
| カテゴリ | App Store: Music（副: Lifestyle） / Google Play: Music & Audio |
| サポートURL・マーケティングURL | `https://yskms.github.io/singfolio/` |
| プライバシーポリシーURL（英語・日本語共通） | `https://yskms.github.io/singfolio/privacy-policy.html` |
| 提供者 | yskms |
| 価格・内課金・広告 | 無料。アプリ内課金なし。広告なし |
| 言語 | English（既定）・日本語 |

サポートURL・プライバシーポリシーURLは、GitHub Pages（このリポジトリの `docs/`）で公開する。
`docs/index.html`（日本語は `docs/ja/index.html`）と `docs/privacy-policy.md` が、それぞれのページになる。
`docs/_config.yml` の `exclude` で、他の docs（仕様・WBS・このファイル・ブランド資料）は、サイトには公開しない。アプリの
About にも、プライバシーポリシーへのリンクがある（`src/legal/legalUrls.ts`）。公開後に、2つのURLが
開けることと、他の docs（`.html`・`.md`・画像）が404になることを確認した。プライバシーポリシーは、
`.md` のソースも同じ名前（`privacy-policy.md`）で取れる（中身はHTMLの元で、リポジトリにも出ている）。
docs の構成や `_config.yml` を変えたときは、ストアに入れる前に、同じ確認をやり直す。

## 2. App Store（iOS）

文字数の上限は、App Store Connect の制限（名前・サブタイトルは30、プロモーション用テキストは170、
説明は4000、キーワードは100、いずれも文字数）。

### English

-   **Name**: `Singfolio`
-   **Subtitle**: `Your songs, ready to sing.`
-   **Promotional Text**: `Keep every song you can sing, are practicing, or want to sing in one place. Add tags, note your key, and show your repertoire to anyone.`
-   **Keywords**: `karaoke,repertoire,setlist,songs,singer,song list,practice,key,vocal,acoustic,music`
-   **Description**:

```text
Singfolio is a repertoire manager for people who sing: at karaoke, for acoustic sets, on streams, or on stage. It keeps track of what you can sing, not how well you scored.

THREE LISTS, ONE PLACE
• Ready: songs you can sing
• Practice: songs you're working on
• Want: songs you'd like to sing

EVERYTHING A SINGER NEEDS
• Add songs with a title and an artist. Suggestions appear as you type (optional)
• Note your own key for each song, and see it right in the list
• Add tags like "Ballad" or "Duet", and filter by them
• Keep private notes that only you can see
• Search by title or artist, and sort the list your way
• Filter by Practice to see the songs you're working on, and move one to Ready with a tap when you've got it

SHOW MODE
Hand your phone to a friend and let them see what you can sing. Show Mode lists your Ready songs by artist, with search and tag filters. It shows nothing private: no keys, no notes, no editing.

PUBLIC PAGE (OPTIONAL)
Sign in with Apple or Google to publish your Ready songs on a web page at singfolio.app/your-name. Choose a display name, a bio, and the tags you want to show. My Key, private notes, and status are never published. Visitors can send you a song request from the page, and you read them in the app. Unpublish any time.

PRIVATE BY DESIGN
• Everything works without an account
• No ads, no tracking
• Your song list stays on your device unless you choose to publish
• Suggestions are optional. They send only what you type in Title and Artist to Apple to find matches, and you can turn them off in Settings

Light and dark mode. English and Japanese.

No scores. No rankings. Just what you can sing.
```

### 日本語

-   **名前**: `Singfolio`
-   **サブタイトル**: `歌える曲を、ひとつの場所に。`
-   **プロモーション用テキスト**: `歌える曲・練習中の曲・歌いたい曲を、ひとつの場所に。タグやキーのメモで整理して、レパートリーをそのまま人に見せられます。`
-   **キーワード**: `カラオケ,レパートリー,持ち歌,歌,曲リスト,弾き語り,歌配信,練習,キー,タグ,セットリスト`
-   **説明**:

```text
Singfolioは、歌う人のためのレパートリー管理アプリです。カラオケ、弾き語り、歌配信、ライブで。管理するのは歌の点数ではなく、自分が何を歌えるか。

3つのリストを、ひとつの場所に
• 歌える: 歌える曲
• 練習中: 練習している曲
• 歌いたい: 歌ってみたい曲

歌う人に必要なものを
• 曲名とアーティストで曲を追加。入力中に候補が出ます（オフにもできます）
• 曲ごとに、自分のキーをメモ。一覧でもひと目で確認
• 「バラード」「デュエット」などのタグを付けて、絞り込み
• 自分だけが見られる非公開メモ
• 曲名・アーティストで検索、好きな順に並び替え
• 「練習中」で絞り込んで、練習中の曲を一覧。歌えるようになったら、ワンタップで「歌える」へ

SHOW MODE
スマートフォンを友だちに見せて、歌える曲を伝えられます。Show Modeは「歌える」曲をアーティストごとに並べ、検索とタグの絞り込みができます。キーも非公開メモも出ず、編集もできません。

公開ページ（任意）
AppleまたはGoogleでサインインすると、「歌える」曲を singfolio.app/あなたの名前 のWebページで公開できます。表示名・自己紹介・見せるタグを選べます。キー・非公開メモ・ステータスは公開されません。公開ページを見た人から曲のリクエストを受け取り、アプリで確認できます。公開は、いつでも取りやめられます。

プライベートな設計
• アカウントがなくても、すべての機能が使えます
• 広告なし、トラッキングなし
• 曲のリストは、公開しないかぎり、端末の中だけに保存
• 候補は任意です。曲名・アーティストの入力欄に入力した文字だけを、候補を探すためにAppleへ送ります。設定でオフにできます

ライトモード・ダークモードに対応。日本語・英語で使えます。

点数も、ランキングもありません。歌えるものだけを。
```

### リリースノート（1.0.0）

-   English: `First release.`
-   日本語: `初回リリース。`

### リリースノート（1.1.0）

Google Play は1言語あたり500文字まで。App Store の「このバージョンの新機能」にも同じ文面を使う。

```text
New in 1.1.0
• Optional account: sign in with Apple or Google. Your songs stay on your device and are never uploaded unless you publish.
• Public page: share your Ready songs at singfolio.app/your-name. Choose a display name, a bio, and which tags to show. My Key, private notes, and status are never published.
• Requests: visitors can request a song from your page, and you read them in the app.
• Auto Publish (optional): keep your page up to date as you edit.
• Terms of Use added to About.
```

```text
1.1.0の新機能
• アカウント（任意）: AppleまたはGoogleでサインインできます。曲は端末に保存されたままで、公開しないかぎりアップロードされません。
• 公開ページ: 「歌える」曲を singfolio.app/あなたの名前 で公開できます。表示名・自己紹介・公開するタグを選べます。キー・非公開メモ・ステータスは公開されません。
• リクエスト: 公開ページを見た人から曲のリクエストを受け取り、アプリで確認できます。
• 自動公開（任意）: 編集に合わせて公開ページを更新します。
• Aboutに利用規約を追加しました。
```

### 年齢指定（Age Rating）

質問には、すべて「なし」と答える。**「広告（Advertising）」は「いいえ」**（広告を表示しない）。
ユーザーが作る内容は端末内にとどまり、他の人へ共有されないため、「ユーザー生成コンテンツ」も
「いいえ」。「制限のないWebアクセス」も「いいえ」（アプリ内にブラウザを持たない。
プライバシーポリシーは外部のブラウザで開く）。結果は 4+。

候補（Suggestions）の曲名は、Apple の楽曲カタログのまま出る。検索の `explicit` は指定しない
（`explicit=No` を足さない）。実測（2026年10月、米国・日本ストアで、ラップなどそれぞれ8つの検索）では、指定しなくても
`trackExplicitness` が `explicit` の曲は返らず（`cleaned` / `notExplicit` だけ）、`explicit=No` を
足しても結果は同じだった。審査で、候補に出る曲名を指摘されたら、年齢指定を見直す。

### 輸出コンプライアンス

`app.json` の `ios.config.usesNonExemptEncryption: false`（通信は標準のHTTPSだけで、独自の暗号化は
無い）。App Store Connect の質問にも、同じ答え（免除される暗号化のみ）で答える。

### App Review のメモ

App Store Connect の「App Review に関する情報」の「メモ」（4,000文字まで）に、次の英文を入れる（1.1.0 向けに、アカウント・
公開ページ・Requests を含む内容に直した。1.0.0 の文面は、ここを書き換える前の履歴にある）。アカウントは任意で、審査用のデモアカウントは
不要なので、「サインインが必要です」はオフ。連絡先は利用者のもの。審査する人に、通信の一覧と、試し方を伝える。

```text
Singfolio is a repertoire manager for people who sing. All songs are stored on the device. An account is optional: nothing in the app requires one, and signing in does not upload any songs.

Network use, all optional:
1. "Suggestions" (Settings tab > Suggestions, on by default). While the user types in the Artist or Title field, the typed text is sent to Apple's public iTunes Search API to show suggestions. Nothing else is sent, and nothing is sent when the switch is turned off. Suggestions are only an input aid: the user can always type any artist and title and save them.
2. Account (Settings tab > Account): Sign in with Apple or Sign in with Google. A reviewer can sign in with their own Apple Account and delete the account from the same screen (Delete account asks for the same sign-in again). The server stores only an opaque account identifier and when it was last used; it stores no name or email address. Accounts unused for one year are deleted automatically, except accounts with a published profile. Deleting an account does not delete songs, which stay on the device.
3. Public profile (Profile tab > Public Profile, after signing in). The Display Name, Bio, and username the user types, their songs marked Ready (title and artist), and the tags they choose to make public are shown on a web page at singfolio.app/<username>. Nothing is published until the user taps Publish Now, and Unpublish Profile removes it. My Key, private notes, and status are never sent. Delete account also removes the published profile.
4. Song requests: a visitor to a public page can send the owner a song request, chosen from the owner's songs, with an optional animal icon and color picked from a fixed list. There is no free text, and no replies or comments. Only the owner can read and delete requests, in the app. The form on the page uses Cloudflare Turnstile (loaded only when a visitor taps Request).

No demo account is needed: nothing requires an account, and a reviewer can try the public profile with their own Apple Account.

How to try the app:
1. Songs tab > "+" > enter an artist and a title > Save.
2. Songs tab > tap the Practice or Want tile to filter. Each row then has a button that moves the song to the next status.
3. Profile tab > "Show My Songs" opens Show Mode, a read-only list of the Ready songs (it never shows keys or notes).
4. Settings tab: appearance, language (English / Japanese), Suggestions, tags, artists, Account, About.

The app has no ads, no in-app purchases, and no tracking. Privacy policy: https://yskms.github.io/singfolio/privacy-policy.html
```

### App プライバシー（App Privacy）

Apple へ送る検索語があるため、次の1項目を申告する。他は「収集しない」。

| データの種類 | 収集 | ユーザーに紐付け | トラッキング | 目的 |
|---|---|---|---|---|
| 検索履歴（Search History） | する | しない | しない | アプリの機能 |

-   検索語は、曲名・アーティスト名の入力欄に入力した文字（`privacy-policy.md`）。識別子は付けない
    ので、ユーザーには紐付かない。
-   アカウント・広告ID・位置情報・連絡先・購入履歴・診断データなどは、取得しない。

## 3. Google Play（Android）

文字数の上限は、Play Console の制限（アプリ名は30、簡単な説明は80、詳細な説明は4000）。

### English

-   **App name**: `Singfolio`（App Store と同じ。補足の語は付けない。検索への効きは、公開後の実際の
    検索を見てから、必要なら変える）
-   **Short description**: `Manage the songs you can sing, are practicing, and want to sing.`
-   **Full description**: App Store の Description（§2）と同じ文（見出しの大文字は、そのまま使ってよい）。
-   **Release notes (1.0.0)**: `First release.`

### 日本語

-   **アプリ名**: `Singfolio`
-   **簡単な説明**: `歌える曲・練習中の曲・歌いたい曲を、ひとつの場所で管理するアプリ。`
-   **詳細な説明**: App Store の説明（§2）と同じ文。
-   **リリースノート（1.0.0）**: `初回リリース。`

### アプリのコンテンツの申告

-   **広告**: 広告を含まない。
-   **ターゲット ユーザー**: 13歳以上（子供向けではない。13歳未満を含めない）。
-   **コンテンツのレーティング（IARC）**: 暴力・性的な表現・不適切な言葉・薬物・ギャンブルなどは、すべて
    「なし」。ユーザー間のやり取りも、位置情報の共有も、ユーザー生成コンテンツの共有も、無い。
-   **健康アプリの申告**: 健康に関する機能は無い（「健康に関する機能が一切ない」を選ぶ）。
-   **データ セーフティ**: 下の表。

| データの種類 | 収集 | 共有 | 目的 | 任意か |
|---|---|---|---|---|
| アプリのアクティビティ > アプリ内の検索履歴 | する | する（Apple） | アプリの機能 | 任意（設定の「候補」で、オフにできる） |

-   他のデータの種類は、収集も共有もしない。
-   データは、転送中に暗号化される（HTTPS）。
-   開発者はこのデータを受け取らず、保持しない。削除をリクエストする手段は、設けない。
-   プライバシーポリシーのURLは、§1のもの。

## 4. スクリーンショット・フィーチャーグラフィック

フィーチャーグラフィック・スクリーンショットは作成済み（WBS 6.3）。

-   **Google Play のフィーチャーグラフィック**: 1024×500（JPEG または 24ビットPNG。透過なし）。
    `assets/play-feature-graphic-1024x500.png`。ロゴとキャッチコピーを横に並べた元の画像（2048×768）を
    0.53倍に縮め、1024×500 のキャンバスの中央に置いて作った（比率が違うため、引き伸ばしも切り詰め
    もしない）。色は、ブランドの色に塗り直している（背景は Mint `#C9FCED`、マークは Purple `#9C70FE`、
    ワードマークは Text Primary `#17171A`、キャッチコピーは Text Secondary `#71717A`。元の画像は、
    背景が白に近く、マークの紫が約 `#A781EE` と明るく、文字が青みがかっていた）。輪郭の混ざり具合は
    保ち、元の画像にあったかすかなムラは消している。背景をミントにしたのは、アイコン（ミントの上の
    紫のマーク）と揃えるため。ストアのページは白（ダークモードでは暗い色）で、白い背景だと画像の縁が
    ページに溶けて、ダークモードでは白い板になる。
    アプリアイコンの 512×512 は、`assets/play-store-icon-512.png`。
-   **App Store 用の横長の素材**: 3840×1646（24ビットPNG、透過なし）。`assets/app-store-artwork-3840x1646.png`。
    Google Play のフィーチャーグラフィックと同じ色・同じロゴで、ロゴは拡大せず、まわりの余白だけを
    広げた（ロゴは幅の約36%）。Apple の「App Store asset best practices」
    （`https://developer.apple.com/app-store/asset-best-practices/`）の素材に使う。このページには
    3840×1646 の記載が無く（Product page header・Search results asset などは、Apple が配る
    テンプレートの寸法に従う）、どの素材にどの寸法かは、提出時にテンプレートで確認する。
-   **スクリーンショット**: Songs・Song Detail・Add Song・Practice（Songs を Practice で絞った画面。行の `→ Ready`
    のボタン付き）・Show Mode・Settings（ダーク表示。外観・言語・候補・Tags・Artists・About が並ぶ）の6枚を、
    English と日本語で用意した。見出し・補足つきで、`assets/store-screenshots/` にある（ファイル名は
    `01-songs`・`02-detail`・`03-add`・`04-practice`・`05-show`・`06-settings`）。Songs の行の My Key、Add Song の
    入力順（Artist → 読み → Title）、タブ（Songs / Profile / Settings）は、現在のアプリの画面。Song Detail・Show Mode は、
    見た目が変わっていないので、以前の撮影画像のまま。ブランドの色と書体（Inter / Noto Sans JP。`assets/fonts/`）を使い、
    採点や順位を連想させる表現は使わない。
    -   **撮影画像**は、App Store 用が `raw/{en,ja}/`（iOS シミュレータ。iPhone 18 Pro、1206×2622）、
        Google Play 用が `raw-android/{en,ja}/`（Android エミュレータ。1080×2424）。`scripts/store-screenshots/compose.sh`
        が、見出し・補足・背景を合成して、`ios/` と `play/` に出す（生成物は手で編集しない）。
    -   **App Store** 用は 1320×2868（`ios/`）。App Store Connect の「Dynamic Island (large)」。App Store Connect の
        必須は「Dynamic Island (medium)」（6.1インチ、1179×2556）の1枚以上で、Apple の仕様ページ
        （2026年10月に確認）は、「UI が各サイズで一貫していれば、必要な最高の解像度だけ出せば、App Store Connect が
        小さい大きさへ縮小する」としている。1320×2868 だけで 1179×2556 の枠が埋まるかは、提出のとき、
        App Store Connect にアップロードして確かめる。埋まらなければ、`compose.sh` に 1179×2556 の出力を足す。
    -   **Google Play** 用は 1080×1920（`play/`。9:16）。Play は長辺が短辺の2倍までなので、Android の撮影画像
        （比率 約2.24）もそのまま使えず、別のキャンバスに合成している。下端は、画像をはみ出させて切るが、切り口が
        ボタンや行の途中に当たらないよう、余白の帯に合わせて画像の大きさを少し変える（`find_cut.py`）。
    -   **Android エミュレータへの日本語の入力**: Gboard に、日本語（QWERTY）のキーボードを足す（設定 → On-screen keyboard →
        Gboard → Languages → Add keyboard → 日本語 → QWERTY → Done）。足したあと、ソフトキーボードの地球儀キーで日本語に
        切り替え、ローマ字を `adb shell input text` で送ると、かなになり、変換の候補が出る。候補を押して確定する
        （先頭の候補で、アーティストは「灯火の庭」になった）。エミュレータを停止すれば、この設定は消える。
        クリップボードの共有・エミュレータコンソールの `event text`・ADBKeyBoard は、使えなかった。
    -   **背景**は、Mint `#C9FCED` と Lavender `#EEE5FF` を交互にし（1〜5枚目）、6枚目だけ Purple `#9C70FE`。
        Lavender は Purple を白に約18%混ぜた派生色（ブランド表にはない）。白に近い中立色は、白いストアの
        ページで画像の縁が消える（白との差が 1.09:1）ので、背景にしない。見出しは Text Primary `#17171A`。
        補足は `#52525B`（Text Secondary `#71717A` は、Mint の上で 4.29:1、Lavender の上で 3.98:1 と、AA の
        4.5 に足りないため、濃くした）。6枚目の補足だけ `#17171A`（Purple の上では、グレーが読めない）。
    -   **曲名・アーティスト名はすべて架空**（`scripts/store-screenshots/seed.py` が、撮影用のDBへ入れる）。
        実在のアーティスト・曲を、画面に出さない。第三者の素材（App Store 5.2.1）に当たらないためと、
        実在の人名を、許可なく宣伝の画像に載せないため。足すときは、`check_names.py`（Apple の検索 API の
        `entity=musicArtist`）で、同じ名前のアーティストが居ないことを確かめる（`Marlo Vance`・`Luna Quill`・
        `Hollis Gray` など、架空のつもりの名前が、実在した）。曲名は、実在の曲と偶然一致してもよい。
        **アプリの文言の中の例示は、この規則の対象外**（読みの欄の補足文の `The Beatles`。画面に出るデータ
        ではなく、使い方の説明で、宣伝に実在の名前を載せるものではない。決定済み。レビューで指摘されても、
        直さない）。
    -   **候補（Suggestions）が出ている画面は、スクリーンショットにしない**。候補は Apple のカタログの実在の曲
        で、避けられない。Add Song は、候補をオフにして、`seed.py` の `ADD_SONG` の値を手で入力した画面にしている
        （入力した文字が、撮影中に Apple へ送られることも避ける）。候補があることは、掲載文で伝える。
        入力の順は、アプリと同じ（Artist → 読み → Title）。アーティストは、登録済みの名前（`ADD_SONG` の `artist`。
        `seed.py` の曲にも出る）を、登録済みのアーティストの候補（端末内だけ）から選ぶ。**読み**の欄に、登録済みの
        読みが入った状態を写す（`seed.py` の `READINGS`）。候補を選ぶと、曲名にフォーカスが移る。続けて、曲名・
        キー（`半音を上げる` を2回）・タグ・メモを入れる。日本語の Add Song では、アーティストは読み（`tomoshibi`）を
        打って、読みで一致した候補（`灯火の庭`）を選び（読みの検索の機能も写る）、曲名はローマ字を打って変換する。
    -   **撮り直す画面**は、見た目が変わった画面だけでよい（残りは、`raw/`・`raw-android/` の画像を、そのまま
        使う。`compose.sh` は、同じ入力から同じ画像を作る）。読みの欄・並び替えのボタン・Artists の行が増えたとき
        （Add Song・Show Mode・Profile）と、入力順・My Key の列・Practice タブの廃止・Profile と Settings の分離
        のとき（Songs・Add Song・Practice の画面・Settings。`06-profile` は `06-settings` に改名）に、撮り直した。
        **Add Song は、読みの欄があって画面が長く、English・日本語とも、Private Note が写らない**（iOS はタグまで。
        Android の撮影画像は、Private Note の見出しの手前まで）。Google Play 用（9:16。下を切る）は、**My Key までで、
        タグも写らない**。そのまま撮り、見出しの補足文（`Artist, title, key, tags, and notes.` など）は、写っていない
        項目（タグ・メモ）も挙げる。補足文は、アプリでできることの説明で、画面に写るものとは一致しない（許容している）。
        Settings の画面は、下半分が空く（項目が6つだけ）が、見出しの目的（ライト/ダーク、言語）は、上半分で伝わる。
    -   **撮影の手順**（再現できるよう、使ったコマンドを残す）:
        -   Release ビルドで撮る（debug は、LogBox が写り、ダーク表示の配色も変わる）。撮影用のデータは、アプリを止めて、
            DB を `seed.py` で入れ替える（`seed.py <en|ja> <DB> [light|dark] [on|off]`）。
        -   iOS: ステータスバーを `xcrun simctl status_bar <UDID> override --time 9:41 --batteryState charged
            --batteryLevel 100 --wifiBars 3 --cellularBars 4 --operatorName ''` で揃え、撮影後に `status_bar <UDID> clear`
            で戻す。撮影は `xcrun simctl io <UDID> screenshot`。
        -   Android: ステータスバーはデモモード（`settings put global sysui_demo_allowed 1` のあと、
            `am broadcast -a com.android.systemui.demo -e command` に、`enter`・`clock -e hhmm 0941`・
            `battery -e level 100 -e plugged false`・`network -e wifi show -e level 4 -e fully true`・
            `network -e mobile hide`・`notifications -e visible false` を順に渡す。戻すときは `exit` と
            `settings delete global sysui_demo_allowed`）。撮影は `adb exec-out screencap -p`。
            DB は、`adb exec-out run-as com.yskms.singfolio cat files/SQLite/singfolio.db` で取り出して `seed.py` で
            入れ替え、`adb push` → `run-as ... cp` で戻す。`run-as` は debuggable なアプリにしか使えず、エミュレータ
            （production ビルド）は `adb root` も使えないので、`android/app/build.gradle`（prebuild の生成物）の
            `release` に、一時的に `debuggable true` を足して Release ビルドする（開発者向けの機能は、
            React Native 側の設定で、debuggable でも有効にならない）。撮影のあとは、この行を消し、
            `grep debuggable android/app/build.gradle` が何も出さないことを確かめる（消し忘れた debuggable な AAB は、
            Play Console が受け付けない）。ストア提出用のビルドの前にも、もう一度確かめる。
-   App Store は、1枚から10枚。JPEG・PNG、透過なし。サイズの仕様は、提出のとき、App Store Connect で最新の
    ものを確認する（上の「App Store 用」）。
-   Google Play は、スマートフォン用に2〜8枚（JPEG または 24ビットPNG。辺は320〜3840px。長辺は短辺の2倍まで）。
    9:16 の 1080px 以上を4枚以上出すと、おすすめの掲載の対象になる。

## 5. この内容が前提にしていること

-   候補（Suggestions）の外部検索が、アプリに入っていること。入れない場合（`src/services/index.ts` の
    `catalogFetch` を外した場合）は、プライバシーポリシー・掲載文・プライバシーの申告から、Apple へ送る
    記述を外す（WBS 6.5）。
-   公開機能（公開プロフィール・リクエスト）は、v1.0に含まれない。
-   アカウント（Settings の Account）は、v1.0には出ていない。アカウントを出す版（1.1.0。7.7）から出す（`ACCOUNT_ENABLED` のゲートは 7.7 で外した）。
    アカウントを出す版の申告・文面は、§6 に下書きしてある。§2・§3 は、アカウントを出す版を審査に出す前に、§6 の内容に直す。

## 6. アカウントを出す版の申告・文面（7.3.12 の下書き。反映は、アカウントを出す版のリリースのとき）

アカウント（AppleまたはGoogleでのサインイン。任意。曲は送らない）を出す版で、ストアの申告と文面を直す点。7.3.13 の確認用ビルド
（TestFlight・内部テスト）はリリースしない。アカウントを出す版の時期は決めていない。
§2・§3 の申告は、アカウントを出す版を審査に出す**前**に、ここの内容に直す。
プライバシーポリシー・利用規約は、7.7（2026-12-05）で `docs/privacy-policy.md`・`docs/terms.md` に反映した（保守メモは `docs/singfolio-policy-maintenance.md`）。
サーバーが保存するもの・保存期間・削除は、`docs/singfolio-publishing-backend.md` §8 が正。

**公開機能（7.4。Public Profile・Publish）を含む版の申告も、ここに足した（7.4.10）。** 公開ページ（7.5）が出る版と一緒に出す前提。
**7.5（公開ページ。視聴者のアクセス）**: 見る人から、アプリ側で集めるものは増えない（公開ページは Cookie・解析・外部への読み込みを持たず、検索とタグの絞り込みは見る人のブラウザの中で動く。
Cloudflare が配信と不正対策のために、リクエストの情報を処理する。開発者は、個別の閲覧のログを持たない）。見る人は、アプリの利用者ではないので、App プライバシー・データ セーフティの
対象は変わらないと見ている（提出の画面の質問文で確かめる）。ポリシーには「Visitors to a public profile」として書いた。
**7.6（Requests。視聴者の入力・Turnstile）**: 公開ページを見る人（アプリの利用者ではない）が、曲を選んで持ち主へ送れる（任意で、動物の絵文字と色を、決められた一覧から選ぶ。**自由入力は無い**。7.7）。
サーバーは、曲・曲名とアーティスト名・名前（動物と色）・時刻を、持ち主のアカウントに紐付けて保存する（1アカウント500件まで。持ち主だけが、アプリで読み・消せる。公開ページには出さない）。
**IPアドレスなど、視聴者を指す値は、保存しない**。見る人が「Request」を押したときだけ、ブラウザが Cloudflare Turnstile（自動プログラムの確認）を読み込み、Cloudflare が処理する
（ふだんの閲覧では、外へ何も読みに行かない）。アプリが、持ち主から集めるものは増えない（Requests の画面は、受信箱を読み、消すだけ）。
**申告で決めること（提出の画面の質問文を読んで）**: 見る人が選んだ名前（動物と色）を、「収集するデータ」に数えるか。保存して持ち主に紐付けるが、決められた一覧の値だけで、見る人の文章でも個人情報でもない（7.7 で自由入力をやめた）。
数えるなら「その他のユーザーコンテンツ」に含める案（下の表の同じ行に、見る人の入力として書き足してある）。Turnstile（Cloudflare）が見る人のブラウザから受け取る情報は、
アプリの利用者のデータではなく、開発者は受け取らない（Cloudflare の Turnstile Privacy Addendum と照らして、ポリシーの記述を直した。2026-12-01）。ポリシーに書いた（Public profile の「Requests from visitors」・Visitors の「Sending a request」）。
公開機能を含まない版（アカウントだけ）を先に出すなら、「公開される内容」と、公開に関する行（下で「公開機能」と付けたもの）は外す。

### 共通

-   **削除の窓口**: プライバシーポリシーの「アカウントの削除」の節（英語 `#delete-account`、日本語 `#delete-account-ja`）。
    連絡先は `yskms.studio@gmail.com`（メール）。アプリ内の削除（Settings > Account > Delete account）が主で、メールは手順の案内まで。
    運営者は、メールからアカウントを引けない（メールアドレスも名前も保存しない）ので、サインインできない人は、1年の自動削除を待つ
    （**公開ページのあるアカウントは自動削除の対象外**なので、サインインできない人の公開ページは、自動では消えない。下の「公開機能」）。
    ポリシーにそのまま書いた。
-   **保存期間**: 削除するまで、または最後に使ってから1年（公開ページのあるアカウントは、公開をやめるか削除するまで）。削除後も、D1の自動の復旧履歴に最大30日残りうる
    （[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。Freeは7日、Paidは30日）。
-   サーバーが受け取るが保存しないもの: Googleのトークンの `email`・`name`・`picture` など（`sub` だけを読む）。
    Appleは、名前もメールも求めない（スコープが空）。
-   **公開機能: 公開される内容**（Publish したとき。誰でも開ける公開ページに載る）: Display Name・Bio（利用者が入力した文字）、`username`（最初の公開の前に決める。変更できない）、
    ステータスが Ready の曲の曲名・アーティスト・曲のID・並び順、利用者が公開に選んだタグ（既定は全部非公開）。**公開しないもの**: My Key・Private Note・ステータス（Practice・Want の曲は
    曲ごと公開しない）・選んでいないタグ・アカウントの識別子。いずれも、サーバーに、最初から送らない（許可リストで作る。§8「公開スナップショットの形と上限」）。
-   **公開機能: 削除したあとに残るもの**: `username` だけ。ユーザーIDと結びつけずに残し、ほかの人が取れないようにする（配ったURLが、別の人のページを指さないため）。
    公開をやめると（Unpublish）、公開用のコピーは消えるが、`username` と、最後の Display Name・Bio の控えは、アカウントが削除されるまで（自分での削除、または
    1年使わなかったときの自動削除。公開をやめたアカウントは、自動削除の対象外ではなくなる）残る。
    アカウントの削除では、公開用のコピーも、控えも、届いた Request も消える（`username` を除く）。公開をやめても、受信済みの Request は、持ち主が消すまで残る（読める）。**Play の「データの削除」の申告は、この残るものを書く**。ポリシーにそのまま書いた。

### App Store（iOS）

-   **App プライバシー**（アカウントを出す版）: 次の項目を申告する。他は「収集しない」。

| データの種類 | 収集 | ユーザーに紐付け | トラッキング | 目的 |
|---|---|---|---|---|
| 検索履歴（Search History） | する | しない | しない | アプリの機能 |
| ユーザーID（User ID） | する | する | しない | アプリの機能 |
| その他のユーザーコンテンツ（Other User Content）。公開機能 | する | する | しない | アプリの機能 |

    -   ユーザーIDは、サーバーが保存する、AppleまたはGoogleが付ける識別子（`sub`）と、公開機能の `username`（利用者が決める。画面名・ハンドルに当たる）。アカウントに紐付く。
    -   その他のユーザーコンテンツは、公開機能（Publish）で送る **Display Name**・Bio・Ready の曲の曲名とアーティスト・公開タグの名前。公開ページに載り、アカウントに紐付く。
        **あわせて、見る人が公開ページから送る Request（曲・任意の動物と色。7.6・7.7）**。持ち主のアカウントに紐付けて保存し、持ち主だけが読む（公開ページには載らない）。
        Display Name は、**まずここに入れておく**（どの種類にも入らない状態を作らない）。
    -   **決めること（提出の画面で、データの種類の説明文を読んで）**: 利用者が Display Name に実名を入れうる。Apple の「名前（Name）」に当たるかは、説明文で確かめる
        （当たると決めたときだけ、Display Name を「名前」へ移し、表に「名前」の行を足す。当たらないなら、このまま。サーバーは Display Name を、
        アカウントの名前とは別の、利用者が打った文字として保存する。Play は「名前（Display Name）」の行で申告するので、両ストアの扱いが違ってよいかも、提出のときに確かめる）。
    -   名前・メールアドレスは、サーバーが保存しないので、収集に数えない（トークンの中を通るだけ）。Appleの定義で「収集」にならないことを、
        申告の画面の説明文で、提出のときに確かめる。
    -   **決めること（SDK のマニフェスト）**: 下の「SDK のプライバシーマニフェスト」参照。Googleのサインインを iOS に入れる限り、この表で足りるかを決める必要がある。
-   **Sign in with Apple**: ガイドライン 4.8 は、サードパーティのログインを出すアプリに、プライバシーに配慮したログイン（Sign in with Apple が該当する）を
    同等に出すことを求める。Apple のボタンは `AppleAuthenticationButton`（OSの部品）を使っている。
-   **アカウントの削除（5.1.1(v)）**: アカウントを作れるアプリは、アプリ内で削除を始められることが必要。Settings > Account > Delete account（再認証つき）。
-   **App Review のメモ**: §2 の英文に、反映済み（アカウント・公開ページ・Requests。下は、その元になった下書き）:

```text
An account is optional. Nothing in the app requires one, and signing in does not upload any songs. Settings tab > Account offers Sign in with Apple and Sign in with Google. A reviewer can sign in with their own Apple Account and delete the account from the same screen (Delete account asks for the same sign-in again). The server stores only an opaque account identifier and when it was last used; it stores no name or email address. Accounts unused for one year are deleted automatically, except accounts with a published profile. Deleting an account does not delete songs, which stay on the device.

Optionally, a signed-in user can publish a public profile (Profile tab > Public Profile). The Display Name, Bio, and username they type, their songs marked Ready (title and artist), and the tags they choose to make public are then shown on a web page at singfolio.app/<username>. Nothing is published until the user taps Publish Now, and Unpublish Profile removes it. My Key, private notes, and status are never sent. Delete account also removes the published profile.
```

    審査用のデモアカウントは不要（アカウントが無いと使えない機能が無い。公開は、審査員が自分のAppleアカウントで、username を決めて試せる）。「サインインが必要です」はオフのまま。
    公開機能を含まない版では、後半の段落（Optionally, ...）は書かない。
-   **年齢指定（Age Rating）**: **見直す**。v1.0 は、ユーザーが作る内容が端末内にとどまるので「ユーザー生成コンテンツ」を「いいえ」にしていたが、公開機能では、利用者が入力した文字
    （Display Name・Bio・曲名・タグ）が、公開ページで他の人に見える。提出の画面の質問文を読んで、「ユーザー生成コンテンツ」などの答えを決める（Yes にすると、
    ガイドライン 1.2 の要件が関わるかを、審査の見立てとして `../singfolio-private` に書いた）。公開ページには、視聴者どうしのやり取りは無い。**7.6 の Requests は、匿名の視聴者から持ち主への一方向のメッセージ**（曲と、決められた一覧から選ぶ動物と色だけ。**視聴者の自由入力は無い**（7.7）。持ち主だけが読み、削除できる。
    返信・コメント・DM の機能は無い）。質問文の「ユーザー間のやり取り」「ユーザーが作る内容」の答えは、これを前提に読んで決める。
    「制限のないWebアクセス」は、アプリ内にブラウザを持たないので「いいえ」のまま（公開ページを開く `Open Page`（7.5.3）は、端末の外部のブラウザで開くので変わらない。アプリ内のブラウザで開くなら見直す）。

### Google Play（Android）

-   **データ セーフティ**（アカウントを出す版）:

| データの種類 | 収集 | 共有 | 目的 | 任意か |
|---|---|---|---|---|
| アプリのアクティビティ > アプリ内の検索履歴 | する | する（Apple） | アプリの機能 | 任意（設定の「候補」で、オフにできる） |
| 個人情報 > ユーザーID | する | しない | アプリの機能・アカウント管理 | 任意（サインインしなければ、収集しない） |
| 個人情報 > 名前、メールアドレス | する（一時的に処理） | しない | アカウント管理 | 任意（Googleでサインインしたときだけ） |
| アプリのアクティビティ > その他のユーザー作成コンテンツ。公開機能 | する | しない（利用者が公開する） | アプリの機能 | 任意（公開しなければ、収集しない） |
| 個人情報 > 名前（Display Name）。公開機能 | する | しない（利用者が公開する） | アプリの機能 | 任意（公開するときだけ） |

    -   **ユーザーID**に、公開機能の `username` も含む（Play の「ユーザーID」は、アカウント名も含むと読む。フォームで確かめる）。
    -   **その他のユーザー作成コンテンツ**: 公開機能（Publish）で送る Bio・Ready の曲の曲名とアーティスト・公開タグの名前。公開ページに載る。
        **あわせて、見る人が公開ページから送る Request（曲・任意の動物と色。7.6・7.7）**。持ち主のアカウントに紐付けて保存し、持ち主だけが読む。見る人はアプリの利用者ではないので、
        「収集」に当たるかは、フォームの質問文で確かめる（当たるとして、この行に含める案）。
    -   **名前（Display Name）の行**: 利用者が打つ文字で、実名とは限らないが、入れうる。上の「名前、メールアドレス（一時的に処理）」の行とは別で、こちらは**保存する**
        （サーバーが、最後に公開した Display Name・Bio を控えとして持つ）。データの種類をどれに当てるかは、フォームで確かめる。
    -   「共有」: 利用者が自分で公開するデータは、サービス提供者や第三者への転送ではなく、利用者の操作で公開する、と読む。Playの定義は、申告のときに確かめる。

    -   **名前・メールアドレスの行（一時的な処理）**: Googleのトークン（`email`・`name`・`picture`）は、サーバーに届く。保存せず、ログにも出さず、`sub` だけを読む。
        Play の「収集」は、端末の外へ送ることを指す。Playの資料は、リアルタイムの要求を処理する間だけメモリに置くデータ（一時的な処理）も、フォームの回答には
        含めるよう求め、条件を満たせば、公開のデータ セーフティには出ない、としている（参照した資料は版が古い可能性がある。現行のコンソールで確かめる）。
        プロフィール写真（`picture`。URL）も同じ扱いで、データの種類（写真）をどれに当てるかは、フォームで確かめる。Appleは「保存しないリアルタイムの処理」を収集としない。
        Androidだけの申告で、iOSの表には入れない（上の「名前・メールアドレスは、サーバーが保存しないので、収集に数えない」）。
    -   「共有」は、サービス提供者（運用先のCloudflare）の処理を除く扱い。AppleまたはGoogleのサインインを使うことは、サービスの利用で、共有に当たるかは、Playの定義を、申告のときに確かめる。
    -   データは、転送中に暗号化される（HTTPS）。
    -   **削除をリクエストする手段**: アプリ内（Settings > Account > Delete account）は、ある。**Webの窓口は、実態として案内のみ**で、Webから削除を
        リクエストして実行させることは、できない。ポリシーの節（`#delete-account`）には、メールの連絡先と、アプリ内の手順、サインインできない人は
        1年の自動削除を待つこと（公開ページのあるアカウントは除く。その人は、公開ページ末尾の「Report this page」のリンク（メールが開く。7.5 で置いた）か、ページのアドレスと理由をメールで送る。個別に判断する。
        **「運営者は、メールからアカウントを引けないので、案内まで」という見立ては、公開ページのあるアカウントでは前提が変わる**: `username` から `profiles` を引けば、
        アカウントを特定できる。ただし依頼者が持ち主かは確かめられない。窓口を決めるときの論点は backend docs §8「残るリスク」）、
        保存期間（最大30日の復旧履歴）、削除後に残る `username` が書いてある。メールは、手順の案内までで、運営者は、メールからアカウントを引けない
        （メールアドレスも名前も保存しない）。Playは、Webの窓口に、アプリを入れ直させずに、削除をリクエストできることを求める（Play Console ヘルプ
        「Understanding Google Play's app account deletion requirements」。自動でなくてよく、単純なフォームと後日の対応でもよい、とされる）。
        **この窓口が要件を満たすと読まれるかは、未確認。「設ける」と申告する前に、実態どおりか確かめる。**
    -   **窓口が足りないと指摘されたときの案**（アカウントを出す版を決めるときに選ぶ）: (1) 案内と自動削除で通るか、審査の返事で確かめる（`../singfolio-private` の審査メモ）。
        (2) 公開Web（7.5。`singfolio.app`）に、**サインインして削除するページ**を置く。WorkerのAppleのWebフロー（Services ID）と `POST /auth/delete` があるので、
        AppleとGoogleでWebからサインインし直して削除できる。アプリを入れずに、本人確認つきで、実際に削除を実行できる。(3) メールアドレスを保存して引く案は、採らない
        （個人情報の保存が増える）。
-   **Google サインインの同意画面（Google Auth Platform。アカウントを出す版のリリースまでに）**: 公開状態を「本番環境」にする。アプリ名・サポートメール・ホームページ・
    プライバシーポリシーのURLが要る（ホームページは検証済みのドメインに置く、とGoogleの資料にある。`yskms.github.io` が条件を満たすかは、資料に書かれていない。
    満たさないなら、`singfolio.app`（7.5 の公開Web）にポリシーを置く）。基本のスコープ（`openid`・`email`・`profile`）だけなので、機密のスコープの検証は不要
    （Googleの資料。テストユーザー以外で入れるかは、7.3.13 で確かめる）。ロゴを付けない間は、同意画面にアプリ名ではなくドメインが出る。
-   **ターゲット ユーザー**: 変わらない。
-   **コンテンツのレーティング**（IARC の質問）と、**ユーザー作成コンテンツ（UGC）の申告**: 公開機能を含む版は、**見直す**。利用者が入力した文字が、公開ページで他の人に見える。
    質問文を読んで答える（iOS の年齢指定と同じ理由）。公開ページには、視聴者どうしのやり取りは無い。7.6 の Requests は、匿名の視聴者から持ち主への一方向のメッセージ（曲と、決められた一覧から選ぶ動物と色だけ。視聴者の自由入力は無い（7.7）。
    持ち主だけが読み、削除できる。返信・コメント・DM の機能は無い）。質問文の「ユーザー間のやり取り」の答えは、これを前提に読んで決める。
-   **アプリ内で一部のデータだけを削除する手段**: 「公開をやめる」（Public Profile > Unpublish Profile）で、公開用のコピーを消せる（アカウントは残る）。
    Play のフォームで、アカウント全体の削除とは別の手段として申告できるかは、フォームで確かめる。残るもの（`username`・控えの Display Name・Bio）は、上の「削除したあとに残るもの」のとおり書く。

### SDK のプライバシーマニフェスト（iOS。読み直した版: 2026-11-18）

`ios/Pods/` の `PrivacyInfo.xcprivacy` を読んだ（GoogleSignIn 10.1.0・AppAuth 3.0.0・GTMSessionFetcher・GoogleUtilities 8.1.5 など）。
`expo-apple-authentication` は、Pod に独自のマニフェストを持たない（Apple のシステム機能）。

-   トラッキング: どれも `NSPrivacyTracking` は `false`、トラッキングのドメインは無い。
-   必須理由APIの宣言: UserDefaults（GoogleSignIn・GTMSessionFetcher・GoogleUtilities）、ファイルのタイムスタンプ（GoogleUtilities）。自分のコードは、これらを使っていない。
-   **GoogleSignIn 10.1.0 のマニフェストは、収集するデータ種別を、多く宣言している**（すべて、ユーザーに紐付く・トラッキングしない）: 名前、メールアドレス、電話番号、
    おおまかな位置情報、ユーザーID（目的: アプリの機能・分析）、デバイスID（分析）、その他の利用状況（分析）、その他のデータ（アプリの機能・分析）。
    これは Google の SDK が宣言する、Google 側の扱い。アプリのサーバーが保存するものではない。
-   **決める（アカウントを出す版のリリースの前。ユーザーの判断）**: App プライバシーの表を、(A) 上の表の3項目だけにする（Googleのサインインで Google が扱うデータは、Google が
    ユーザーと直接やり取りする自分のサービスの範囲、と読む）、(B) SDK のマニフェストの種別も申告する（サードパーティのコードが収集するデータも、申告の対象という
    Apple の説明に沿う。ラベルは大きくなる）、(C) iOS の Google サインインを外し、iOS は Apple のみにする（Apple のサインインを出していれば、4.8 の求めは満たす。
    Android は Apple と Google のまま）。判断の前に、Apple の「App プライバシーの詳細」の、サードパーティのパートナーのデータについての説明を、提出の画面で読み直す。
    (A) は、読みが分かれうるので、根拠を確かめずに採らない。
    **決定（2026-12-01）: (C) は採らない。iOS でも Google サインインを付ける方針は変えない**（外して入れ直すと、手間と App プライバシーの回答が二重になる）。**(A) か (B) かは、
    同じ SDK を使う別アプリを先に審査に出して、その結果を見てから決める**（指摘されたら (B) へ足す。回答は、新しい版を出さずに直せる、と読んでいる。現行の画面で確かめる）。
    **決定（2026-12-04）: (A)。表の3項目だけを申告し、SDK のマニフェストは写さない。** 同じ SDK・同じ「名前・メールをサーバーが保存しない」立場の別アプリが、(A) の形の申告で、
    iOS の審査を2回通った（1.0.0 は 2026-12-03、1.0.1 は 2026-12-04 に公開。申告への指摘は無かった）。**通過は、適合の証明ではない**（審査が申告の中身を詳しく見たとは限らない）ので、
    **指摘されたら (B) へ足す**（回答は、新しい版を出さずに直せる、と読んでいる。提出の画面で確かめる）。提出の前に、Apple の「App プライバシーの詳細」の説明文を、提出の画面で読み直す。
-   Android は、Play services の `Credential Manager`・`googleid` を使う。データ セーフティで、これらが収集するデータをどう扱うかは、Google の説明
    （Play services のデータの開示）を、提出のときに読み直して決める。
