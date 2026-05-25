import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';

const SETTINGS_STORAGE_KEY = 'optilearn:academy-settings';

const DEFAULT_SETTINGS = {
  installmentsPreset: 'Monthly',
  signature: {
    signerName: '',
    designation: 'Authorized Signatory',
    note: '',
  },
  idCard: {
    showPhoto: true,
    showDob: true,
    showContact: true,
    showAddress: false,
    theme: 'Classic',
  },
  communication: {
    smsEnabled: true,
    whatsappEnabled: true,
    feeReminder: 'Dear {studentName}, your fee of {amount} is pending. Please pay by {dueDate}.',
    attendanceAbsent: 'Dear parent, {studentName} was absent on {date}.',
    attendancePresent: 'Dear parent, {studentName} is present on {date}.',
    attendanceLeave: 'Dear parent, {studentName} is on leave on {date}.',
    attendanceHoliday: 'Dear parent, {studentName} has holiday on {date}.',
    attendanceAll: 'Dear parent, attendance update for {studentName}: {status} on {date}.',
    homework: 'New homework assigned for {batchName}. Please check the app.',
    simSlot: 'SIM Slot 1',
    whatsappApp: 'WhatsApp Business',
  },
  configuration: {
    dateFormat: 'dd-MM-yyyy',
    uploadMode: 'Live Database',
    fingerprintEnabled: false,
  },
};

const MODULE_CONFIG = {
  timetable: {
    title: 'Timetable',
    subtitle: 'Create class schedules, assign faculty, and manage daily periods academy-wide.',
    accent: '#ef3f9a',
    iconSet: 'Ionicons',
    icon: 'clipboard-outline',
    actions: ['Create daily schedule', 'Assign teacher to batch', 'Track class timing conflicts'],
  },
  'income-expenses': {
    title: 'Income/Expenses',
    subtitle: 'Manage collection entries, expense logging, monthly cash flow, and summaries.',
    accent: '#ff7a0f',
    iconSet: 'MaterialCommunityIcons',
    icon: 'tray-arrow-down',
    actions: ['Record income', 'Record expense', 'View monthly summary'],
  },
  'manage-exams': {
    title: 'Manage Exams',
    subtitle: 'Plan exams, attach batches, publish marks, and review performance reports.',
    accent: '#8adb12',
    iconSet: 'MaterialCommunityIcons',
    icon: 'school-outline',
    actions: ['Create exam', 'Assign marks', 'Publish result summary'],
  },
  'enquiry-manager': {
    title: 'Enquiry Manager',
    subtitle: 'Capture enquiries, follow up with leads, and convert them into admissions.',
    accent: '#19bfe3',
    iconSet: 'Ionicons',
    icon: 'alert-circle-outline',
    actions: ['Add new enquiry', 'Track follow-ups', 'Mark conversion status'],
  },
  'staff-manager': {
    title: 'Staff Manager',
    subtitle: 'Maintain staff records, role assignment, batch mapping, and availability.',
    accent: '#1f92dc',
    iconSet: 'Feather',
    icon: 'user',
    actions: ['Add staff member', 'Assign teaching batches', 'Manage active or inactive staff'],
  },
  'study-material': {
    title: 'Study Material',
    subtitle: 'Organize files, notes, and batch-wise learning resources for students.',
    accent: '#33425d',
    iconSet: 'Feather',
    icon: 'folder',
    actions: ['Upload PDF or notes', 'Assign material to batches', 'Track resource access'],
  },
  homework: {
    title: 'Homework',
    subtitle: 'Create assignments, set deadlines, and monitor submissions batch by batch.',
    accent: '#26cb62',
    iconSet: 'Feather',
    icon: 'book-open',
    actions: ['Create homework', 'Attach to active batches', 'Check completion status'],
  },
  'online-quiz': {
    title: 'Online Quiz',
    subtitle: 'Build quick quizzes, assign them to students, and review auto-scored results.',
    accent: '#19aa9d',
    iconSet: 'MaterialCommunityIcons',
    icon: 'laptop',
    actions: ['Create quiz', 'Schedule attempt window', 'Review leaderboard'],
  },
  'leave-manager': {
    title: 'Leave Manager',
    subtitle: 'Manage leave requests for staff and students with approval and status tracking.',
    accent: '#4184ff',
    iconSet: 'Ionicons',
    icon: 'calendar-outline',
    actions: ['Review leave requests', 'Approve or reject', 'View leave history'],
  },
  'to-do-task': {
    title: 'To Do Task',
    subtitle: 'Track pending academy tasks, ownership, due dates, and daily priorities.',
    accent: '#6a7ea2',
    iconSet: 'Feather',
    icon: 'calendar',
    actions: ['Create task', 'Assign responsibility', 'Mark completion progress'],
  },
  transport: {
    title: 'Transport',
    subtitle: 'Manage routes, vehicle mapping, student pickups, and related fee planning.',
    accent: '#ffb200',
    iconSet: 'MaterialCommunityIcons',
    icon: 'bus-school',
    actions: ['Create route', 'Assign students', 'Track transport fee setup'],
  },
  settings: {
    title: 'Settings',
    subtitle: 'Control academy preferences, branding, account options, and future integrations.',
    accent: '#ea2424',
    iconSet: 'Ionicons',
    icon: 'settings-outline',
    actions: ['Profile and account settings', 'Academy branding options', 'Module preferences'],
  },
};

