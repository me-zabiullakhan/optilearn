import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

export default function InactiveStaffScreen() {
  const { staff } = useAuth();
  const inactiveStaff = staff.filter((member) => member.isActive === false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Inactive Staff" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {inactiveStaff.length ? (
          inactiveStaff.map((member) => (
            <View key={member.id} style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{member.name?.charAt(0) || 'S'}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{member.name}</Text>
                <Text style={styles.meta}>Teacher ID: {member.staffId || member.id}</Text>
              </View>
              <Pressable
                onPress={() => router.push({ pathname: '/staff-form', params: { id: member.id } })}
                style={styles.editButton}>
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
            </View>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No inactive staff</Text>
            <Text style={styles.emptySubtitle}>Staff marked inactive will appear here.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 14, paddingBottom: 30 },
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderLeftColor: '#9aa3b4',
    borderLeftWidth: 4,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 14,
    padding: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: { color: '#6b7280', fontSize: 20, fontWeight: '800' },
  info: { flex: 1, marginLeft: 12 },
  name: { color: '#192030', fontSize: 18, fontWeight: '800' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 42,
    minWidth: 84,
  },
  editButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: '#374151', fontSize: 18, fontWeight: '800' },
  emptySubtitle: { color: '#6b7280', fontSize: 14, marginTop: 8 },
});
