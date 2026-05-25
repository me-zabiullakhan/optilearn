import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

export default function TransportScreen() {
  const { transportRoutes } = useAuth();

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Manage Transport" />
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {transportRoutes.length ? (
            transportRoutes.map((route) => (
              <View key={route.id} style={styles.routeCard}>
                <Text style={styles.routeTitle}>{route.routeName}</Text>
                <Text style={styles.routeMeta}>{route.vehicleNumber}</Text>
                <Text style={styles.routeMeta}>{route.driverName} • {route.driverContact}</Text>
                <Text style={styles.routePoints}>{route.pickupPoints?.join(', ')}</Text>
                <Text style={styles.routeFee}>Monthly Fee ₹{Number(route.monthlyFee || 0).toFixed(2)}</Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No transport routes created yet.</Text>
              <Text style={styles.emptySubtitle}>Click the + button to add your first route.</Text>
            </View>
          )}
        </ScrollView>

        <Pressable onPress={() => router.push('/transport-form')} style={styles.fab}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 120 },
  routeCard: { backgroundColor: '#ffffff', borderColor: '#eceff5', borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 14 },
  routeTitle: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  routeMeta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  routePoints: { color: '#4b5563', fontSize: 14, marginTop: 8 },
  routeFee: { color: '#5146df', fontSize: 15, fontWeight: '800', marginTop: 8 },
  emptyWrap: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { color: '#6b7280', fontSize: 18, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { color: '#9aa3b4', fontSize: 14, marginTop: 8, textAlign: 'center' },
  fab: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 30, bottom: 18, height: 60, justifyContent: 'center', position: 'absolute', right: 18, width: 60 },
  fabText: { color: '#ffffff', fontSize: 34, lineHeight: 36 },
});
