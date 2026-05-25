import { StyleSheet, Text, View } from 'react-native';

export function FeatureGrid({ items }) {
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <View key={item.title} style={styles.card}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.description}>{item.description}</Text>
          <Text style={styles.status}>{item.status}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: '#fffaf4',
    borderColor: '#fcd9bd',
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  title: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  description: {
    color: '#6b7280',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  status: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffedd5',
    borderRadius: 999,
    color: '#9a3412',
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 6,
    textTransform: 'uppercase',
  },
});