const PANEL_TITLES = {
  installments: 'Installments Preset',
  signature: 'Add Signature',
  idCard: 'ID Card Settings',
  message: 'Message Setting',
  customMessage: 'Set Custom Message',
  sim: 'Dual Sim Settings',
  whatsapp: 'WhatsApp Selection',
  dateFormat: 'Date Format',
  upload: 'Automatic Upload',
  fingerprint: 'Fingerprint Enable',
  copyright: 'Copyright',
};

export default function ModuleScreen() {
  const { slug } = useLocalSearchParams();

  if (slug === 'settings') {
    return <SettingsScreen />;
  }

  const config = MODULE_CONFIG[slug] ?? MODULE_CONFIG.settings;

  return (
    <ScreenShell>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={[styles.heroCard, { borderColor: config.accent + '33' }]}>
        <View style={[styles.iconWrap, { backgroundColor: config.accent }]}>
          <ModuleIcon config={config} />
        </View>
        <View style={styles.heroTextWrap}>
          <Text style={styles.title}>{config.title}</Text>
          <Text style={styles.subtitle}>{config.subtitle}</Text>
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Available Actions</Text>
        {config.actions.map((action) => (
          <View key={action} style={styles.actionRow}>
            <View style={[styles.bullet, { backgroundColor: config.accent }]} />
            <Text style={styles.actionText}>{action}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <Text style={styles.infoText}>
          This module now opens properly from the dashboard and is ready to be expanded into full
          academy workflows screen by screen.
        </Text>
      </View>
    </ScreenShell>
  );
}

function SettingsScreen() {
  const { currentUser } = useAuth();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [draftSettings, setDraftSettings] = useState(DEFAULT_SETTINGS);
  const [activePanel, setActivePanel] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      const cached = await readCachedSettings(currentUser?.academyId);
      if (mounted && cached) {
        setSettings(cached);
        setDraftSettings(cached);
      }

      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        return;
      }

      try {
        const snapshot = await getDoc(doc(db, 'academies', currentUser.academyId, 'settings', 'app'));
        if (!mounted || !snapshot.exists()) {
          return;
        }
        const liveSettings = mergeSettings(snapshot.data());
        setSettings(liveSettings);
        setDraftSettings(liveSettings);
        await writeCachedSettings(currentUser.academyId, liveSettings);
      } catch {}
    }

    loadSettings();

    return () => {
      mounted = false;
    };
  }, [currentUser?.academyId]);

  const rows = useMemo(
    () => [
      {
        title: 'GENERAL',
        data: [
          ['installments', 'Installments Preset', settings.installmentsPreset],
          ['signature', 'Add Signature', settings.signature.signerName || 'Not added'],
          ['idCard', 'ID Card Settings', `${settings.idCard.theme} card`],
        ],
      },
      {
        title: 'COMMUNICATION',
        data: [
          [
            'message',
            'Message Setting',
            `${settings.communication.smsEnabled ? 'SMS' : 'SMS off'} / ${
              settings.communication.whatsappEnabled ? 'WhatsApp' : 'WhatsApp off'
            }`,
          ],
          ['customMessage', 'Set Custom Message', 'Attendance, fees, homework'],
          ['sim', 'Dual Sim Settings', settings.communication.simSlot],
          ['whatsapp', 'WhatsApp Selection', settings.communication.whatsappApp],
        ],
      },
      {
        title: 'CONFIGURATION',
        data: [
          ['dateFormat', 'Date Format', settings.configuration.dateFormat],
          ['upload', 'Automatic Upload', settings.configuration.uploadMode],
          ['fingerprint', 'Fingerprint Enable', settings.configuration.fingerprintEnabled ? 'Enabled' : 'Disabled'],
        ],
      },
      {
        title: 'OTHER',
        data: [
          ['copyright', 'Copyright', 'Copyright (c) 2026 TCMS'],
          ['terms', 'Terms', 'Terms & Conditions'],
        ],
      },
    ],
    [settings]
  );

  const openPanel = (panel) => {
    if (panel === 'terms') {
      router.push('/legal-policies');
      return;
    }
    setDraftSettings(settings);
    setActivePanel(panel);
  };

  const updateDraft = (path, value) => {
    setDraftSettings((current) => setValueAtPath(current, path, value));
  };

  const saveSettings = async () => {
    setIsSaving(true);
    const nextSettings = mergeSettings(draftSettings);

    try {
      if (isFirebaseConfigured && db && currentUser?.academyId) {
        await setDoc(
          doc(db, 'academies', currentUser.academyId, 'settings', 'app'),
          {
            ...nextSettings,
            updatedAt: serverTimestamp(),
            updatedBy: currentUser.profile?.id || '',
          },
          { merge: true }
        );
      }
      await writeCachedSettings(currentUser?.academyId, nextSettings);
      setSettings(nextSettings);
      setActivePanel(null);
      Alert.alert('Settings saved', 'Your settings have been updated.');
    } catch {
      Alert.alert('Save failed', 'Unable to save settings right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={settingStyles.safeArea}>
      <View style={settingStyles.header}>
        <Pressable onPress={() => router.back()} style={settingStyles.headerBack}>
          <Ionicons color="#ffffff" name="arrow-back" size={34} />
        </Pressable>
        <Text style={settingStyles.headerTitle}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={settingStyles.listContent} showsVerticalScrollIndicator={false}>
        {rows.map((section) => (
          <View key={section.title}>
            <Text style={settingStyles.sectionHeader}>{section.title}</Text>
            {section.data.map(([key, title, subtitle]) => (
              <SettingsRow key={key} onPress={() => openPanel(key)} subtitle={subtitle} title={title} />
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal animationType="slide" transparent visible={!!activePanel}>
        <View style={settingStyles.modalOverlay}>
          <View style={settingStyles.panel}>
            <View style={settingStyles.panelHeader}>
              <Text style={settingStyles.panelTitle}>{PANEL_TITLES[activePanel] || 'Settings'}</Text>
              <Pressable onPress={() => setActivePanel(null)} style={settingStyles.closeButton}>
                <Ionicons color="#111827" name="close" size={24} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={settingStyles.panelBody}>
              <PanelContent activePanel={activePanel} settings={draftSettings} updateDraft={updateDraft} />
            </ScrollView>

            <View style={settingStyles.panelActions}>
              <Pressable onPress={() => setActivePanel(null)} style={settingStyles.cancelButton}>
                <Text style={settingStyles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable disabled={isSaving} onPress={saveSettings} style={settingStyles.saveButton}>
                <Text style={settingStyles.saveButtonText}>{isSaving ? 'Saving...' : 'Save'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function SettingsRow({ title, subtitle, onPress }) {
  return (
    <Pressable onPress={onPress} style={settingStyles.row}>
      <View style={settingStyles.rowTextWrap}>
        <Text style={settingStyles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={settingStyles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      <Ionicons color="#9ca3af" name="chevron-forward" size={28} />
    </Pressable>
  );
}

function PanelContent({ activePanel, settings, updateDraft }) {
  if (activePanel === 'installments') {
    return (
      <>
        <OptionGroup
          label="Default collection cycle"
          onSelect={(value) => updateDraft(['installmentsPreset'], value)}
          options={['Monthly', 'Quarterly', 'Half Yearly', 'Yearly']}
          value={settings.installmentsPreset}
        />
      </>
    );
  }

  if (activePanel === 'signature') {
    return (
      <>
        <Field
          label="Signer name"
          onChangeText={(value) => updateDraft(['signature', 'signerName'], value)}
          placeholder="Enter owner or principal name"
          value={settings.signature.signerName}
        />
        <Field
          label="Designation"
          onChangeText={(value) => updateDraft(['signature', 'designation'], value)}
          placeholder="Authorized Signatory"
          value={settings.signature.designation}
        />
        <Field
          label="Signature note"
          multiline
          onChangeText={(value) => updateDraft(['signature', 'note'], value)}
          placeholder="Shown on receipts and printable documents"
          value={settings.signature.note}
        />
      </>
    );
  }

  if (activePanel === 'idCard') {
    return (
      <>
        <OptionGroup
          label="Card theme"
          onSelect={(value) => updateDraft(['idCard', 'theme'], value)}
          options={['Classic', 'Modern', 'Compact']}
          value={settings.idCard.theme}
        />
        <ToggleRow label="Show photo" onValueChange={(value) => updateDraft(['idCard', 'showPhoto'], value)} value={settings.idCard.showPhoto} />
        <ToggleRow label="Show date of birth" onValueChange={(value) => updateDraft(['idCard', 'showDob'], value)} value={settings.idCard.showDob} />
        <ToggleRow label="Show contact number" onValueChange={(value) => updateDraft(['idCard', 'showContact'], value)} value={settings.idCard.showContact} />
        <ToggleRow label="Show address" onValueChange={(value) => updateDraft(['idCard', 'showAddress'], value)} value={settings.idCard.showAddress} />
      </>
    );
  }

  if (activePanel === 'message') {
    return (
      <>
        <ToggleRow
          label="Enable SMS messages"
          onValueChange={(value) => updateDraft(['communication', 'smsEnabled'], value)}
          value={settings.communication.smsEnabled}
        />
        <ToggleRow
          label="Enable WhatsApp messages"
          onValueChange={(value) => updateDraft(['communication', 'whatsappEnabled'], value)}
          value={settings.communication.whatsappEnabled}
        />
      </>
    );
  }

  if (activePanel === 'customMessage') {
    return (
      <>
        <Text style={settingStyles.hintText}>Available variables: {'{studentName}'}, {'{amount}'}, {'{dueDate}'}, {'{date}'}, {'{batchName}'}, {'{status}'}</Text>
        <Field
          label="Fee reminder"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'feeReminder'], value)}
          value={settings.communication.feeReminder}
        />
        <Field
          label="Attendance Present"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'attendancePresent'], value)}
          value={settings.communication.attendancePresent}
        />
        <Field
          label="Absent attendance"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'attendanceAbsent'], value)}
          value={settings.communication.attendanceAbsent}
        />
        <Field
          label="Attendance Leave"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'attendanceLeave'], value)}
          value={settings.communication.attendanceLeave}
        />
        <Field
          label="Attendance Holiday"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'attendanceHoliday'], value)}
          value={settings.communication.attendanceHoliday}
        />
        <Field
          label="Attendance Generic (All)"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'attendanceAll'], value)}
          value={settings.communication.attendanceAll}
        />
        <Field
          label="Homework alert"
          multiline
          onChangeText={(value) => updateDraft(['communication', 'homework'], value)}
          value={settings.communication.homework}
        />
      </>
    );
  }

  if (activePanel === 'sim') {
    return (
      <OptionGroup
        label="Default SIM slot for SMS"
        onSelect={(value) => updateDraft(['communication', 'simSlot'], value)}
        options={['SIM Slot 1', 'SIM Slot 2', 'Ask Every Time']}
        value={settings.communication.simSlot}
      />
    );
  }

  if (activePanel === 'whatsapp') {
    return (
      <OptionGroup
        label="Preferred WhatsApp app"
        onSelect={(value) => updateDraft(['communication', 'whatsappApp'], value)}
        options={['WhatsApp Business', 'WhatsApp', 'Ask Every Time']}
        value={settings.communication.whatsappApp}
      />
    );
  }

  if (activePanel === 'dateFormat') {
    return (
      <OptionGroup
        label="Default date format"
        onSelect={(value) => updateDraft(['configuration', 'dateFormat'], value)}
        options={['dd-MM-yyyy', 'yyyy-MM-dd', 'dd/MM/yyyy', 'MM/dd/yyyy']}
        value={settings.configuration.dateFormat}
      />
    );
  }

  if (activePanel === 'upload') {
    return (
      <OptionGroup
        label="Data upload mode"
        onSelect={(value) => updateDraft(['configuration', 'uploadMode'], value)}
        options={['Live Database', 'Manual Sync', 'Local Only']}
        value={settings.configuration.uploadMode}
      />
    );
  }

  if (activePanel === 'fingerprint') {
    return (
      <ToggleRow
        label="Require fingerprint or device lock on launch"
        onValueChange={(value) => updateDraft(['configuration', 'fingerprintEnabled'], value)}
        value={settings.configuration.fingerprintEnabled}
      />
    );
  }

  return (
    <View style={settingStyles.infoBox}>
      <Text style={settingStyles.infoBoxTitle}>Copyright</Text>
      <Text style={settingStyles.infoBoxText}>Copyright (c) 2026 TCMS</Text>
      <Text style={settingStyles.infoBoxText}>OptiLearn settings are saved per academy and reused across admin sessions.</Text>
    </View>
  );
}

