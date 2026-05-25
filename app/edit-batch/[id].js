import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { BatchForm } from '@/src/components/batch-form';
import { useAuth } from '@/src/context/auth-context';

export default function EditBatchScreen() {
  const { id } = useLocalSearchParams();
  const { batches, updateBatch } = useAuth();
  const batch = batches.find((item) => item.id === id);

  const handleSubmit = async (payload) => {
    try {
      await updateBatch(id, payload);
    } catch (error) {
      Alert.alert('Update failed', error?.message || 'Could not update batch in cloud.');
      throw error;
    }
  };

  if (!batch) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#ffffff" name="arrow-back" size={28} />
          </Pressable>
          <Text style={styles.headerTitle}>Edit Batch</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Batch not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Batch</Text>
      </View>

      <BatchForm
        initialValues={batch}
        mode="edit"
        onSubmit={handleSubmit}
        onSuccessConfirm={() => router.replace('/batches')}
        submitBusyLabel="UPDATING..."
        submitLabel="UPDATE BATCH"
        successSubtitle="Your batch details have been updated successfully."
        successTitle="Batch Updated Successfully"
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    paddingBottom: 16,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  backButton: {
    marginRight: 12,
    padding: 2,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  emptyText: {
    color: '#5b6373',
    fontSize: 16,
    fontWeight: '700',
  },
});
