import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { parseRequestNickname } from '../src/domain/requestNickname';
import type { RequestedSong, ViewerRequest } from '../src/domain/types';
import { formatDateTime } from '../src/i18n/dateTime';
import { requestErrorMessageKey, type RequestErrorMessageKey } from '../src/i18n';
import { requestNicknameLabel } from '../src/i18n/requestNicknameLabel';
import { getServices } from '../src/services';
import { ActionButton } from './ActionButton';
import { decorative } from './decorative';
import { EmptyState } from './EmptyState';
import { useI18n } from './i18n';
import { RequestAvatar } from './RequestAvatar';
import { Text } from './Text';
import { useTheme } from './theme';

/**
 * Requests 画面（`app/requests.tsx`）の中身。公開ページを見た人が送った「この曲を歌ってほしい」を、曲ごと（件数の多い順）に並べる。
 * 1件ずつ、またはその曲の分をまとめて消せる（歌ったあとの片付け）。名前は、視聴者が選んだ動物と色（自由入力ではない）。
 *
 * **読むのは、画面を開いたときと、引いて更新したときだけ**（バッジの件数のために、Profile の表示や起動時に読まない）。読むのは認証つきの
 * 通信で、サーバーの「最後に使った時刻」が進む（公開していないアカウントの自動削除の基準。端末の中だけの利用では進めない決まり）。
 * 失敗は、ErrorBoundary に伝えず、画面の中で出す（通信の失敗は、起こりうる）。
 */
export function RequestsSection() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  const [groups, setGroups] = useState<RequestedSong[] | undefined>(undefined);
  const [loadError, setLoadError] = useState<RequestErrorMessageKey | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // 消している最中の Request の ID・曲の ID。同じ操作の連打が重ならないようにする（state は再描画まで古いので、参照でも持つ）。
  const [deleting, setDeleting] = useState<ReadonlySet<string>>(new Set());
  const deletingRef = useRef(new Set<string>());
  const mountedRef = useRef(true);
  const loadingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = async (pullToRefresh: boolean) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    if (pullToRefresh) setRefreshing(true);
    try {
      const { requests } = await getServices();
      const loaded = await requests.list();
      if (!mountedRef.current) return;
      setGroups(loaded);
      setLoadError(null);
    } catch (error) {
      if (mountedRef.current) setLoadError(requestErrorMessageKey(error));
    } finally {
      loadingRef.current = false;
      if (mountedRef.current) setRefreshing(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, []);

  const startDeleting = (key: string): boolean => {
    if (deletingRef.current.has(key)) return false;
    deletingRef.current.add(key);
    setDeleting(new Set(deletingRef.current));
    return true;
  };
  const stopDeleting = (key: string) => {
    deletingRef.current.delete(key);
    if (mountedRef.current) setDeleting(new Set(deletingRef.current));
  };

  const failed = (error: unknown) => {
    if (!mountedRef.current) return;
    Alert.alert(t('requests.deleteFailedTitle'), t(requestErrorMessageKey(error)), [{ text: t('common.ok') }]);
  };

  const removeRequest = async (request: ViewerRequest) => {
    if (!startDeleting(request.id)) return;
    try {
      const { requests } = await getServices();
      await requests.remove(request.id);
      // サーバーで消えたので、その分を画面からも外す（読み直さない。通信を増やさない）。
      if (mountedRef.current) {
        setGroups((current) =>
          current
            ?.map((group) =>
              group.songId === request.songId
                ? { ...group, requests: group.requests.filter((r) => r.id !== request.id) }
                : group,
            )
            .filter((group) => group.requests.length > 0),
        );
      }
    } catch (error) {
      failed(error);
    } finally {
      stopDeleting(request.id);
    }
  };

  const removeSong = async (group: RequestedSong) => {
    if (!startDeleting(group.songId)) return;
    try {
      const { requests } = await getServices();
      // 画面に見せている最新の Request までを消す。読んだあとに届いた分は、消さずに残る（次に読み直したときに出る）。
      await requests.removeSong(group.songId, (group.requests[0] as ViewerRequest).createdAt);
      if (mountedRef.current) setGroups((current) => current?.filter((g) => g.songId !== group.songId));
    } catch (error) {
      failed(error);
    } finally {
      stopDeleting(group.songId);
    }
  };

  const confirmRemoveRequest = (request: ViewerRequest) => {
    Alert.alert(t('requests.deleteTitle'), t('requests.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('requests.delete'), style: 'destructive', onPress: () => void removeRequest(request) },
    ]);
  };
  const confirmRemoveSong = (group: RequestedSong) => {
    Alert.alert(t('requests.clearTitle'), t('requests.clearMessage', { title: group.title }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('requests.delete'), style: 'destructive', onPress: () => void removeSong(group) },
    ]);
  };

  // 最初の読み込みが終わるまでは何も出さない（失敗したときは、下で、メッセージと再試行を出す）。
  if (groups === undefined && loadError === null) return null;

  if (groups === undefined && loadError !== null) {
    return (
      <View style={[styles.errorScreen, { backgroundColor: colors.background }]}>
        <Text style={[styles.note, { color: colors.textPrimary }]}>{t(loadError)}</Text>
        <ActionButton label={t('requests.retry')} onPress={() => void load(false)} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}
      data={groups ?? []}
      keyExtractor={(group) => group.songId}
      // 引いて更新（認証つきの通信）。
      refreshing={refreshing}
      onRefresh={() => void load(true)}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={[styles.note, { color: colors.textSecondary }]}>{t('requests.intro')}</Text>
          {loadError !== null && (
            // 読み直しの失敗。前の一覧は、そのまま出し続ける。
            <Text accessibilityRole="alert" style={[styles.note, { color: colors.error }]}>
              {t(loadError)}
            </Text>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <SongRequests
          group={item}
          busyKeys={deleting}
          onRemoveRequest={confirmRemoveRequest}
          onRemoveSong={confirmRemoveSong}
        />
      )}
      ListEmptyComponent={<EmptyState title={t('requests.empty.title')} message={t('requests.empty.message')} />}
    />
  );
}