function Field({ label, value, onChangeText, placeholder, multiline }) {
  return (
    <View style={settingStyles.fieldBlock}>
      <Text style={settingStyles.fieldLabel}>{label}</Text>
      <TextInput
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        style={[settingStyles.input, multiline && settingStyles.multilineInput]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
    </View>
  );
}

function ToggleRow({ label, value, onValueChange }) {
  return (
    <View style={settingStyles.toggleRow}>
      <Text style={settingStyles.toggleLabel}>{label}</Text>
      <Switch onValueChange={onValueChange} value={value} />
    </View>
  );
}

function OptionGroup({ label, options, value, onSelect }) {
  return (
    <View style={settingStyles.optionGroup}>
      <Text style={settingStyles.fieldLabel}>{label}</Text>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            style={[settingStyles.optionRow, active && settingStyles.optionRowActive]}>
            <Text style={[settingStyles.optionText, active && settingStyles.optionTextActive]}>{option}</Text>
            {active ? <Ionicons color="#5146df" name="checkmark-circle" size={22} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function ModuleIcon({ config }) {
  if (config.iconSet === 'Ionicons') {
    return <Ionicons color="#ffffff" name={config.icon} size={26} />;
  }

  if (config.iconSet === 'Feather') {
    return <Feather color="#ffffff" name={config.icon} size={24} />;
  }

  return <MaterialCommunityIcons color="#ffffff" name={config.icon} size={26} />;
}

function setValueAtPath(source, path, value) {
  const next = { ...source };
  let cursor = next;
  path.forEach((key, index) => {
    if (index === path.length - 1) {
      cursor[key] = value;
      return;
    }
    cursor[key] = { ...(cursor[key] || {}) };
    cursor = cursor[key];
  });
  return next;
}

function mergeSettings(value) {
  return {
    ...DEFAULT_SETTINGS,
    ...(value || {}),
    signature: {
      ...DEFAULT_SETTINGS.signature,
      ...(value?.signature || {}),
    },
    idCard: {
      ...DEFAULT_SETTINGS.idCard,
      ...(value?.idCard || {}),
    },
    communication: {
      ...DEFAULT_SETTINGS.communication,
      ...(value?.communication || {}),
    },
    configuration: {
      ...DEFAULT_SETTINGS.configuration,
      ...(value?.configuration || {}),
    },
  };
}

async function readCachedSettings(academyId) {
  try {
    const key = academyId ? `${SETTINGS_STORAGE_KEY}:${academyId}` : SETTINGS_STORAGE_KEY;
    const raw = await AsyncStorage.getItem(key);
    return raw ? mergeSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

async function writeCachedSettings(academyId, settings) {
  try {
    const key = academyId ? `${SETTINGS_STORAGE_KEY}:${academyId}` : SETTINGS_STORAGE_KEY;
    await AsyncStorage.setItem(key, JSON.stringify(settings));
  } catch {}
}

const settingStyles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#f3f4f7',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4736c6',
    flexDirection: 'row',
    minHeight: 92,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  headerBack: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginRight: 12,
    width: 48,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
  },
  listContent: {
    paddingBottom: 32,
  },
  sectionHeader: {
    backgroundColor: '#eceef2',
    color: '#5146df',
    fontSize: 16,
    fontWeight: '900',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  row: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 86,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '500',
  },
  rowSubtitle: {
    color: '#6b7280',
    fontSize: 15,
    marginTop: 5,
  },
  modalOverlay: {
    backgroundColor: 'rgba(17, 24, 39, 0.32)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  panel: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '86%',
    paddingBottom: 14,
  },
  panelHeader: {
    alignItems: 'center',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  panelTitle: {
    color: '#111827',
    flex: 1,
    fontSize: 21,
    fontWeight: '900',
  },
  closeButton: {
    alignItems: 'center',
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  panelBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  panelActions: {
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  cancelButton: {
    alignItems: 'center',
    borderColor: '#d1d5db',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    minHeight: 50,
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '800',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    flex: 1,
    minHeight: 50,
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  fieldBlock: {
    marginBottom: 16,
  },
  fieldLabel: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 8,
  },
  input: {
    borderColor: '#d1d5db',
    borderRadius: 12,
    borderWidth: 1,
    color: '#111827',
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  multilineInput: {
    minHeight: 108,
    paddingTop: 12,
  },
  toggleRow: {
    alignItems: 'center',
    borderBottomColor: '#edf0f4',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 64,
  },
  toggleLabel: {
    color: '#111827',
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    paddingRight: 12,
  },
  optionGroup: {
    marginBottom: 16,
  },
  optionRow: {
    alignItems: 'center',
    borderColor: '#e5e7eb',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  optionRowActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#5146df',
  },
  optionText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '700',
  },
  optionTextActive: {
    color: '#5146df',
  },
  hintText: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    color: '#4b5563',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
    padding: 12,
  },
  infoBox: {
    backgroundColor: '#f9fafb',
    borderColor: '#e5e7eb',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16,
  },
  infoBoxTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '900',
  },
  infoBoxText: {
    color: '#4b5563',
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8,
  },
});

const styles = StyleSheet.create({
  backRow: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  backText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: '700',
  },
  heroCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 16,
    padding: 18,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 24,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  heroTextWrap: {
    flex: 1,
  },
  title: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '900',
  },
  subtitle: {
    color: '#5f6c83',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 14,
    padding: 18,
  },
  sectionTitle: {
    color: '#1f2937',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  actionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  bullet: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  actionText: {
    color: '#4b5563',
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  infoText: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 21,
  },
});
