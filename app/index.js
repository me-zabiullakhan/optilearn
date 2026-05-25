import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect } from 'expo-router';
import { useAuth } from '@/src/context/auth-context';
import { StudyLoader } from '@/src/components/study-loader';

export default function IndexScreen() {
  const { currentUser, isBootstrapping } = useAuth();
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem('optilearn:onboarding-complete')
      .then((value) => setHasSeenOnboarding(value === 'true'))
      .catch(() => setHasSeenOnboarding(false));
  }, []);

  if (isBootstrapping || hasSeenOnboarding === null) {
    return <StudyLoader visible text="Loading OptiLearn..." />;
  }

  if (!currentUser) {
    return <Redirect href={hasSeenOnboarding ? '/login' : '/onboarding'} />;
  }

  return <Redirect href="/(tabs)" />;
}
