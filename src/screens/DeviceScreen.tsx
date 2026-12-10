import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, FlatList, TextInput, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useTheme, Theme } from '../theme';
import { t } from '../i18n';
import { Entry } from '../discovery';
import { useSession, LogLine } from '../session';
import { kindOf, CORE_QUICK } from '../devices';
import { ask } from '../link/link';

export function DeviceScreen({ entry }: { entry: Entry }) {
  const c = useTheme();
  const [tab, setTab] = useState<'console' | 'wifi'>('console');
  const [prefer, setPrefer] = useState<'ble' | 'tcp' | undefined>(undefined);
  const sess = useSession(entry, prefer);
  const kind = kindOf(entry.name);
  const stateText = sess.state === 'open' ? `${t.connected} · ${t.via[sess.kind ?? 'demo']}` : sess.state === 'connecting' ? t.connecting : t.disconnected;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={[s.bar, { borderColor: c.line }]}>
        <View style={{ flex: 1 }}>
          <Text style={[s.what, { color: c.dim }]}>{kind.what}</Text>
          <Text style={[s.state, { color: sess.state === 'open' ? c.ok : sess.state === 'closed' ? c.bad : c.dim }]}>
            {stateText}{sess.error ? ` · ${sess.error}` : ''}
          </Text>
        </View>
        {sess.state === 'closed' && <Chip c={c} label={t.reconnect} onPress={sess.retry} />}
      </View>
      <View style={[s.tabs, { borderColor: c.line }]}>
        {(['console', 'wifi'] as const).map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.tab, tab === k && { borderBottomColor: c.accent }]}>
            <Text style={{ color: tab === k ? c.text : c.dim, fontWeight: '600' }}>{k === 'console' ? t.console : t.setup}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'console'
        ? <Console c={c} log={sess.log} send={sess.send} quick={[...kind.quick, ...CORE_QUICK]} enabled={sess.state === 'open'} />
        : <Wifi c={c} sess={sess} canBle={!!entry.ble || !!entry.demo} useBle={() => setPrefer('ble')} />}
    </KeyboardAvoidingView>
  );
}

function Console({ c, log, send, quick, enabled }: { c: Theme; log: LogLine[]; send: (l: string) => void; quick: { label: string; line: string }[]; enabled: boolean }) {
  const [line, setLine] = useState('');
  const list = useRef<FlatList<LogLine>>(null);
  useEffect(() => { list.current?.scrollToEnd({ animated: true }); }, [log.length]);
  const go = (l: string) => { if (enabled && l.trim()) { send(l); setLine(''); } };
  return (
    <View style={{ flex: 1 }}>
      <FlatList ref={list} data={log} keyExtractor={(l) => String(l.id)} style={{ flex: 1, backgroundColor: c.monoBg }}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item }) => (
          <Text selectable style={[s.mono, { color: item.dir === 'out' ? c.accent : item.dir === 'note' ? c.bad : c.mono }]}>
            {item.dir === 'out' ? '› ' : ''}{item.text}
          </Text>
        )} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {quick.map((q) => <Chip key={q.line} c={c} label={q.label} onPress={() => go(q.line)} disabled={!enabled} />)}
      </ScrollView>
      <View style={[s.inputRow, { borderColor: c.line }]}>
        <TextInput value={line} onChangeText={setLine} placeholder={t.linePlaceholder} placeholderTextColor={c.dim}
          autoCapitalize="none" autoCorrect={false} spellCheck={false} returnKeyType="send" blurOnSubmit={false}
          onSubmitEditing={() => go(line)} style={[s.input, s.monoInput, { color: c.text, backgroundColor: c.card, borderColor: c.line }]} />
        <Pressable onPress={() => go(line)} disabled={!enabled} style={[s.button, { backgroundColor: enabled ? c.accent : c.line }]}>
          <Text style={s.buttonText}>{t.send}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Wifi({ c, sess, canBle, useBle }: { c: Theme; sess: ReturnType<typeof useSession>; canBle: boolean; useBle: () => void }) {
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const overNet = sess.kind === 'tcp';

  // The Wi-Fi line carries the password: it is sent straight on the link and never goes into the console log
  const run = async (line: string) => {
    const l = sess.link.current;
    if (!l) return;
    setBusy(true);
    try { setStatus((await ask(l, line, { timeoutMs: 15000, quietMs: 400 })).join('\n')); }
    catch (e: any) { setStatus(e?.message ?? String(e)); }
    finally { setBusy(false); }
  };
  useEffect(() => { if (sess.state === 'open') run('++wifi'); }, [sess.state]);

  const quoted = /\s/.test(ssid) ? `"${ssid}"` : ssid;
  return (
    <ScrollView contentContainerStyle={s.form}>
      <Text style={[s.formTitle, { color: c.text }]}>{t.wifiTitle}</Text>
      <Text style={[s.help, { color: c.dim }]}>{t.wifiHelp}</Text>
      {status && <Text style={[s.mono, { color: c.text }]}>{t.status}: {status}</Text>}
      {overNet ? (
        <>
          <Text style={[s.help, { color: c.bad }]}>{t.wifiOnlyBle}</Text>
          {canBle && <Chip c={c} label={t.via.ble} onPress={useBle} />}
        </>
      ) : (
        <>
          <TextInput value={ssid} onChangeText={setSsid} placeholder={t.ssid} placeholderTextColor={c.dim} autoCapitalize="none" autoCorrect={false}
            style={[s.input, { flex: 0, color: c.text, backgroundColor: c.card, borderColor: c.line }]} />
          <TextInput value={pass} onChangeText={setPass} placeholder={t.password} placeholderTextColor={c.dim} secureTextEntry autoCapitalize="none"
            textContentType="password" style={[s.input, { flex: 0, color: c.text, backgroundColor: c.card, borderColor: c.line }]} />
          <Pressable disabled={busy || sess.state !== 'open' || !ssid} onPress={() => run(`++wifi ${quoted} ${pass}`)}
            style={[s.button, s.wide, { backgroundColor: busy || !ssid ? c.line : c.accent }]}>
            <Text style={s.buttonText}>{busy ? t.connecting : t.join}</Text>
          </Pressable>
          <Pressable disabled={busy || sess.state !== 'open'} onPress={() => run('++wifi off')} style={[s.button, s.wide, { backgroundColor: c.card, borderColor: c.line, borderWidth: StyleSheet.hairlineWidth }]}>
            <Text style={[s.buttonText, { color: c.bad }]}>{t.forget}</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

function Chip({ c, label, onPress, disabled }: { c: Theme; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.chip, { borderColor: c.line, backgroundColor: c.card, opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}>
      <Text style={{ color: c.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  what: { fontSize: 13 },
  state: { fontSize: 15, fontWeight: '600', marginTop: 2 },
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  mono: { fontFamily: mono, fontSize: 13, lineHeight: 19 },
  chips: { gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  chip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  inputRow: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  monoInput: { fontFamily: mono, fontSize: 15 },
  button: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center', alignItems: 'center' },
  wide: { alignSelf: 'stretch' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  form: { padding: 16, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  formTitle: { fontSize: 20, fontWeight: '600' },
  help: { fontSize: 15, lineHeight: 21 },
});
