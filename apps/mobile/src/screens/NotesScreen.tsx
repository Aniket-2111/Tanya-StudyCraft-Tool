import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createId, nowIso, type Note } from '@studycraft/shared';
import { getThemePalette } from '@studycraft/ui';
import { readList, writeList } from '../storage';

interface Props {
  dark: boolean;
  refreshKey: number;
  onChanged: () => void;
}

export function NotesScreen({ dark, refreshKey, onChanged }: Props) {
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);

  useEffect(() => {
    readList<Note>('notes').then((list) =>
      setNotes(list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    );
  }, [refreshKey]);

  const saveAll = async (next: Note[]) => {
    setNotes(next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    await writeList('notes', next);
    onChanged();
  };

  const createNote = () => {
    const n: Note = {
      id: createId('note'),
      title: '',
      content: '',
      folder: 'General',
      tags: [],
      isFavorite: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    setEditing(n);
  };

  const saveEditing = async () => {
    if (!editing) return;
    const updated: Note = { ...editing, updatedAt: nowIso() };
    const exists = notes.some((n) => n.id === updated.id);
    const next = exists
      ? notes.map((n) => (n.id === updated.id ? updated : n))
      : [updated, ...notes];
    await saveAll(next);
    setEditing(null);
  };

  const removeNote = async (id: string) => {
    Alert.alert('Delete Note', 'Remove this note from local device storage?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await saveAll(notes.filter((n) => n.id !== id));
          setEditing(null);
        },
      },
    ]);
  };

  if (editing) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.rowBetween}>
          <Pressable onPress={() => setEditing(null)}>
            <Text style={{ color: '#525252', fontWeight: '700' }}>← Back</Text>
          </Pressable>
          <View style={styles.rowGap}>
            <Pressable
              onPress={() =>
                Share.share({
                  title: editing.title || 'Study Note',
                  message: `${editing.title || 'Study Note'}\n\n${editing.content}`,
                })
              }
            >
              <Text style={{ color: '#262626', fontWeight: '700' }}>Share</Text>
            </Pressable>
            <Pressable onPress={saveEditing} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>
        <TextInput
          placeholder="Note title..."
          placeholderTextColor={palette.textSubtle}
          value={editing.title}
          onChangeText={(title) => setEditing({ ...editing, title })}
          style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface, fontSize: 18, fontWeight: '700' }]}
        />
        <TextInput
          placeholder="Folder (e.g., Biology)"
          placeholderTextColor={palette.textSubtle}
          value={editing.folder}
          onChangeText={(folder) => setEditing({ ...editing, folder })}
          style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
        />
        <TextInput
          multiline
          placeholder="Write your notes here..."
          placeholderTextColor={palette.textSubtle}
          value={editing.content}
          onChangeText={(content) => setEditing({ ...editing, content })}
          style={[styles.editor, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
        />
        {notes.some((n) => n.id === editing.id) && (
          <Pressable onPress={() => removeNote(editing.id)} style={styles.dangerBtn}>
            <Text style={styles.primaryBtnText}>Delete Note</Text>
          </Pressable>
        )}
      </ScrollView>
    );
  }

  const filtered = notes.filter((n) =>
    `${n.title} ${n.content} ${n.folder}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.rowBetween}>
        <Text style={[styles.heading, { color: palette.text }]}>My Notes ({notes.length})</Text>
        <Pressable onPress={createNote} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>+ New</Text>
        </Pressable>
      </View>
      <TextInput
        placeholder="Search notes..."
        placeholderTextColor={palette.textSubtle}
        value={search}
        onChangeText={setSearch}
        style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
      />
      {filtered.length === 0 ? (
        <Text style={{ color: palette.textSubtle, textAlign: 'center', marginTop: 24 }}>
          No notes stored locally yet. Tap + New to start writing.
        </Text>
      ) : (
        filtered.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => setEditing(n)}
            style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Text style={[styles.cardTitle, { color: palette.text }]}>{n.title || 'Untitled Note'}</Text>
            <Text numberOfLines={2} style={{ color: palette.textMuted, fontSize: 12, marginTop: 4 }}>
              {n.content || 'Empty note'}
            </Text>
            <Text style={{ color: palette.textSubtle, fontSize: 10, marginTop: 6 }}>
              {n.folder} · Stored on device
            </Text>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heading: { fontSize: 22, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  editor: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 14, minHeight: 260, textAlignVertical: 'top' },
  card: { borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  primaryBtn: { backgroundColor: '#111111', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10 },
  dangerBtn: { backgroundColor: '#171717', paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
