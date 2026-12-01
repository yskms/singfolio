// アプリ内で扱う曲・タグのモデル。UI・Service・Repositoryが共有する。
// DBのカラム（snake_case）との対応は docs/singfolio-data-model.md を参照。

export const SONG_STATUSES = ['ready', 'practice', 'want'] as const;
export type SongStatus = (typeof SONG_STATUSES)[number];

export function isSongStatus(value: unknown): value is SongStatus {
  return SONG_STATUSES.some((status) => status === value);
}

/** 外観の設定。`system` は端末の設定に従う（既定）。 */
export const APPEARANCES = ['system', 'light', 'dark'] as const;
export type Appearance = (typeof APPEARANCES)[number];

export function isAppearance(value: unknown): value is Appearance {
  return APPEARANCES.some((appearance) => appearance === value);
}

/**
 * 表示言語（言語の設定そのもの。`Appearance` と違い、`system` は無い）。端末の言語は、初回起動で
 * これのどれかに当てはめて保存する（src/i18n の `deviceLanguage`）。
 * 足すときは、src/i18n の文言と、app.json の expo-localization の
 * `supportedLocales`（ios）にも足す（後者は `npm test` が食い違いを検出する）。
 */
export const LANGUAGES = ['en', 'ja'] as const;
export type Language = (typeof LANGUAGES)[number];

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

/**
 * アカウントのログイン手段（公開機能。iOS・Androidとも、AppleとGoogle）。Workerの `provider` と同じ文字列。
 * 同じ人でも手段が違えば別のアカウントになる（自動ではつながない。docs/singfolio-publishing-backend.md §8）。
 */
