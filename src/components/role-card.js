import { Pressable, StyleSheet, Text, View } from 'react-native';

export function RoleCard({ item, onPress, selected }) {
  return (
    <Pressable onPress={onPress} style={[styles.card, selected ? styles.selected : undefined]}>
      <View style={styles.heading}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={[styles.badge, selected ? styles.selectedBadge : undefined]}>
          {selected ? 'Selected' : 'Tap to choose'}
        </Text>
      </View>
      <Text style={styles.description}>{item.description}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  selected: {
    borderColor: '#c2410c',
    borderWidth: 2,
  },
  heading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  badge: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '700',
  },
  selectedBadge: {
    color: '#c2410c',
  },
  description: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
  },
});
