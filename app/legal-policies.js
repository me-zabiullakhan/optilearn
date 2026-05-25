import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/src/components/app-header';
import { getLegalPolicies } from '@/src/services/mock-repository';

const POLICY_TABS = [
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'terms', label: 'Terms & Conditions' },
  { key: 'refund', label: 'Refund Policy' },
  { key: 'subscription', label: 'Subscription Policy' },
  { key: 'sharing', label: 'Data Sharing' },
];

export default function LegalPoliciesScreen() {
  const policies = getLegalPolicies();
  const [activeTab, setActiveTab] = useState('privacy');
  const policy = policies[activeTab];

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Legal & Policies" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.tabList}>
          {POLICY_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Text
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabItem, active && styles.activeTabItem]}>
                {tab.label}
              </Text>
            );
          })}
        </View>

        <View style={styles.policyCard}>
          <Text style={styles.policyTitle}>{policy.title}</Text>
          <Text style={styles.updatedText}>Last updated: {policy.updatedAt}</Text>
          {policy.sections.map(([heading, body]) => (
            <View key={heading} style={styles.sectionBlock}>
              <Text style={styles.sectionHeading}>{heading}</Text>
              <Text style={styles.sectionBody}>{body}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { paddingBottom: 32 },
  tabList: { backgroundColor: '#ffffff', paddingHorizontal: 12, paddingTop: 10 },
  tabItem: {
    borderRadius: 8,
    color: '#374151',
    fontSize: 15,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  activeTabItem: { backgroundColor: '#eef2ff', color: '#5146df', fontWeight: '700' },
  policyCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 18,
    borderWidth: 1,
    marginHorizontal: 12,
    marginTop: 16,
    padding: 18,
  },
  policyTitle: { color: '#1f2937', fontSize: 20, fontWeight: '800' },
  updatedText: { color: '#6b7280', fontSize: 13, marginTop: 10 },
  sectionBlock: { marginTop: 18 },
  sectionHeading: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  sectionBody: { color: '#4b5563', fontSize: 15, lineHeight: 24, marginTop: 8 },
});
