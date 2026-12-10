import { useEffect, useState } from 'react';
import { View, Text, Pressable, Switch, StyleSheet, Linking, ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from './src/theme';
import { t } from './src/i18n';
import { useDiscovery, Entry } from './src/discovery';
import { DeviceList } from './src/screens/DeviceList';
import { DeviceScreen } from './src/screens/DeviceScreen';
import { kindOf } from './src/devices';
import { PORT } from './src/link/tcp';

type Route = { name: 'list' } | { name: 'device'; entry: Entry } | { name: 'settings' };

export default function App() {
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}

function Main() {
  const c = useTheme();
  const [route, setRoute] = useState<Route>({ name: 'list' });
  const [demo, setDemo] = useState(false);
  const [manual, setManual] = useState<{ host: string; port: number }[]>([]);
  const { list, bleProblem } = useDiscovery(demo, manual);

  // settings stay on the phone only
  useEffect(() => { AsyncStorage.getItem('demo').then((v) => setDemo(v === '1')).catch(() => {}); }, []);
  const setDemoSaved = (v: boolean) => { setDemo(v); AsyncStorage.setItem('demo', v ? '1' : '0').catch(() => {}); };

  const addManual = (text: string) => {
    const [host, port] = text.split(':');
    const m = { host, port: Number(port) || PORT };
    setManual((l) => (l.some((x) => x.host === m.host && x.port === m.port) ? l : [...l, m]));
    setRoute({ name: 'device', entry: { key: `${m.host}:${m.port}`, name: m.host, net: m, seen: Date.now() } });
  };

  const title = route.name === 'device' ? kindOf(route.entry.name).title : route.name === 'settings' ? t.settings : t.appTitle;
  const sub = route.name === 'device' ? route.entry.name : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="auto" />
      <View style={[s.header, { borderColor: c.line }]}>
        <View style={s.side}>
          {route.name !== 'list' && (
            <Pressable onPress={() => setRoute({ name: 'list' })} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back}>
              <Text style={[s.link, { color: c.accent }]}>‹ {t.back}</Text>
            </Pressable>
          )}
        </View>
        <View style={{ alignItems: 'center', flex: 2 }}>
          <Text style={[s.title, { color: c.text }]} numberOfLines={1}>{title}</Text>
          {sub && <Text style={{ color: c.dim, fontSize: 12 }} numberOfLines={1}>{sub}</Text>}
        </View>
        <View style={[s.side, { alignItems: 'flex-end' }]}>
          {route.name === 'list' && (
            <Pressable onPress={() => setRoute({ name: 'settings' })} hitSlop={12} accessibilityRole="button">
              <Text style={[s.link, { color: c.accent }]}>{t.settings}</Text>
            </Pressable>
          )}
        </View>
      </View>
      {route.name === 'list' && <DeviceList list={list} bleProblem={bleProblem} onOpen={(e) => setRoute({ name: 'device', entry: e })} onAdd={addManual} />}
      {route.name === 'device' && <DeviceScreen entry={route.entry} />}
      {route.name === 'settings' && (
        <ScrollView contentContainerStyle={s.page}>
          <View style={[s.card, { backgroundColor: c.card, borderColor: c.line }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontSize: 17 }}>{t.demo}</Text>
              <Text style={{ color: c.dim, fontSize: 13, marginTop: 4 }}>{t.demoHelp}</Text>
            </View>
            <Switch value={demo} onValueChange={setDemoSaved} />
          </View>
          <Text style={{ color: c.dim, fontSize: 15, lineHeight: 21 }}>{t.about}</Text>
          <Pressable onPress={() => Linking.openURL('https://hardcraft.ai/app')}>
            <Text style={[s.link, { color: c.accent }]}>hardcraft.ai/app</Text>
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  side: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  link: { fontSize: 16 },
  page: { padding: 16, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
});
