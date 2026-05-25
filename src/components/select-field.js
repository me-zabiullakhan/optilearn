import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function SelectField({
  label,
  placeholder,
  value,
  selectedLabel,
  options,
  visible,
  onOpen,
  onClose,
  onSelect,
}) {
  return (
    <>
      <View style={styles.fieldBlock}>
        <Text style={styles.label}>{label}</Text>
        <Pressable onPress={onOpen} style={styles.selector}>
          <Text style={[styles.selectorText, !selectedLabel && styles.placeholderText]}>
            {selectedLabel || placeholder}
          </Text>
          <Ionicons color="#9aa3b4" name="chevron-down" size={20} />
        </Pressable>
      </View>

      <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label}</Text>
              <Pressable onPress={onClose} style={styles.closeButton}>
                <Ionicons color="#556070" name="close" size={22} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {options.map((option) => {
                const selected = option.value === value;

                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onSelect(option.value);
                      onClose();
                    }}
                    style={[styles.optionRow, selected && styles.optionRowActive]}>
                    <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>
                      {option.label}
                    </Text>
                    {selected ? (
                      <Ionicons color="#5146df" name="checkmark-circle" size={20} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fieldBlock: {
    marginBottom: 18,
  },
  label: {
    color: '#384c6b',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  selector: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 62,
    paddingHorizontal: 16,
  },
  selectorText: {
    color: '#273247',
    fontSize: 17,
    fontWeight: '500',
  },
  placeholderText: {
    color: '#a1a8b8',
  },
  modalOverlay: {
    backgroundColor: 'rgba(17, 24, 39, 0.35)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#1f2937',
    fontSize: 18,
    fontWeight: '800',
  },
  closeButton: {
    alignItems: 'center',
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  optionRow: {
    alignItems: 'center',
    borderBottomColor: '#eceff5',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingVertical: 10,
  },
  optionRowActive: {
    backgroundColor: '#f6f5ff',
    borderRadius: 14,
    paddingHorizontal: 10,
  },
  optionLabel: {
    color: '#334155',
    fontSize: 16,
    fontWeight: '600',
  },
  optionLabelActive: {
    color: '#5146df',
  },
});
