import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import type { RequestNickname } from '../src/domain/requestNickname';
import { decorative } from './decorative';
import { Text } from './Text';
import { useTheme } from './theme';

const SIZE = 36;

/**
 * Request の視聴者の名前の見た目（動物の絵文字を、選んだ色の円に載せる）。匿名・知らない値は、灰色の円に人のアイコン。
 * 装飾なので読み上げから外す（名前の文字は、隣の `requestNicknameLabel`）。
 * 色の円は、ライト・ダークで同じ値（明るさが中間で、絵文字が読める。`worker/src/requestNickname.ts` の表と同じ）。
 */
export function RequestAvatar({ nickname }: { nickname: RequestNickname | null }) {
  const { colors } = useTheme();
  const fill = nickname?.color?.hex ?? colors.surface;
  return (
    <View style={[styles.circle, { backgroundColor: fill, borderColor: colors.border }]} {...decorative}>
      {nickname === null ? (
        <Ionicons name="person-outline" size={20} color={colors.textSecondary} {...decorative} />
      ) : nickname.animal === null ? null : (
        // 絵文字は OS の絵文字フォントで出る。行の高さを固定して、縦の位置がずれないようにする。
        <Text style={styles.emoji}>{nickname.animal.emoji}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 20, lineHeight: 24, textAlign: 'center' },
});
