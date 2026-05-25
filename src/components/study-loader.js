import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const STUDY_ICONS = [
  { icon: 'book-open-page-variant', label: 'Opening your books' },
  { icon: 'pencil', label: 'Sharpening pencils' },
  { icon: 'eraser', label: 'Cleaning the slate' },
  { icon: 'school', label: 'Preparing class' },
];

export function StudyLoader({ visible, text = 'Loading your learning space...' }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!visible) {
      return undefined;
    }

    const intervalId = setInterval(() => {
      setActiveIndex((current) => (current + 1) % STUDY_ICONS.length);
    }, 650);

    return () => clearInterval(intervalId);
  }, [visible]);

  const activeItem = STUDY_ICONS[activeIndex];

  return (
    <Modal animationType="fade" transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.loaderCard}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons color="#5146df" name={activeItem.icon} size={42} />
          </View>
          <Text style={styles.loadingText}>{text}</Text>
          <Text style={styles.loadingHint}>{activeItem.label}</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.88)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  loaderCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 18,
    borderWidth: 1,
    maxWidth: 320,
    paddingHorizontal: 28,
    paddingVertical: 26,
    shadowColor: '#312e81',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 26,
    width: '100%',
  },
  iconCircle: {
    alignItems: 'center',
    backgroundColor: '#f4f3ff',
    borderColor: '#d8d5ff',
    borderRadius: 42,
    borderWidth: 1,
    height: 84,
    justifyContent: 'center',
    marginBottom: 16,
    width: 84,
  },
  loadingHint: {
    color: '#7c8494',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  loadingText: {
    color: '#1f2937',
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
});
