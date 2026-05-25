import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';

const FEE_OPTIONS = [
  {
    title: 'Pay Fees',
    icon: 'cash-outline',
    iconSet: 'Ionicons',
    route: '/select-batch-for-fees',
  },
  {
    title: 'Fees Dues List',
    icon: 'alert-circle-outline',
    iconSet: 'Ionicons',
    route: '/fee-dues-list',
  },
  {
    title: 'Fee Collection Report',
    icon: 'document-text-outline',
    iconSet: 'Ionicons',
    route: '/fee-collection-report',
  },
];

export default function FeesScreen() {
  return (
    <ScreenShell subtitle="Open the fee collection flow, dues list, or collection reports from here." title="Fees Options">
      <View style={styles.list}>
        {FEE_OPTIONS.map((item) => (
          <Pressable key={item.title} onPress={() => router.push(item.route)} style={styles.card}>
            <View style={styles.iconWrap}>
              <FeeOptionIcon item={item} />
            </View>
            <Text style={styles.cardTitle}>{item.title}</Text>
          </Pressable>
        ))}
      </View>
    </ScreenShell>
  );
}

function FeeOptionIcon({ item }) {
  if (item.iconSet === 'Ionicons') {
    return <Ionicons color="#4f46e5" name={item.icon} size={28} />;
  }

  return <MaterialCommunityIcons color="#4f46e5" name={item.icon} size={28} />;
}

const styles = StyleSheet.create({
  list: {
    gap: 14,
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#dfe4ef',
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    padding: 18,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: '#edf0ff',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  cardTitle: {
    color: '#312e81',
    fontSize: 18,
    fontWeight: '700',
  },
});
