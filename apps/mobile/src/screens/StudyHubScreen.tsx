import React, { useEffect, useState } from 'react';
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
import * as Sharing from 'expo-sharing';
import {
  createId,
  formatBytes,
  nowIso,
  type FlashcardDeck,
  type PdfDocumentMeta,
  type StudyTask,
} from '@studycraft/shared';
import { getThemePalette } from '@studycraft/ui';
import { copyPdfToLocalStorage, deleteLocalPdfFile, readList, writeList } from '../storage';

interface Props {
  dark: boolean;
  refreshKey: number;
  onChanged: () => void;
}

export function StudyHubScreen({ dark, refreshKey, onChanged }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [section, setSection] = useState<'pdfs' | 'tasks' | 'flashcards'>('pdfs');
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [deckTitle, setDeckTitle] = useState('');

  useEffect(() => {
    (async () => {
      const [p, tk, dk] = await Promise.all([
        readList<PdfDocumentMeta>('pdfMeta'),
        readList<StudyTask>('tasks'),
        readList<FlashcardDeck>('flashcardDecks'),
      ]);
      setPdfs(p);
      setTasks(tk);
      setDecks(dk);
    })();
  }, [refreshKey]);

  const pickPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const id = createId('pdf');
    try {
      const localUri = await copyPdfToLocalStorage(asset.uri, id, asset.name);
      const meta: PdfDocumentMeta = {
        id,
        title: asset.name.replace(/\.pdf$/i, ''),
        fileName: asset.name,
        fileSize: asset.size ?? 0,
        pageCount: 0,
        tags: [],
        bookmarks: [],
        highlights: [],
        pageNotes: [],
        lastReadPage: 1,
        localUri,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      const next = [meta, ...pdfs];
      setPdfs(next);
      await writeList('pdfMeta', next);
      onChanged();
    } catch {
      Alert.alert('Import Error', 'Could not copy this PDF into device storage.');
    }
  };

  const sharePdf = async (doc: PdfDocumentMeta) => {
    if (!doc.localUri) return;
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert('Sharing unavailable', 'Native share sheet is not available on this device.');
      return;
    }
    await Sharing.shareAsync(doc.localUri, { mimeType: 'application/pdf', dialogTitle: doc.title });
  };

  const removePdf = async (doc: PdfDocumentMeta) => {
    await deleteLocalPdfFile(doc.localUri);
    const next = pdfs.filter((p) => p.id !== doc.id);
    setPdfs(next);
    await writeList('pdfMeta', next);
    onChanged();
  };

  const addTask = async () => {
    if (!taskInput.trim()) return;
    const next: StudyTask[] = [
      {
        id: createId('task'),
        title: taskInput.trim(),
        priority: 'medium',
        isAssignment: false,
        completed: false,
        reminderEnabled: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
      ...tasks,
    ];
    setTasks(next);
    setTaskInput('');
    await writeList('tasks', next);
    onChanged();
  };

  const toggleTask = async (id: string) => {
    const next = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed, updatedAt: nowIso() } : t));
    setTasks(next);
    await writeList('tasks', next);
    onChanged();
  };

  const addDeck = async () => {
    if (!deckTitle.trim()) return;
    const next: FlashcardDeck[] = [
      {
        id: createId('deck'),
        title: deckTitle.trim(),
        isFavorite: false,
        cards: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      },
      ...decks,
    ];
    setDecks(next);
    setDeckTitle('');
    await writeList('flashcardDecks', next);
    onChanged();
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: palette.text }]}>Study Hub</Text>
      <View style={styles.tabs}>
        {(['pdfs', 'tasks', 'flashcards'] as const).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setSection(tab)}
            style={[styles.tab, section === tab && { backgroundColor: '#4F46E5' }]}
          >
            <Text style={{ color: section === tab ? '#FFFFFF' : palette.textMuted, fontWeight: '700', fontSize: 12 }}>
              {tab === 'pdfs' ? 'PDFs' : tab === 'tasks' ? 'Tasks' : 'Flashcards'}
            </Text>
          </Pressable>
        ))}
      </View>

      {section === 'pdfs' && (
        <View style={{ gap: 10 }}>
          <Pressable onPress={pickPdf} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>+ Import PDF from Device</Text>
          </Pressable>
          <Text style={{ fontSize: 11, color: palette.textSubtle }}>
            PDFs stay stored locally in app storage and can be shared via the native Android share sheet.
          </Text>
          {pdfs.length === 0 ? (
            <Text style={{ color: palette.textSubtle, marginTop: 12 }}>No PDFs imported yet.</Text>
          ) : (
            pdfs.map((doc) => (
              <View key={doc.id} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>{doc.title}</Text>
                <Text style={{ fontSize: 11, color: palette.textSubtle }}>{formatBytes(doc.fileSize)}</Text>
                <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                  <Pressable onPress={() => sharePdf(doc)}>
                    <Text style={{ color: '#4F46E5', fontWeight: '700', fontSize: 12 }}>Share / Open</Text>
                  </Pressable>
                  <Pressable onPress={() => removePdf(doc)}>
                    <Text style={{ color: '#E11D48', fontWeight: '700', fontSize: 12 }}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {section === 'tasks' && (
        <View style={{ gap: 10 }}>
          <View style={styles.rowGap}>
            <TextInput
              placeholder="Add study task..."
              placeholderTextColor={palette.textSubtle}
              value={taskInput}
              onChangeText={setTaskInput}
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
            />
            <Pressable onPress={addTask} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Add</Text>
            </Pressable>
          </View>
          {tasks.map((task) => (
            <Pressable
              key={task.id}
              onPress={() => toggleTask(task.id)}
              style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              <Text style={{ color: task.completed ? palette.textSubtle : palette.text, textDecorationLine: task.completed ? 'line-through' : 'none', fontWeight: '600' }}>
                {task.completed ? '✓ ' : '○ '}
                {task.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {section === 'flashcards' && (
        <View style={{ gap: 10 }}>
          <View style={styles.rowGap}>
            <TextInput
              placeholder="New deck title..."
              placeholderTextColor={palette.textSubtle}
              value={deckTitle}
              onChangeText={setDeckTitle}
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
            />
            <Pressable onPress={addDeck} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Add</Text>
            </Pressable>
          </View>
          {decks.map((d) => (
            <View key={d.id} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>{d.title}</Text>
              <Text style={{ fontSize: 12, color: palette.textSubtle }}>{d.cards.length} cards · stored locally</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 12 },
  heading: { fontSize: 22, fontWeight: '800' },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#E2E8F0' },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  primaryBtn: { backgroundColor: '#4F46E5', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
