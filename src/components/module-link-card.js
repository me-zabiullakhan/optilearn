import { Pressable, StyleSheet, Text, View } from 'react-native';

export function ModuleLinkCard({ title, description, onPress }) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Text style={styles.arrow}>{'>'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: '#fffaf4',
    borderColor: '#fcd9bd',
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    padding: 18,
  },
  textWrap: {
    flex: 1,
    gap: 6,
  },
  title: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    color: '#6b7280',
    fontSize: 13,
    lineHeight: 19,
  },
  arrow: {
    color: '#c2410c',
    fontSize: 24,
    fontWeight: '700',
  },
});
