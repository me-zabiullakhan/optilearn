import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

export default function ActiveStaffScreen() {
  const { staff } = useAuth();
  const activeStaff = staff.filter((member) => member.isActive !== false);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Active Staff" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {activeStaff.map((member) => (
          <View key={member.id} style={styles.card}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{member.name?.charAt(0) || 'S'}</Text>
            </View>
            <View style={styles.info}>
              <Text style={styles.name}>{member.name}</Text>
              <Text style={styles.meta}>Teacher ID: {member.staffId || member.id}</Text>
              <Text style={styles.meta}>{member.batches?.join(', ') || 'No batch assigned'}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                onPress={() => router.push({ pathname: '/staff-form', params: { id: member.id } })}
                style={styles.editButton}>
                <Text style={styles.editButtonText}>Edit</Text>
              </Pressable>
            </View>
          </View>
        ))}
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
    borderLeftColor: '#5146df',
    borderLeftWidth: 4,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 14,
    padding: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#e7e7ff',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: { color: '#5146df', fontSize: 20, fontWeight: '800' },
  info: { flex: 1, marginLeft: 12 },
  name: { color: '#192030', fontSize: 18, fontWeight: '800' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  actions: { justifyContent: 'center' },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 42,
    minWidth: 84,
  },
  editButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
});
