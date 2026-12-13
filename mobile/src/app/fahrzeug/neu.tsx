import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { MotorcycleForm, type MotorcycleFormResult } from '@/components/MotorcycleForm';
import { Card, IconBadge, Screen, Small } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { createMotorcycle } from '@/lib/data';
import { useGarage } from '@/lib/garage';
import { colors } from '@/theme/theme';
import { Alert } from '@/lib/alert';

export default function NewMotorcycle() {
  const router = useRouter();
  const { userId } = useAuth();
  const { motorcycles, refresh, select } = useGarage();
  const [saving, setSaving] = useState(false);

  async function save({ input }: MotorcycleFormResult) {
    if (!userId) return;
    setSaving(true);
    try {
      const created = await createMotorcycle(userId, { ...input, is_primary: motorcycles.length === 0 });
      await refresh();
      select(created.id);
      router.back();
      Alert.alert(
        'Motorrad gespeichert',
        'Tipp: Trag unter «Wartung eintragen» ein, wann Öl, Kette und Service zuletzt gemacht wurden. Dann stimmen die Erinnerungen.',
      );
    } catch {
      Alert.alert('Speichern hat nicht geklappt', 'Bitte prüfe deine Internetverbindung und versuche es nochmals.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Motorrad hinzufügen" onBack={() => router.back()}>
      <Pressable onPress={() => router.push('/occasion-kauf')} accessibilityRole="button">
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
          <IconBadge name="mfk" />
          <View style={{ flexShrink: 1, gap: 2 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>Gerade gekauft?</Text>
            <Small>So meldest du es richtig an</Small>
          </View>
          <View style={{ marginLeft: 'auto' }}>
            <Icon name="weiter" size={20} color={colors.muted} />
          </View>
        </Card>
      </Pressable>
      <MotorcycleForm saving={saving} submitLabel="Speichern" onSubmit={save} />
    </Screen>
  );
}
