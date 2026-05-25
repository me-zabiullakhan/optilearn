import { StyleSheet, Text, View } from 'react-native';

export function SummaryCard({ item }) {
  return (
    <View style={styles.card}>
      <View style={[styles.dot, { backgroundColor: item.accent }]} />
      <Text style={styles.label}>{item.label}</Text>
      <Text style={styles.value}>{item.value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fffaf4',
    borderColor: '#fcd9bd',
    borderRadius: 22,
    borderWidth: 1,
    minWidth: '47%',
    padding: 16,
  },
  dot: {
    borderRadius: 999,
    height: 12,
    marginBottom: 10,
    width: 12,
  },
  label: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '700',
  },
  value: {
    color: '#111827',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 8,
  },
});
