import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export function AppHeader({ title, rightAction, rightIcon, onRightPress, showBackButton = true }) {
  return (
    <View style={styles.header}>
      <View style={styles.leftWrap}>
        {showBackButton ? (
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <Ionicons color="#ffffff" name="arrow-back" size={24} />
          </Pressable>
        ) : null}
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>

      {onRightPress ? (
        <Pressable onPress={onRightPress} style={styles.iconButton}>
          {rightIcon ? (
            <Ionicons color="#ffffff" name={rightIcon} size={22} />
          ) : (
            <Text style={styles.rightText}>{rightAction}</Text>
          )}
        </Pressable>
      ) : rightAction ? (
        <Text style={styles.rightText}>{rightAction}</Text>
      ) : (
        <View style={styles.placeholder} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 74,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  leftWrap: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  iconButton: {
    padding: 6,
  },
  title: {
    color: '#ffffff',
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    marginLeft: 6,
  },
  rightText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  placeholder: {
    width: 28,
  },
});