export const AUTH_PROVIDERS = ['apple', 'google'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

export function isAuthProvider(value: unknown): value is AuthProvider {
  return AUTH_PROVIDERS.some((provider) => provider === value);
}

/**
 * 公開プロフィール（Workerの `Profile`。docs/singfolio-publishing-backend.md §8「公開プロフィールのエンドポイント」）。
 * サーバーが持つ、アカウントの公開の状態。端末は、`version` を `baseVersion` にして Publish する。
 */
export interface PublicProfile {
  /** 確保した公開URLの名前（小文字の英数字と `_` の3〜20字。変更できない） */
  username: string;
  /** Publish と Unpublish のたびに+1する整数（0 は一度も Publish していない） */
  version: number;
  /** 公開中か */
  published: boolean;
  /** 最後に Publish した時刻（Unixエポックのミリ秒）。非公開なら `null` */
  publishedAt: number | null;
  /** 最後に Publish した Display Name（まだなら空） */
  displayName: string;
  /** 最後に Publish した Bio（まだなら空） */
  bio: string;
}

/**
 * 視聴者が公開ページから送った Request 1件（7.6）。受け取った時点の曲名・アーティスト名を持つ（あとの Publish で曲が変わっても読める）。
 * 視聴者は匿名で、`nickname` は視聴者が任意で選んだ動物と色（`"fox:red"` の形。選ばなければ空。自由入力ではない。`requestNickname.ts`）。所有者のこの画面にだけ出し、公開ページには出さない。
 */
export interface ViewerRequest {
  id: string;
  /** 公開スナップショットにあった曲の ID（Local Song と同じ ID。端末の曲が消えていても、Request は残る） */
  songId: string;
  title: string;
  artist: string;
  nickname: string;
  /** 受け取った時刻（Unixエポックのミリ秒） */
  createdAt: number;
}

/** 曲ごとにまとめた Request。Requests 画面の1行。 */
export interface RequestedSong {
  songId: string;
  /** 最後に受け取った Request の曲名・アーティスト名 */
  title: string;
  artist: string;
  /** 新しい順 */
  requests: ViewerRequest[];
}

/**
 * 最後に Publish したあとの、公開する曲の変更の数（「N unpublished changes」。7.4.9a）。曲ごとに1つと数える
 * （曲名・アーティスト・公開タグのどれが変わっても、その曲は1つ）。並びの変化と、Display Name・Bio の下書きは数えない。
 */
export interface UnpublishedChanges {
  /** 公開していない曲が、公開の対象になった（新しく Ready になった、追加された） */
  added: number;
  /** 公開した曲の、曲名・アーティスト・公開タグが変わった */
  changed: number;
  /** 公開した曲が、公開の対象でなくなった（Ready でなくなった、削除された） */
  removed: number;
  /** 上の合計 */
  total: number;
}

export interface Tag {
  id: string;
  name: string;
  /** 作成日時（Unixエポックのミリ秒） */
  createdAt: number;
}

/**
 * 公開ページに出すタグを選ぶ画面（Public Tags）の1行。`Tag` に公開の属性は持たせず、選択は別に持つ
 * （`public_tags`。docs/singfolio-data-model.md）。
 */
export interface PublicTagChoice {
  id: string;
  name: string;
  /** 公開に選んでいるか（選んだタグは、Ready の曲に付いているところに出る） */
  isPublic: boolean;
  /** このタグが付いた Ready の曲の数（選んだときに、公開ページに出る曲の数） */
  readySongCount: number;
}

/** 端末内の曲（Local Song）。公開用のモデルとは別（My Key・Private Noteを持つ）。 */
/**
 * アーティスト。曲は、アーティストを1つ持つ（`Song.artistId`）。同じアーティストの曲は、
 * 名前と読みを共有する（読みは、アーティストごとに1か所）。曲が1つも無くなったアーティストは、
 * 自動で消える。
 */
export interface Artist {
  /** UUID */
  id: string;
  /** 表示する名前（正規化した形）。同じアーティストかは、`artistNameKey` で判定する */
  name: string;
  /**
   * 読み（並び替え用の名前）。空にならない。日本語は、かな（日本語の設定のときの入力の規則は
   * `readingProblem`）。英語は、`The` を除いた名前など、自由。並び替えは、これで行う。
   */
  reading: string;
  /** 登録日時（Unixエポックのミリ秒） */
  createdAt: number;
}

/** Artists 画面の一覧の行。 */
export interface ArtistSummary extends Artist {
  /** このアーティストの曲数（1以上） */
  songCount: number;
}

export interface Song {
  /** UUID */
  id: string;
  title: string;
  /** アーティストの名前（`Artist.name`） */
  artist: string;
  artistId: string;
  /** アーティストの読み（`Artist.reading`）。並び替え・検索に使う */
  artistReading: string;
  status: SongStatus;
  /** My Key。原曲からの半音差。`0` = Original */
  keyOffset: number;
  /** 非公開メモ。空文字 = メモなし */
  privateNote: string;
  /** タグ名の昇順（ASCIIの大文字小文字は区別しない） */
  tags: Tag[];
  /** 登録日時（Unixエポックのミリ秒） */
  createdAt: number;
  /** 最終更新日時（同上）。ユーザーが曲に対して行った編集で更新する */
  updatedAt: number;
}

/**
 * Show Mode に出すタグ。`Tag` に項目が増えても、人に見せる画面へ自動で届かないよう、必要な
 * 項目（`id` と `name`）だけを持つ（Serviceが、この2つだけを取り出して渡す）。
 */
export type ShowTag = Pick<Tag, 'id' | 'name'>;

/**
 * Show Mode に出す曲。人に見せる画面なので、管理用の情報（My Key・Private Note・ステータス）を
 * 型の上でも持たない（画面に出せないようにする。`Song` をそのまま渡さない）。アーティストは、
 * 曲の上の見出し（`ArtistGroup`）に出す。
 */
export interface ShowSong {
  id: string;
  title: string;
  tags: ShowTag[];
}

/** Show Mode の、同じアーティストの曲のまとまり（見出しは `artist`）。 */
export interface ArtistGroup {
  artist: string;
  songs: ShowSong[];
}

/** Show Mode の並び。`artist` はアーティスト別（既定）、`title` は曲名順の一覧。 */
export type ShowSort = 'artist' | 'title';

/**
 * Show Mode の曲名順の一覧の行。アーティストの見出し（`ArtistGroup`）が無いので、行にアーティスト
 * を持つ。`ShowSong` に `artist` を足さないのは、アーティスト別のときの行に要らないため。管理用の
 * 情報は、`ShowSong` と同じく持たない。
 */
export interface ShowListedSong extends ShowSong {
  artist: string;
}

export type SongSortKey = 'title' | 'artist' | 'createdAt' | 'updatedAt';
export type SortDirection = 'asc' | 'desc';

/** 曲一覧の絞り込み・並び順。指定した条件はすべて満たす曲だけを返す（AND）。 */
export interface SongListQuery {
  status?: SongStatus;
  /** このタグが付いた曲だけ（1つのみ。複数タグの絞り込みは未対応） */
  tagId?: string;
  /** 曲名またはアーティストに含まれる文字列 */
  search?: string;
  /** 既定は `updatedAt` の降順 */
  sortBy?: SongSortKey;
  direction?: SortDirection;
}

/**
 * Add / Edit Song の曲の候補（曲名 / アーティスト）。保存する曲ではなく、選ぶと入力欄に
 * 入る文字列。由来（外部の候補か）も外部IDも持たない。
 */
export interface SongSuggestion {
  title: string;
  artist: string;
  /** 同じ（曲名, アーティスト）の曲が既にある（重複登録は止めない。印を付けるだけ） */
  registered: boolean;
}
