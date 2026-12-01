-- Requests（7.6）。視聴者が公開ページから送った「この曲を歌ってほしい」を、所有者のアプリが読めるように置く。
-- 方針は docs/singfolio-publishing-backend.md §7「Requests」、§8「Requests（7.6）」。
--
-- 一度本番へ適用したマイグレーションは書き換えない。スキーマを変えるときは、次の番号のファイルを足す。
-- 親テーブル（users・identities）には触れない（0001 の注意）。ここで足すのは、users を指す子テーブルだけ。
--
-- requests: 1件が1行。視聴者は匿名で、**視聴者を指す値（IPアドレス・端末の識別子など）は、列にも持たない**。
-- - `song_id` は、公開スナップショットにある曲のID（アプリの Local Song と同じ ID）。スナップショットの曲との外部キーにはしない
--   （曲は、あとの Publish で消える・変わる。Request は、受け取った時点の曲名・アーティスト名を一緒に持つので、そのまま読める）。
-- - `song_title`・`song_artist` は、Request を受けた時点のスナップショットの値。
-- - `nickname` は、視聴者が任意で入れた30字までの文字列（空は ''）。所有者のアプリにだけ見せる。公開ページには出さない。
-- - 長さの CHECK は、アプリ（Worker）の検査をすり抜けた値への備え（length は文字数）。
-- - 行は、users の削除で消える（ON DELETE CASCADE）。Unpublish では消さない（受信済みの Request は、非公開のあいだも読める）。
-- - **書き込みの行数を増やさない**: D1 の Free は書き込み 10万行/日で、索引の行も数える。WITHOUT ROWID（TEXT の主キーに、
--   別の索引を作らせない）と、索引1つ（`user_id`, `created_at`。受信箱の件数の確認・一覧に使う）で、1件の Request は2行。
CREATE TABLE requests (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  song_id TEXT NOT NULL,
  song_title TEXT NOT NULL CHECK (length(song_title) <= 200),
  song_artist TEXT NOT NULL CHECK (length(song_artist) <= 200),
  nickname TEXT NOT NULL DEFAULT '' CHECK (length(nickname) <= 30),
  created_at INTEGER NOT NULL
) STRICT, WITHOUT ROWID;

CREATE INDEX requests_user_created ON requests (user_id, created_at);
