import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import {
  DEFAULT_FLOW_LAYOUT,
  DEFAULT_PRINT_RATE_CARD,
  addPageNumbersToPdf,
  addPdfMargins,
  calculatePrintQuote,
  imposeVectorPagesNUp,
  insertBlankPages,
  inspectPdf,
  mergePdfs,
  rotatePdfPages,
  type NUpOption,
} from '@studycraft/pdf-engine';
import { getThemePalette } from '@studycraft/ui';
import { copyPdfToLocalStorage, deleteLocalPdfFile, readList, writeList } from '../storage';
import { readLocalFileBytes, writeTempPdfAndReturnUri } from '../pdf-native';

interface Props {
  dark: boolean;
  refreshKey: number;
  onChanged: () => void;
}

export function StudyHubScreen({ dark, refreshKey, onChanged }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [section, setSection] = useState<'pdfs' | 'flow' | 'print' | 'tasks' | 'flashcards'>('pdfs');
  const [pdfs, setPdfs] = useState<PdfDocumentMeta[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [taskInput, setTaskInput] = useState('');
  const [deckTitle, setDeckTitle] = useState('');

  // Mobile FLOW & PDF Tools state
  const [busy, setBusy] = useState(false);
  const [nUp, setNUp] = useState<NUpOption>(4);
  const [printPages, setPrintPages] = useState('40');
  const [printCopies, setPrintCopies] = useState('1');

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
      let pageCount = 0;
      try {
        const bytes = await readLocalFileBytes(localUri);
        pageCount = (await inspectPdf(bytes)).pageCount;
      } catch {
        // Keep 0 if encrypted/unsupported
      }
      const meta: PdfDocumentMeta = {
        id,
        title: asset.name.replace(/\.pdf$/i, ''),
        fileName: asset.name,
        fileSize: asset.size ?? 0,
        pageCount,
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

  const shareUri = async (uri: string, title: string) => {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      Alert.alert('Sharing unavailable', 'Native share sheet is not available on this device.');
      return;
    }
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: title });
  };

  const runMobileFlowNUp = async () => {
    if (pdfs.length === 0 || !pdfs[0].localUri) {
      Alert.alert('Add a PDF first', 'Import a PDF in the PDFs tab first.');
      return;
    }
    setBusy(true);
    try {
      const bytes = await readLocalFileBytes(pdfs[0].localUri);
      const info = await inspectPdf(bytes);
      const specs = Array.from({ length: info.pageCount }, (_, i) => ({
        pdfBytes: bytes,
        pageIndex: i,
      }));
      const res = await imposeVectorPagesNUp([bytes], specs, {
        ...DEFAULT_FLOW_LAYOUT,
        nUp,
        orientation: nUp === 1 ? 'portrait' : 'landscape',
      });
      const outUri = await writeTempPdfAndReturnUri(res.bytes, `studycraft-flow-${nUp}up.pdf`);
      await shareUri(outUri, `FLOW ${nUp}-up Export`);
    } catch (err) {
      Alert.alert('FLOW Error', err instanceof Error ? err.message : 'Could not impose PDF.');
    } finally {
      setBusy(false);
    }
  };

  const runMobileTool = async (
    kind: 'rotate' | 'numbers' | 'margins' | 'blank' | 'merge'
  ) => {
    setBusy(true);
    try {
      if (kind === 'merge') {
        if (pdfs.length < 2 || !pdfs[0].localUri || !pdfs[1].localUri) {
          Alert.alert('Need 2+ PDFs', 'Import at least two PDFs to merge.');
          return;
        }
        const a = await readLocalFileBytes(pdfs[0].localUri);
        const b = await readLocalFileBytes(pdfs[1].localUri);
        const merged = await mergePdfs([a, b]);
        const uri = await writeTempPdfAndReturnUri(merged, 'studycraft-merged.pdf');
        await shareUri(uri, 'Merged PDF');
        return;
      }

      if (pdfs.length === 0 || !pdfs[0].localUri) {
        Alert.alert('Add a PDF first', 'Import a PDF in the PDFs tab first.');
        return;
      }
      const bytes = await readLocalFileBytes(pdfs[0].localUri);
      let out: Uint8Array;
      let name = 'studycraft-output.pdf';
      if (kind === 'rotate') {
        out = await rotatePdfPages(bytes, 90);
        name = 'rotated.pdf';
      } else if (kind === 'numbers') {
        out = await addPageNumbersToPdf(bytes);
        name = 'numbered.pdf';
      } else if (kind === 'margins') {
        out = await addPdfMargins(bytes, { top: 12, right: 12, bottom: 12, left: 12 }, 6);
        name = 'margins.pdf';
      } else {
        out = await insertBlankPages(bytes, { placement: 'end', count: 1 });
        name = 'with-blank.pdf';
      }
      const uri = await writeTempPdfAndReturnUri(out, name);
      await shareUri(uri, name);
    } catch (err) {
      Alert.alert('Tool Error', err instanceof Error ? err.message : 'PDF operation failed.');
    } finally {
      setBusy(false);
    }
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

  const printQuote = calculatePrintQuote(
    {
      pageCount: Math.max(1, Number(printPages) || 1),
      copies: Math.max(1, Number(printCopies) || 1),
      colorMode: 'bw',
      paperType: 'standard-70gsm',
      sides: 'double',
      binding: 'wire-spiral',
    },
    DEFAULT_PRINT_RATE_CARD
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: palette.text }]}>Study &amp; PDF Hub</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {(
          [
            { id: 'pdfs', label: 'PDFs' },
            { id: 'flow', label: 'FLOW' },
            { id: 'print', label: 'Print Est.' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'flashcards', label: 'Cards' },
          ] as const
        ).map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => setSection(tab.id)}
            style={[styles.tab, section === tab.id && { backgroundColor: '#111111' }]}
          >
            <Text style={{ color: section === tab.id ? '#FFFFFF' : palette.textMuted, fontWeight: '700', fontSize: 12 }}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {busy && <ActivityIndicator color="#111111" size="small" />}

      {section === 'pdfs' && (
        <View style={{ gap: 10 }}>
          <Pressable onPress={pickPdf} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>+ Import PDF from Device</Text>
          </Pressable>
          <Text style={{ fontSize: 11, color: palette.textSubtle }}>
            PDFs stay stored locally in device storage — never uploaded.
          </Text>
          {pdfs.length === 0 ? (
            <Text style={{ color: palette.textSubtle, marginTop: 12 }}>No PDFs imported yet.</Text>
          ) : (
            pdfs.map((doc) => (
              <View key={doc.id} style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>{doc.title}</Text>
                <Text style={{ fontSize: 11, color: palette.textSubtle }}>
                  {doc.pageCount > 0 ? `${doc.pageCount} pg · ` : ''}
                  {formatBytes(doc.fileSize)}
                </Text>
                <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
                  {doc.localUri && (
                    <Pressable onPress={() => shareUri(doc.localUri!, doc.title)}>
                      <Text style={{ color: '#111111', fontWeight: '700', fontSize: 12 }}>Share / Open</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => removePdf(doc)}>
                    <Text style={{ color: '#171717', fontWeight: '700', fontSize: 12 }}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {section === 'flow' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, gap: 10 }]}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>Native Vector FLOW (N-up)</Text>
            <Text style={{ fontSize: 11, color: palette.textSubtle }}>
              Operates on your latest imported PDF using pure JS pdf-lib (text stays sharp). Heavy pixel filters require the web FLOW Studio.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {([1, 2, 3, 4, 6, 8, 9, 12, 16] as NUpOption[]).map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setNUp(n)}
                  style={[styles.chip, nUp === n && { backgroundColor: '#111111' }]}
                >
                  <Text style={{ color: nUp === n ? '#FFFFFF' : palette.text, fontWeight: '700', fontSize: 12 }}>
                    {n}-up
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable disabled={busy} onPress={runMobileFlowNUp} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Export &amp; Share {nUp}-up PDF</Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, gap: 8 }]}>
            <Text style={[styles.cardTitle, { color: palette.text }]}>Quick Local PDF Tools</Text>
            {(
              [
                { id: 'merge', label: 'Merge Top 2 PDFs' },
                { id: 'rotate', label: 'Rotate All Pages 90°' },
                { id: 'numbers', label: 'Add Page Numbers' },
                { id: 'margins', label: 'Add Margins + Gutter' },
                { id: 'blank', label: 'Insert Blank Page at End' },
              ] as const
            ).map((tool) => (
              <Pressable key={tool.id} disabled={busy} onPress={() => runMobileTool(tool.id)} style={[styles.toolBtn, { borderColor: palette.border }]}>
                <Text style={{ color: palette.text, fontWeight: '600', fontSize: 13 }}>{tool.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {section === 'print' && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, gap: 10 }]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>Print Estimate (Illustrative)</Text>
          <Text style={{ fontSize: 11, color: '#525252' }}>
            B&amp;W double-sided + wire spiral estimate only. No live print checkout or document upload happens here.
          </Text>
          <View style={styles.rowGap}>
            <TextInput
              keyboardType="numeric"
              value={printPages}
              onChangeText={setPrintPages}
              placeholder="Pages"
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border }]}
            />
            <TextInput
              keyboardType="numeric"
              value={printCopies}
              onChangeText={setPrintCopies}
              placeholder="Copies"
              style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border }]}
            />
          </View>
          <Text style={{ color: '#111111', fontSize: 22, fontWeight: '800' }}>
            Est. ₹{printQuote.totalEstimate.toFixed(2)}
          </Text>
          <Text style={{ fontSize: 12, color: palette.textMuted }}>
            {printQuote.totalSheets} total sheets · Delivery: {printQuote.deliveryFee === 0 ? 'Free' : `₹${printQuote.deliveryFee}`}
          </Text>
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
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#E5E5E5' },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: '#E5E5E5' },
  toolBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  primaryBtn: { backgroundColor: '#111111', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
