import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export function ScreenShell({ children, title, subtitle, showBackButton = false }) {
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {title ? (
          <View style={styles.headerWrap}>
            <View style={styles.headerRow}>
              {showBackButton ? (
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                  <Ionicons color="#4f46e5" name="arrow-back" size={22} />
                </Pressable>
              ) : null}
              <Text style={styles.title}>{title}</Text>
            </View>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        ) : null}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 32,
  },
  headerWrap: {
    marginBottom: 18,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  backButton: {
    marginRight: 8,
    padding: 4,
  },
  title: {
    color: '#111827',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
});
