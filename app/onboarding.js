import { useState } from 'react';
import { Image, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const OPTILEARN_LOGO = require('../assets/images/optilearn-logo.png');

const SLIDES = [
  {
    icon: 'school-outline',
    title: 'Run Your Academy From One Place',
    text: 'Manage students, staff, batches, fees, attendance, notices, and reports without scattered registers.',
  },
  {
    icon: 'card-account-details-outline',
    title: 'Simple Logins For Everyone',
    text: 'Each academy gets readable IDs, and every student or teacher receives an automatic login ID.',
  },
  {
    icon: 'book-open-page-variant-outline',
    title: 'Built For Daily Learning Work',
    text: 'Timetables, homework, quizzes, study material, and fee records stay organized for repeated use.',
  },
];

export default function OnboardingScreen() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSlide = SLIDES[activeIndex];
  const isLastSlide = activeIndex === SLIDES.length - 1;

  const finishOnboarding = async () => {
    await AsyncStorage.setItem('optilearn:onboarding-complete', 'true');
    router.replace('/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.shell}>
        <Pressable onPress={finishOnboarding} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>

        <View style={styles.brandRow}>
          <Image resizeMode="contain" source={OPTILEARN_LOGO} style={styles.logo} />
          <View>
            <Text style={styles.brandName}>OptiLearn</Text>
            <Text style={styles.brandTagline}>GET ORGANISED</Text>
          </View>
        </View>

        <View style={styles.visualPanel}>
          <View style={styles.iconRing}>
            <MaterialCommunityIcons color="#5146df" name={activeSlide.icon} size={72} />
          </View>
        </View>

        <View style={styles.copyBlock}>
          <Text style={styles.title}>{activeSlide.title}</Text>
          <Text style={styles.text}>{activeSlide.text}</Text>
        </View>

        <View style={styles.dotsRow}>
          {SLIDES.map((slide, index) => (
            <View key={slide.title} style={[styles.dot, index === activeIndex && styles.dotActive]} />
          ))}
        </View>

        <Pressable
          onPress={() => (isLastSlide ? finishOnboarding() : setActiveIndex((current) => current + 1))}
          style={styles.nextButton}>
          <Text style={styles.nextText}>{isLastSlide ? 'Start Learning' : 'Next'}</Text>
          <MaterialCommunityIcons color="#ffffff" name="arrow-right" size={22} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  shell: {
    alignSelf: 'center',
    flex: 1,
    justifyContent: 'center',
    maxWidth: 560,
    padding: 24,
    width: '100%',
  },
  skipButton: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  skipText: {
    color: '#6b7280',
    fontSize: 15,
    fontWeight: '800',
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginBottom: 28,
  },
  logo: {
    height: 50,
    width: 50,
  },
  brandName: {
    color: '#11182b',
    fontSize: 28,
    fontWeight: '900',
  },
  brandTagline: {
    color: '#768096',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },
  visualPanel: {
    alignItems: 'center',
    backgroundColor: '#f7f7ff',
    borderColor: '#e3e1ff',
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 220,
  },
  iconRing: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8d5ff',
    borderRadius: 70,
    borderWidth: 2,
    height: 140,
    justifyContent: 'center',
    width: 140,
  },
  copyBlock: {
    alignItems: 'center',
    marginTop: 28,
  },
  title: {
    color: '#1f2937',
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  text: {
    color: '#697386',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 26,
  },
  dot: {
    backgroundColor: '#d6d9e5',
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  dotActive: {
    backgroundColor: '#5146df',
    width: 28,
  },
  nextButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 30,
    minHeight: 58,
  },
  nextText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
});
