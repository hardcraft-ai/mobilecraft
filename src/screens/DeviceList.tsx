import { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme';
import { t } from '../i18n';
import { Entry, BleProblem } from '../discovery';
import { kindOf } from '../devices';

export function DeviceList({ list, bleProblem, onOpen, onAdd }: {
  list: Entry[]; bleProblem: BleProblem; onOpen: (e: Entry) => void; onAdd: (host: string) => void;
}) {
  const c = useTheme();
  const [addr, setAddr] = useState('');
  return (
    <ScrollView contentContainerStyle={s.page}>
      {bleProblem && (
        <Text style={[s.note, { color: c.bad }]}>{bleProblem === 'off' ? t.bluetoothOff : t.bluetoothDenied}</Text>
      )}
      <View style={s.head}>
        <Text style={[s.section, { color: c.dim }]}>{t.nearby}</Text>
        <ActivityIndicator size="small" color={c.dim} />
      </View>
      {list.length === 0 && <Text style={[s.note, { color: c.dim }]}>{t.none}</Text>}
      {list.map((e) => {
        const k = kindOf(e.name);
        const via = [e.ble && t.via.ble, e.net && t.via.tcp, e.demo && t.via.demo].filter(Boolean).join(' · ');
        return (
          <Pressable key={e.key} onPress={() => onOpen(e)} accessibilityRole="button"
            style={({ pressed }) => [s.card, { backgroundColor: c.card, borderColor: c.line, opacity: pressed ? 0.7 : 1 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.title, { color: c.text }]}>{k.title}</Text>
              <Text style={[s.sub, { color: c.dim }]}>{e.name}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[s.via, { color: c.accent }]}>{via}</Text>
              {e.ble?.rssi != null && <Text style={[s.sub, { color: c.dim }]}>{e.ble.rssi} dBm</Text>}
            </View>
          </Pressable>
        );
      })}
      <Text style={[s.section, { color: c.dim, marginTop: 24 }]}>{t.byAddress}</Text>
      <View style={s.row}>
        <TextInput value={addr} onChangeText={setAddr} placeholder={t.address} placeholderTextColor={c.dim}
          autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="go"
          onSubmitEditing={() => { if (addr.trim()) { onAdd(addr.trim()); setAddr(''); } }}
          style={[s.input, { color: c.text, backgroundColor: c.card, borderColor: c.line }]} />
        <Pressable onPress={() => { if (addr.trim()) { onAdd(addr.trim()); setAddr(''); } }}
          style={[s.button, { backgroundColor: c.accent }]}><Text style={s.buttonText}>{t.connect}</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 16, gap: 10, maxWidth: 720, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  section: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  note: { fontSize: 15, lineHeight: 21 },
  card: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 13, marginTop: 2 },
  via: { fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, borderWidth: StyleSheet.hairlineWidth, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  button: { borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
