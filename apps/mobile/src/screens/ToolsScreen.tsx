import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { createId, formatDuration, nowIso, type StudySession } from '@studycraft/shared';
import { analyzeTextMetrics, calculatePercentage, evaluateScientificExpression } from '@studycraft/study-engine';
import { getThemePalette } from '@studycraft/ui';
import { readList, writeList } from '../storage';

interface Props {
  dark: boolean;
  onChanged: () => void;
}

export function ToolsScreen({ dark, onChanged }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [sec, setSec] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [expr, setExpr] = useState('');
  const [calcOut, setCalcOut] = useState('');
  const [obt, setObt] = useState('450');
  const [tot, setTot] = useState('500');
  const [text, setText] = useState('');

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSec((prev) => (prev <= 1 ? (setRunning(false), 0) : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const logSession = async () => {
    const existing = await readList<StudySession>('studySessions');
    const session: StudySession = {
      id: createId('sess'),
      title: 'Mobile Pomodoro',
      durationMinutes: 25,
      pomodoroFocusMinutes: 25,
      pomodoroBreakMinutes: 5,
      completedMinutes: 25,
      goals: [],
      mode: 'individual',
      status: 'completed',
      startedAt: nowIso(),
      completedAt: nowIso(),
    };
    await writeList('studySessions', [session, ...existing]);
    onChanged();
    setRunning(false);
    setSec(25 * 60);
  };

  const evaluate = () => {
    try {
      setCalcOut(String(evaluateScientificExpression(expr, 'deg')));
    } catch (e) {
      setCalcOut(e instanceof Error ? e.message : 'Error');
    }
  };

  const metrics = analyzeTextMetrics(text);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: palette.text }]}>Student Tools</Text>

      <View style={[styles.card, { backgroundColor: '#111111' }]}>
        <Text style={{ color: '#F5F5F5', fontWeight: '700', fontSize: 12 }}>POMODORO TIMER</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 48, fontWeight: '800', marginVertical: 8 }}>
          {formatDuration(sec)}
        </Text>
        <View style={styles.rowGap}>
          <Pressable onPress={() => setRunning((r) => !r)} style={styles.whiteBtn}>
            <Text style={{ color: '#111111', fontWeight: '700' }}>{running ? 'Pause' : 'Start'}</Text>
          </Pressable>
          <Pressable onPress={() => { setRunning(false); setSec(25 * 60); }} style={styles.ghostBtn}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Reset</Text>
          </Pressable>
          <Pressable onPress={logSession} style={styles.ghostBtn}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Log 25m</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Scientific Calculator</Text>
        <TextInput
          placeholder="e.g., sin(30) + sqrt(81)"
          placeholderTextColor={palette.textSubtle}
          value={expr}
          onChangeText={setExpr}
          style={[styles.input, { color: palette.text, borderColor: palette.border }]}
        />
        <Pressable onPress={evaluate} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Calculate</Text>
        </Pressable>
        {calcOut !== '' && <Text style={{ color: '#262626', fontSize: 18, fontWeight: '700' }}>= {calcOut}</Text>}
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Percentage Calculator</Text>
        <View style={styles.rowGap}>
          <TextInput keyboardType="numeric" value={obt} onChangeText={setObt} style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border }]} />
          <Text style={{ color: palette.textMuted }}>/</Text>
          <TextInput keyboardType="numeric" value={tot} onChangeText={setTot} style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border }]} />
        </View>
        <Text style={{ color: '#111111', fontSize: 20, fontWeight: '800' }}>
          {calculatePercentage(Number(obt), Number(tot))}%
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 }]}>
        <Text style={[styles.cardTitle, { color: palette.text }]}>Word & Reading Time Counter</Text>
        <TextInput
          multiline
          placeholder="Paste text here..."
          placeholderTextColor={palette.textSubtle}
          value={text}
          onChangeText={setText}
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top', color: palette.text, borderColor: palette.border }]}
        />
        <Text style={{ color: palette.textMuted, fontSize: 12 }}>
          {metrics.words} words · {metrics.characters} chars · {metrics.readingTimeMinutes} min read
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 12 },
  heading: { fontSize: 22, fontWeight: '800' },
  card: { borderRadius: 16, padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14 },
  primaryBtn: { backgroundColor: '#111111', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  whiteBtn: { backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  ghostBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
});
