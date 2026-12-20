import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  SUPPORTED_LANGUAGES,
  type LanguageCode,
  type ThemeMode,
  type TranslationDictionary,
  type UserPreferences,
} from '@studycraft/shared';
import { getThemePalette } from '@studycraft/ui';
import {
  clearAllMobileData,
  exportMobileBackupToFile,
  importMobileBackupFromJson,
} from '../storage';

interface Props {
  prefs: UserPreferences;
  t: TranslationDictionary;
  dark: boolean;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => Promise<void>;
  onChanged: () => void;
}

export function MoreScreen({ prefs, t, dark, onUpdatePrefs, onChanged }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [aiEndpoint, setAiEndpoint] = useState(process.env.EXPO_PUBLIC_AI_ENDPOINT ?? '');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [nameInput, setNameInput] = useState(prefs.displayName === 'Student' ? '' : prefs.displayName);
  const [institutionInput, setInstitutionInput] = useState(prefs.institution ?? '');
  const [courseInput, setCourseInput] = useState(prefs.course ?? '');
  const [subjectInput, setSubjectInput] = useState(prefs.defaultSubject ?? '');

  const saveLocalProfile = async () => {
    await onUpdatePrefs({
      displayName: nameInput.trim() || 'Student',
      institution: institutionInput.trim() || undefined,
      course: courseInput.trim() || undefined,
      defaultSubject: subjectInput.trim() || undefined,
      profileSetupDone: true,
    });
    Alert.alert('Saved Locally', 'Your student profile is stored only on this device.');
  };

  const handleExport = async () => {
    try {
      const uri = await exportMobileBackupToFile();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export StudyCraft Backup' });
      } else {
        Alert.alert('Backup Saved', uri);
      }
    } catch {
      Alert.alert('Backup Error', 'Could not create local backup file.');
    }
  };

  const handleImport = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    try {
      const raw = await FileSystem.readAsStringAsync(res.assets[0].uri);
      const count = await importMobileBackupFromJson(raw);
      onChanged();
      Alert.alert('Restore Complete', `Restored ${count} study records locally.`);
    } catch (err) {
      Alert.alert('Restore Failed', err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const handleClear = () => {
    Alert.alert('Clear All Local Data', 'This permanently erases all local notes, PDFs, tasks, and decks on this device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Erase Everything',
        style: 'destructive',
        onPress: async () => {
          await clearAllMobileData();
          onChanged();
        },
      },
    ]);
  };

  const askAIWithConsent = () => {
    if (!aiEndpoint.trim()) {
      Alert.alert(t.tutor.unconfiguredTitle, 'Set your deployed Vercel StudyCraft /api/ai URL to use optional AI tutoring.');
      return;
    }
    if (!aiPrompt.trim()) return;
    Alert.alert(t.tutor.consentTitle, t.tutor.consentBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.tutor.consentAccept,
        onPress: async () => {
          try {
            const res = await fetch(aiEndpoint.trim(), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                mode: 'explain-simple',
                prompt: aiPrompt.trim(),
                targetLanguage: prefs.language,
                consentGiven: true,
              }),
            });
            const data = await res.json();
            setAiReply(data.content || data.error || 'No response.');
          } catch {
            setAiReply('Could not reach AI endpoint. All offline features continue to work.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: palette.text }]}>Profile, Settings &amp; Privacy</Text>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Local Student Profile (No Account)</Text>
        <TextInput placeholder="Your name (e.g., Tanya)" placeholderTextColor={palette.textSubtle} value={nameInput} onChangeText={setNameInput} style={[styles.input, { color: palette.text, borderColor: palette.border }]} />
        <TextInput placeholder="School / College (optional)" placeholderTextColor={palette.textSubtle} value={institutionInput} onChangeText={setInstitutionInput} style={[styles.input, { color: palette.text, borderColor: palette.border }]} />
        <TextInput placeholder="Course / Class (optional)" placeholderTextColor={palette.textSubtle} value={courseInput} onChangeText={setCourseInput} style={[styles.input, { color: palette.text, borderColor: palette.border }]} />
        <TextInput placeholder="Default Subject (optional)" placeholderTextColor={palette.textSubtle} value={subjectInput} onChangeText={setSubjectInput} style={[styles.input, { color: palette.text, borderColor: palette.border }]} />
        <Pressable onPress={saveLocalProfile} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Save Local Profile</Text>
        </Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Language</Text>
        <View style={styles.rowGap}>
          {SUPPORTED_LANGUAGES.map((l) => (
            <Pressable
              key={l.code}
              onPress={() => onUpdatePrefs({ language: l.code as LanguageCode })}
              style={[styles.chip, prefs.language === l.code && { backgroundColor: '#111111' }]}
            >
              <Text style={{ color: prefs.language === l.code ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '700' }}>
                {l.nativeName}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Appearance</Text>
        <View style={styles.rowGap}>
          {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => onUpdatePrefs({ theme: mode })}
              style={[styles.chip, prefs.theme === mode && { backgroundColor: '#111111' }]}
            >
              <Text style={{ color: prefs.theme === mode ? '#FFFFFF' : palette.text, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' }}>
                {mode}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>{t.tutor.title}</Text>
        <TextInput
          placeholder="Optional Vercel /api/ai endpoint URL"
          placeholderTextColor={palette.textSubtle}
          value={aiEndpoint}
          onChangeText={setAiEndpoint}
          style={[styles.input, { color: palette.text, borderColor: palette.border }]}
        />
        <TextInput
          placeholder={t.tutor.placeholder}
          placeholderTextColor={palette.textSubtle}
          value={aiPrompt}
          onChangeText={setAiPrompt}
          style={[styles.input, { color: palette.text, borderColor: palette.border }]}
        />
        <Pressable onPress={askAIWithConsent} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>{t.tutor.askButton}</Text>
        </Pressable>
        {aiReply !== '' && (
          <Text style={{ color: palette.textMuted, fontSize: 12, lineHeight: 18 }}>{aiReply}</Text>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>{t.privacy.title}</Text>
        <Text style={{ fontSize: 12, color: palette.textMuted, lineHeight: 17 }}>{t.privacy.localWarning}</Text>
        <Pressable onPress={handleExport} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>{t.privacy.exportBackup}</Text>
        </Pressable>
        <Pressable onPress={handleImport} style={[styles.secondaryBtn, { borderColor: palette.border }]}>
          <Text style={{ color: palette.text, fontWeight: '700' }}>{t.privacy.restoreBackup}</Text>
        </Pressable>
        <Pressable onPress={handleClear} style={styles.dangerBtn}>
          <Text style={styles.primaryBtnText}>{t.privacy.clearAllData}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 12 },
  heading: { fontSize: 22, fontWeight: '800' },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#E5E5E5' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13 },
  primaryBtn: { backgroundColor: '#111111', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  secondaryBtn: { borderWidth: 1, paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  dangerBtn: { backgroundColor: '#171717', paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
