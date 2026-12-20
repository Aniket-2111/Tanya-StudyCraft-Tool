import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  DEFAULT_PREFERENCES,
  getTranslations,
  type UserPreferences,
} from '@studycraft/shared';
import { getThemePalette } from '@studycraft/ui';
import { readPreferences, writePreferences } from './src/storage';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { StudyHubScreen } from './src/screens/StudyHubScreen';
import { ToolsScreen } from './src/screens/ToolsScreen';
import { MoreScreen } from './src/screens/MoreScreen';

type TabId = 'dashboard' | 'notes' | 'hub' | 'tools' | 'more';

export default function App() {
  const sysScheme = useColorScheme();
  const [tab, setTab] = useState<TabId>('dashboard');
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    readPreferences().then(setPrefs);
  }, [refreshKey]);

  // Proper Android hardware back handling: return to Dashboard before exiting
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab !== 'dashboard') {
        setTab('dashboard');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab]);

  const dark =
    prefs.theme === 'system' ? sysScheme === 'dark' : prefs.theme === 'dark';
  const palette = getThemePalette(dark ? 'dark' : 'light');
  const t = getTranslations(prefs.language);

  const handleUpdatePrefs = async (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    await writePreferences(next);
  };

  const bump = () => setRefreshKey((k) => k + 1);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]} edges={['top', 'bottom']}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
          <Text style={[styles.brand, { color: palette.text }]}>STUDYCRAFT</Text>
          <Text style={styles.badge}>Local-First</Text>
        </View>

        <View style={{ flex: 1 }}>
          {tab === 'dashboard' && (
            <DashboardScreen
              prefs={prefs}
              t={t}
              dark={dark}
              refreshKey={refreshKey}
              onNavigateTab={setTab}
            />
          )}
          {tab === 'notes' && <NotesScreen dark={dark} refreshKey={refreshKey} onChanged={bump} />}
          {tab === 'hub' && <StudyHubScreen dark={dark} refreshKey={refreshKey} onChanged={bump} />}
          {tab === 'tools' && <ToolsScreen dark={dark} onChanged={bump} />}
          {tab === 'more' && (
            <MoreScreen
              prefs={prefs}
              t={t}
              dark={dark}
              onUpdatePrefs={handleUpdatePrefs}
              onChanged={bump}
            />
          )}
        </View>

        <View style={[styles.tabBar, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
          {(
            [
              { id: 'dashboard', label: 'Home' },
              { id: 'notes', label: 'Notes' },
              { id: 'hub', label: 'Hub' },
              { id: 'tools', label: 'Tools' },
              { id: 'more', label: 'More' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <Pressable key={item.id} onPress={() => setTab(item.id)} style={styles.tabItem}>
                <Text style={[styles.tabText, { color: active ? '#4F46E5' : palette.textSubtle, fontWeight: active ? '800' : '600' }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  brand: { fontSize: 17, fontWeight: '900', letterSpacing: 0.4 },
  badge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 10,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabText: { fontSize: 12 },
});
