import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const OPTION_ITEMS = [
  {
    title: 'New Admission',
    icon: 'school-plus',
    route: '/student-form',
  },
  {
    title: 'Active Students List',
    icon: 'format-list-bulleted',
    route: '/active-students',
  },
  {
    title: 'Inactive Students List',
    icon: 'account-off',
    route: '/inactive-students',
  },
  {
    title: "Student's Birthday",
    icon: 'cake-variant',
    route: '/birthday-list',
  },
  {
    title: "Student's ID Card",
    icon: 'card-account-details-outline',
    route: '/module/settings',
  },
  {
    title: 'Registration Forms',
    icon: 'clipboard-text-outline',
    route: '/registration-form-list',
  },
];

export default function StudentOptionsScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Student Options</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {OPTION_ITEMS.map((item) => (
          <Pressable
            key={item.title}
            onPress={() =>
              item.route
                ? router.push(item.route)
                : Alert.alert(item.title, `${item.title} screen will be wired next.`)
            }
            style={styles.optionCard}>
            <MaterialCommunityIcons color="#5a4cf0" name={item.icon} size={34} />
            <Text style={styles.optionText}>{item.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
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
  scrollContent: {
    padding: 16,
  },
  optionCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    flexDirection: 'row',
    marginBottom: 16,
    minHeight: 112,
    paddingHorizontal: 24,
    shadowColor: '#7d86a5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  optionText: {
    color: '#4c43bf',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 18,
  },
});
