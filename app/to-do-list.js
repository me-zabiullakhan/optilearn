import { useMemo, useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppHeader } from '@/src/components/app-header';
import { SelectField } from '@/src/components/select-field';
import { useAuth } from '@/src/context/auth-context';

export default function ToDoListScreen() {
  const { tasks, addTask, updateTask, staff } = useAuth();
  const [activeTab, setActiveTab] = useState('Pending');
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignedTo, setAssignedTo] = useState('Unassigned');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showPriorityPicker, setShowPriorityPicker] = useState(false);
  const [showAssigneePicker, setShowAssigneePicker] = useState(false);

  const filteredTasks = useMemo(
    () => tasks.filter((task) => task.status === activeTab),
    [activeTab, tasks]
  );

  const handleSave = async () => {
    if (!title.trim()) {
      return;
    }

    await addTask({
      title: title.trim(),
      description: description.trim(),
      category: category || 'General',
      priority,
      assignedTo,
      status: 'Pending',
      createdAt: new Date().toISOString().split('T')[0],
    });

    setTitle('');
    setDescription('');
    setCategory('');
    setPriority('Medium');
    setAssignedTo('Unassigned');
    setShowModal(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="To-Do List" />
      <View style={styles.container}>
        <View style={styles.tabRow}>
          {['Pending', 'Completed'].map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabButton, active && styles.activeTab]}>
                <Text style={[styles.tabText, active && styles.activeTabText]}>{tab}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filteredTasks.length ? (
            filteredTasks.map((task) => (
              <View key={task.id} style={styles.taskCard}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.taskDescription}>{task.description || 'No description'}</Text>
                <Text style={styles.taskMeta}>
                  {task.priority} • {task.assignedTo}
                </Text>
                {task.status === 'Pending' ? (
                  <Pressable
                    onPress={() => updateTask(task.id, { status: 'Completed' })}
                    style={styles.completeButton}>
                    <Text style={styles.completeButtonText}>Mark Completed</Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No {activeTab.toLowerCase()} tasks.</Text>
              <Text style={styles.emptySubtitle}>Click the + button to add one.</Text>
            </View>
          )}
        </ScrollView>

        <Pressable onPress={() => setShowModal(true)} style={styles.fab}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>

      <Modal animationType="fade" transparent visible={showModal}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Task</Text>
            <TextInput onChangeText={setTitle} placeholder="Task Title" placeholderTextColor="#9aa3b4" style={styles.input} value={title} />
            <TextInput
              multiline
              numberOfLines={4}
              onChangeText={setDescription}
              placeholder="Description (optional)"
              placeholderTextColor="#9aa3b4"
              style={[styles.input, styles.textArea]}
              textAlignVertical="top"
              value={description}
            />
            <SelectField
              label=""
              placeholder="Category"
              value={category}
              selectedLabel={category}
              visible={showCategoryPicker}
              onOpen={() => setShowCategoryPicker(true)}
              onClose={() => setShowCategoryPicker(false)}
              onSelect={setCategory}
              options={[
                { label: 'Admin', value: 'Admin' },
                { label: 'Fees', value: 'Fees' },
                { label: 'Homework', value: 'Homework' },
                { label: 'General', value: 'General' },
              ]}
            />
            <SelectField
              label="Priority"
              placeholder="Priority"
              value={priority}
              selectedLabel={priority}
              visible={showPriorityPicker}
              onOpen={() => setShowPriorityPicker(true)}
              onClose={() => setShowPriorityPicker(false)}
              onSelect={setPriority}
              options={['High', 'Medium', 'Low'].map((item) => ({ label: item, value: item }))}
            />
            <SelectField
              label="Assign To (Optional)"
              placeholder="Unassigned"
              value={assignedTo}
              selectedLabel={assignedTo}
              visible={showAssigneePicker}
              onOpen={() => setShowAssigneePicker(true)}
              onClose={() => setShowAssigneePicker(false)}
              onSelect={setAssignedTo}
              options={[{ label: 'Unassigned', value: 'Unassigned' }, ...staff.map((item) => ({ label: item.name, value: item.name }))]}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowModal(false)} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={styles.saveButton}>
                <Text style={styles.saveText}>Save Task</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  container: { flex: 1, padding: 12 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabButton: { alignItems: 'center', backgroundColor: '#f5f6fa', borderRadius: 8, flex: 1, minHeight: 42, justifyContent: 'center' },
  activeTab: { backgroundColor: '#5146df' },
  tabText: { color: '#111827', fontSize: 16, fontWeight: '700' },
  activeTabText: { color: '#ffffff' },
  listContent: { paddingBottom: 120, paddingTop: 14 },
  taskCard: { backgroundColor: '#ffffff', borderColor: '#eceff5', borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 14 },
  taskTitle: { color: '#1f2937', fontSize: 17, fontWeight: '800' },
  taskDescription: { color: '#4b5563', fontSize: 14, marginTop: 8 },
  taskMeta: { color: '#6b7280', fontSize: 12, marginTop: 8 },
  completeButton: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 10, justifyContent: 'center', marginTop: 12, minHeight: 42 },
  completeButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: '#6b7280', fontSize: 18, fontWeight: '600' },
  emptySubtitle: { color: '#9aa3b4', fontSize: 14, marginTop: 8 },
  fab: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 30, bottom: 18, height: 60, justifyContent: 'center', position: 'absolute', right: 18, width: 60 },
  fabText: { color: '#ffffff', fontSize: 34, lineHeight: 36 },
  overlay: { alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.45)', flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 18, width: '100%' },
  modalTitle: { color: '#1f2937', fontSize: 24, fontWeight: '800', marginBottom: 14 },
  input: { backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: 10, borderWidth: 1, color: '#1f2937', marginBottom: 12, minHeight: 48, paddingHorizontal: 14 },
  textArea: { minHeight: 100, paddingTop: 14 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelButton: { alignItems: 'center', backgroundColor: '#eceff5', borderRadius: 10, flex: 1, minHeight: 46, justifyContent: 'center' },
  cancelText: { color: '#111827', fontSize: 15, fontWeight: '700' },
  saveButton: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 10, flex: 1, minHeight: 46, justifyContent: 'center' },
  saveText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
});
