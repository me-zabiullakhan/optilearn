import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc } from 'firebase/firestore';

import { useAuth } from '@/src/context/auth-context';
import { db } from '@/src/lib/firebase';
import { feeSummary } from '@/src/data/mock-data';

const PAGE_MAP = {
  dashboard: '/',
  attendance: '/attendance',
  fees: '/fees',
  students: '/student-options',
  batches: '/batches',
  reports: '/reports',
  staff: '/module/staff-manager',
  income: '/module/income-expenses',
  expenses: '/module/income-expenses',
  exams: '/create-exam',
  quizzes: '/create-quiz',
  notice: '/notices',
  homework: '/assign-homework',
};

export default function AIChatbotScreen() {
  const { currentUser, batches, studentsCount, staffCount } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);

  const academyName = currentUser?.academyName || 'OptiLearn Academy';

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: `Welcome to OptiLearn AI. I'm here to help you manage ${academyName}. You can ask me to open sections, check fee dues, or review today's classes.`,
      },
    ]);
  }, [academyName]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const quickActions = useMemo(
    () => [
      'Open batches',
      'Show fee dues',
      "Today\'s schedule",
      'Open homework',
      'Open exams',
    ],
    []
  );

  const sendMessage = async (rawText) => {
    const text = rawText.trim();

    if (!text || isLoading) {
      return;
    }

    setMessages((current) => [
      ...current,
      { id: `${Date.now()}-user`, role: 'user', text },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await generateAssistantResponse({
        text,
        academyId: currentUser?.academyId,
        batches,
        studentsCount,
        staffCount,
      });

      if (response.route) {
        router.push(response.route);
      }

      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-assistant`, role: 'assistant', text: response.message },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          text: "I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}>
        <View style={styles.header}>
          <View style={styles.headerInfo}>
            <View style={styles.botBadge}>
              <Ionicons color="#ffffff" name="sparkles-outline" size={20} />
            </View>
            <View>
              <Text style={styles.headerTitle}>OptiLearn AI</Text>
              <Text style={styles.headerSubtitle}>Assistant</Text>
            </View>
          </View>
          <Pressable onPress={() => router.back()} style={styles.closeButton}>
            <Ionicons color="#ffffff" name="close" size={24} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.chatContent}
          ref={scrollRef}
          showsVerticalScrollIndicator={false}>
          <View style={styles.quickActionsRow}>
            {quickActions.map((action) => (
              <Pressable
                key={action}
                onPress={() => sendMessage(action)}
                style={styles.quickActionChip}>
                <Text style={styles.quickActionText}>{action}</Text>
              </Pressable>
            ))}
          </View>

          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageWrap,
                message.role === 'user' ? styles.userWrap : styles.assistantWrap,
              ]}>
              <View
                style={[
                  styles.messageBubble,
                  message.role === 'user' ? styles.userBubble : styles.assistantBubble,
                ]}>
                <Text
                  style={[
                    styles.messageText,
                    message.role === 'user' ? styles.userText : styles.assistantText,
                  ]}>
                  {message.text}
                </Text>
              </View>
            </View>
          ))}

          {isLoading ? (
            <View style={styles.assistantWrap}>
              <View style={[styles.messageBubble, styles.assistantBubble]}>
                <Text style={styles.assistantText}>Thinking...</Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={() =>
              setMessages((current) => [
                ...current,
                {
                  id: `${Date.now()}-assistant-voice`,
                  role: 'assistant',
                  text: 'Voice input is not connected yet in this mobile build. Type your request and I will help.',
                },
              ])
            }
            style={styles.micButton}>
            <Ionicons color="#556070" name="mic-outline" size={22} />
          </Pressable>

          <TextInput
            onChangeText={setInput}
            onSubmitEditing={() => sendMessage(input)}
            placeholder="Ask OptiLearn AI..."
            placeholderTextColor="#97a0b2"
            style={styles.input}
            value={input}
          />

          <Pressable
            onPress={() => sendMessage(input)}
            style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}>
            <Ionicons color="#ffffff" name="send" size={18} />
          </Pressable>
        </View>

        <Text style={styles.disclaimer}>
          OptiLearn AI can make mistakes. Verify important information.
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

async function generateAssistantResponse({ text, academyId, batches, studentsCount, staffCount }) {
  const normalized = text.toLowerCase();

  if (normalized.includes('go to') || normalized.includes('open') || normalized.includes('show')) {
    const match = Object.keys(PAGE_MAP).find((key) => normalized.includes(key));

    if (match) {
      return {
        message: `I have opened the ${match} section for you.`,
        route: PAGE_MAP[match],
      };
    }
  }

  if (
    normalized.includes('due') ||
    normalized.includes('pending fee') ||
    normalized.includes('fee dues')
  ) {
    return {
      message: `${feeSummary.pendingCount} students currently have pending tuition fees. You can open the fees section if you want to review collections next.`,
    };
  }

  if (normalized.includes('schedule') || normalized.includes('today class') || normalized.includes('today classes')) {
    if (db && academyId) {
      const dateString = new Date().toISOString().split('T')[0];
      const scheduleSnap = await getDoc(doc(db, 'academies', academyId, 'schedules', dateString));

      if (scheduleSnap.exists()) {
        const scheduleData = scheduleSnap.data();
        const scheduledBatchIds = Object.keys(scheduleData);
        const names = scheduledBatchIds
          .map((id) => batches.find((batch) => batch.id === id)?.name)
          .filter(Boolean);

        if (names.length) {
          return {
            message: `There are ${names.length} scheduled classes today: ${names.join(', ')}.`,
          };
        }
      }
    }

    return {
      message: 'I could not find any scheduled classes for today.',
    };
  }

  if (normalized.includes('summary') || normalized.includes('academy status')) {
    return {
      message: `${batches.length} batches, ${studentsCount} students, and ${staffCount} staff records are currently visible in your academy dashboard.`,
    };
  }

  return {
    message:
      'I can help you open sections like batches, students, homework, exams, fees, and reports. You can also ask about pending fee dues or today\'s schedule.',
  };
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#eef1f8',
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerInfo: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  botBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    marginRight: 12,
    width: 44,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#d9d5ff',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  closeButton: {
    padding: 4,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 20,
  },
  quickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  quickActionChip: {
    backgroundColor: '#ffffff',
    borderColor: '#dde2ee',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  quickActionText: {
    color: '#4a39d9',
    fontSize: 13,
    fontWeight: '700',
  },
  messageWrap: {
    marginBottom: 12,
  },
  userWrap: {
    alignItems: 'flex-end',
  },
  assistantWrap: {
    alignItems: 'flex-start',
  },
  messageBubble: {
    borderRadius: 20,
    maxWidth: '86%',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  userBubble: {
    backgroundColor: '#4a39d9',
    borderBottomRightRadius: 6,
  },
  assistantBubble: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 6,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 21,
  },
  userText: {
    color: '#ffffff',
  },
  assistantText: {
    color: '#1f2937',
  },
  footer: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderTopColor: '#e6e8f0',
    borderTopWidth: 1,
    flexDirection: 'row',
    padding: 14,
  },
  micButton: {
    alignItems: 'center',
    backgroundColor: '#eff2f7',
    borderRadius: 14,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  input: {
    backgroundColor: '#f4f6fa',
    borderRadius: 14,
    color: '#1f2937',
    flex: 1,
    fontSize: 15,
    marginHorizontal: 10,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  sendButton: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    borderRadius: 14,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  disclaimer: {
    color: '#8b93a5',
    fontSize: 11,
    paddingBottom: 10,
    textAlign: 'center',
  },
});
