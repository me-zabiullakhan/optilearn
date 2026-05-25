import { Alert, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { BatchForm } from '@/src/components/batch-form';
import { useAuth } from '@/src/context/auth-context';

export default function NewBatchScreen() {
  const { addBatch } = useAuth();

  const handleSubmit = async (payload) => {
    try {
      await addBatch(payload);
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Could not save batch to cloud.');
      throw error;
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>New Batch</Text>
      </View>

      <BatchForm
        onSubmit={handleSubmit}
        onSuccessConfirm={() => router.replace('/batches')}
        submitBusyLabel="SAVING..."
        submitLabel="SAVE BATCH"
        successSubtitle="Your batch has been saved and added to the academy list."
        successTitle="Batch Saved Successfully"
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
});