/** 曲ごとのまとまり。曲名・アーティスト・件数、Request（ニックネームと日時）、その曲の分をまとめて消す操作。 */
function SongRequests({
  group,
  busyKeys,
  onRemoveRequest,
  onRemoveSong,
}: {
  group: RequestedSong;
  busyKeys: ReadonlySet<string>;
  onRemoveRequest: (request: ViewerRequest) => void;
  onRemoveSong: (group: RequestedSong) => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const clearing = busyKeys.has(group.songId);
  return (
    <View style={[styles.group, { borderBottomColor: colors.border }]}>
      <View style={styles.groupHeader}>
        <View style={styles.titles}>
          <Text role="heading" style={[styles.title, { color: colors.textPrimary }]}>
            {group.title}
          </Text>
          <Text style={[styles.artist, { color: colors.textSecondary }]}>{group.artist}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: colors.selected }]}>
          <Text style={[styles.badgeLabel, { color: colors.onSelected }]}>
            {t('requests.requestCount', { count: group.requests.length })}
          </Text>
        </View>
      </View>

      {group.requests.map((request) => {
        const nickname = parseRequestNickname(request.nickname);
        const name = requestNicknameLabel(nickname, t);
        const busy = busyKeys.has(request.id) || clearing;
        return (
          <View key={request.id} style={styles.line}>
            <RequestAvatar nickname={nickname} />
            <View style={styles.lineText}>
              <Text style={[styles.nickname, { color: colors.textPrimary }]}>{name}</Text>
              <Text style={[styles.time, { color: colors.textSecondary }]}>{formatDateTime(request.createdAt)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('requests.deleteLabel', { name, title: group.title })}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              hitSlop={8}
              onPress={() => onRemoveRequest(request)}
              style={({ pressed }) => [styles.iconButton, { opacity: busy ? 0.4 : pressed ? 0.6 : 1 }]}
            >
              <Ionicons name="trash-outline" size={22} color={colors.textSecondary} {...decorative} />
            </Pressable>
          </View>
        );
      })}

      {group.requests.length > 1 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('requests.clearSongLabel', { title: group.title })}
          accessibilityState={{ disabled: clearing }}
          disabled={clearing}
          onPress={() => onRemoveSong(group)}
          style={({ pressed }) => [styles.clear, { opacity: clearing ? 0.4 : pressed ? 0.6 : 1 }]}
        >
          <Text style={[styles.clearLabel, { color: colors.error }]}>{t('requests.clearSong')}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: 8, paddingTop: 16, paddingBottom: 8 },
  note: { fontSize: 14, lineHeight: 20 },
  errorScreen: { flex: 1, padding: 16, gap: 16 },
  group: { paddingVertical: 12, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  groupHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 },
  titles: { flexShrink: 1, paddingBottom: 4 },
  title: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  artist: { fontSize: 14, lineHeight: 20 },
  badge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 },
  badgeLabel: { fontSize: 13, lineHeight: 20, fontWeight: '700' },
  line: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  lineText: { flexShrink: 1, flexGrow: 1 },
  nickname: { fontSize: 15, lineHeight: 22 },
  time: { fontSize: 12, lineHeight: 16 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  clear: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  clearLabel: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
});
