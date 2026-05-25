import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/src/context/auth-context';
import { StudyLoader } from '@/src/components/study-loader';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <RootNavigator colorScheme={colorScheme} />
    </AuthProvider>
  );
}

function RootNavigator({ colorScheme }) {
  const { isBootstrapping } = useAuth();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="attendance" />
        <Stack.Screen name="attendance-take" />
        <Stack.Screen name="batches" />
        <Stack.Screen name="schedule-classes" />
        <Stack.Screen name="new-batch" />
        <Stack.Screen name="edit-batch/[id]" />
        <Stack.Screen name="student-options" />
        <Stack.Screen name="student-form" />
        <Stack.Screen name="notices" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="leave-manager" />
        <Stack.Screen name="to-do-list" />
        <Stack.Screen name="transport" />
        <Stack.Screen name="transport-form" />
        <Stack.Screen name="legal-policies" />
        <Stack.Screen name="students/[id]" />
        <Stack.Screen name="ai-chatbot" />
        <Stack.Screen name="assign-homework" />
        <Stack.Screen name="my-homework" />
        <Stack.Screen name="attendance-report" />
        <Stack.Screen name="create-exam" />
        <Stack.Screen name="create-quiz" />
        <Stack.Screen name="fee-dues-list" />
        <Stack.Screen name="fee-collection-report" />
        <Stack.Screen name="pay-fee-screen" />
        <Stack.Screen name="pay-fee/[studentId]" />
        <Stack.Screen name="tuition-fee-status" />
        <Stack.Screen name="select-batch-for-fees" />
        <Stack.Screen name="select-student-for-fees/[batchId]" />
        <Stack.Screen name="active-students" />
        <Stack.Screen name="inactive-students" />
        <Stack.Screen name="staff-options" />
        <Stack.Screen name="staff-form" />
        <Stack.Screen name="active-staff" />
        <Stack.Screen name="inactive-staff" />
        <Stack.Screen name="staff-attendance" />
        <Stack.Screen name="staff-attendance-report" />
        <Stack.Screen name="manage-salaries" />
        <Stack.Screen name="income-expenses" />
          <Stack.Screen name="subscription-billing" />
          <Stack.Screen name="study-materials" />
          <Stack.Screen name="enquiry-manager" />
        <Stack.Screen name="enquiry-form" />
        <Stack.Screen name="birthday-list" />
        <Stack.Screen name="registration-form-list" />
        <Stack.Screen name="registration-form-view/[studentId]" />
        <Stack.Screen name="module/[slug]" />
      </Stack>
      <StudyLoader visible={isBootstrapping} />
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
