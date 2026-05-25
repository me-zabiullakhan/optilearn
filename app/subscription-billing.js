import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useAuth } from '@/src/context/auth-context';

const RAZORPAY_KEY_ID = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '';

const PLANS = [
  {
    id: 'monthly',
    title: 'Monthly',
    price: 'Rs 999',
    cycle: '/mo',
    features: ['Up to 100 students', 'All core features', 'Email support'],
    paymentLink: process.env.EXPO_PUBLIC_RAZORPAY_MONTHLY_LINK || '',
  },
  {
    id: 'quarterly',
    title: 'Quarterly',
    price: 'Rs 2499',
    cycle: '/3-mo',
    features: ['Up to 300 students', 'All core features', 'Priority email support'],
    paymentLink: process.env.EXPO_PUBLIC_RAZORPAY_QUARTERLY_LINK || '',
    isPopular: true,
  },
  {
    id: 'yearly',
    title: 'Yearly',
    price: 'Rs 6999',
    cycle: '/yr',
    features: ['Unlimited students', 'All core features', 'Phone & email support'],
    paymentLink: process.env.EXPO_PUBLIC_RAZORPAY_YEARLY_LINK || '',
  },
];

export default function SubscriptionBillingScreen() {
  const { width } = useWindowDimensions();
  const { currentUser } = useAuth();
  const isDesktop = width >= 1000;
  const isTablet = width >= 700 && width < 1000;

  const handleChoosePlan = async (plan) => {
    if (!plan.paymentLink) {
      Alert.alert(
        'Add Razorpay Payment Link',
        `Set EXPO_PUBLIC_RAZORPAY_${plan.id.toUpperCase()}_LINK in your env and restart Expo.`
      );
      return;
    }

    if (!RAZORPAY_KEY_ID) {
      Alert.alert(
        'Razorpay key missing',
        'Set EXPO_PUBLIC_RAZORPAY_KEY_ID in your env before taking live payments.'
      );
      return;
    }

    await WebBrowser.openBrowserAsync(plan.paymentLink);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Subscription & Billing</Text>
        <Pressable onPress={() => router.back()} style={styles.closeButton}>
          <Ionicons color="#4b5563" name="close" size={30} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.expiredBanner}>
          <Text style={styles.expiredText}>Your subscription is expired.</Text>
        </View>

        <Text style={styles.title}>Choose Your Plan</Text>
        <Text style={styles.subtitle}>Select the perfect plan for your institute&apos;s needs.</Text>

        <View style={styles.grid}>
          {PLANS.map((plan) => (
            <View
              key={plan.id}
              style={[
                styles.card,
                isDesktop ? styles.cardDesktop : isTablet ? styles.cardTablet : styles.cardMobile,
                plan.isPopular && styles.popularCard,
              ]}>
              {plan.isPopular ? (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularText}>MOST POPULAR</Text>
                </View>
              ) : null}

              <Text style={styles.planTitle}>{plan.title}</Text>
              <View style={styles.priceRow}>
                <Text style={styles.planPrice}>{plan.price}</Text>
                <Text style={styles.planCycle}>{plan.cycle}</Text>
              </View>

              <View style={styles.featureList}>
                {plan.features.map((feature) => (
                  <View key={feature} style={styles.featureRow}>
                    <Ionicons color="#59b96f" name="checkmark" size={24} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>

              <Pressable onPress={() => handleChoosePlan(plan)} style={styles.chooseButton}>
                <Text style={styles.chooseButtonText}>Choose Plan</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Text style={styles.helperText}>
          Academy: {currentUser?.academyName || 'OptiLearn Academy'} ({currentUser?.academyId || '-'})
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#f2f4f8',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: {
    color: '#1f2937',
    fontSize: 22,
    fontWeight: '800',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingBottom: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  expiredBanner: {
    backgroundColor: '#f6dddd',
    borderColor: '#e9caca',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 20,
  },
  expiredText: {
    color: '#912e2e',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  title: {
    color: '#111827',
    fontSize: 44,
    fontWeight: '900',
    marginTop: 48,
    textAlign: 'center',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 22,
    marginTop: 10,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    justifyContent: 'center',
    marginTop: 36,
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#d9dde4',
    borderRadius: 20,
    borderWidth: 1,
    minHeight: 520,
    padding: 24,
  },
  cardDesktop: {
    width: '31%',
  },
  cardTablet: {
    width: '48%',
  },
  cardMobile: {
    width: '100%',
  },
  popularCard: {
    borderColor: '#4f46e5',
    borderWidth: 2,
  },
  popularBadge: {
    alignSelf: 'center',
    backgroundColor: '#4f46e5',
    borderRadius: 999,
    marginTop: -48,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  popularText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  planTitle: {
    color: '#1f2937',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 6,
  },
  priceRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    marginTop: 12,
  },
  planPrice: {
    color: '#0f172a',
    fontSize: 52,
    fontWeight: '900',
    lineHeight: 58,
  },
  planCycle: {
    color: '#6b7280',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  featureList: {
    marginTop: 22,
  },
  featureRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  featureText: {
    color: '#4b5563',
    fontSize: 18,
    fontWeight: '500',
  },
  chooseButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    marginTop: 'auto',
    paddingVertical: 16,
  },
  chooseButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  helperText: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 18,
    textAlign: 'center',
  },
});
