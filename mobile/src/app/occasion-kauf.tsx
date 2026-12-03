import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Body, Card, Chip, Screen, Small } from '@/components/ui';
import { checklist, situations, steps, warnSignals, type Block, type Situation, type Step } from '@/content/occasionKauf';
import { colors, useTheme } from '@/theme/theme';

type Tab = 'kauf' | 'besichtigung';

function isVisible(item: { only?: Situation[] }, situation: Situation) {
  return !item.only || item.only.includes(situation);
}

function BlockView({ block }: { block: Block }) {
  const { accent } = useTheme();
  if (block.kind === 'bullet') {
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>•</Text>
        <Body muted style={{ flexShrink: 1 }}>
          {block.text}
        </Body>
      </View>
    );
  }
  if (block.kind === 'tip') {
    return (
      <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.warningSoft, borderRadius: 10, padding: 10 }}>
        <Icon name="warnung" size={16} color={colors.warning} />
        <Text style={{ flex: 1, fontSize: 13, lineHeight: 18, color: colors.text }}>{block.text}</Text>
      </View>
    );
  }
  if (block.kind === 'info') {
    return (
      <View style={{ gap: 2, backgroundColor: accent.accentSoft, borderRadius: 10, padding: 10 }}>
        {block.title ? <Text style={{ fontSize: 13, fontWeight: '700', color: accent.accentDark }}>{block.title}</Text> : null}
        <Text style={{ fontSize: 13, lineHeight: 18, color: accent.accentDark }}>{block.text}</Text>
      </View>
    );
  }
  return <Body muted>{block.text}</Body>;
}

function StepCard({ step, number, situation }: { step: Step; number?: number; situation: Situation }) {
  const { accent } = useTheme();
  const blocks = step.blocks.filter((b) => isVisible(b, situation));
  return (
    <Card style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: accent.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {number ? (
          <Text style={{ fontSize: 14, fontWeight: '700', color: accent.accentDark }}>{number}</Text>
        ) : (
          <Icon name="motorrad" size={18} color={accent.accentDark} />
        )}
      </View>
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{step.title}</Text>
        {blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
      </View>
    </Card>
  );
}

export default function OccasionKauf() {
  const router = useRouter();
  const { accent } = useTheme();
  const [tab, setTab] = useState<Tab>('kauf');
  const [situation, setSituation] = useState<Situation>('erstes');
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const total = checklist.reduce((sum, g) => sum + g.items.length, 0);
  const visibleSteps = steps.filter((s) => isVisible(s, situation));

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  let counter = 0;

  return (
    <Screen title="Occasion kaufen" kicker="Schritt für Schritt · Schweiz" onBack={() => router.back()}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Kauf und Anmeldung" selected={tab === 'kauf'} onPress={() => setTab('kauf')} />
        <Chip label="Besichtigung" selected={tab === 'besichtigung'} onPress={() => setTab('besichtigung')} />
      </View>

      {tab === 'kauf' ? (
        <>
          <View style={{ gap: 8 }}>
            <Small style={{ fontWeight: '700' }}>Deine Situation</Small>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {situations.map((s) => (
                <Chip key={s.code} label={s.label} selected={situation === s.code} onPress={() => setSituation(s.code)} />
              ))}
            </ScrollView>
          </View>
          {visibleSteps.map((s) => {
            const number = s.numbered === false ? undefined : ++counter;
            return <StepCard key={s.title} step={s} number={number} situation={situation} />;
          })}
          <Small>Einige Regeln sind je nach Kanton anders. Im Zweifel beim Strassenverkehrsamt deines Wohnkantons nachfragen.</Small>
        </>
      ) : (
        <>
          <Body muted>
            {checked.size} von {total} geprüft
          </Body>
          {checklist.map((group) => (
            <View key={group.title} style={{ gap: 8 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>{group.title}</Text>
              <Card style={{ padding: 0, gap: 0 }}>
                {group.items.map((item, i) => {
                  const id = `${group.title}-${i}`;
                  const on = checked.has(id);
                  return (
                    <Pressable
                      key={id}
                      onPress={() => toggle(id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      style={{
                        flexDirection: 'row',
                        gap: 12,
                        padding: 14,
                        borderTopWidth: i === 0 ? 0 : 1,
                        borderTopColor: colors.border,
                      }}
                    >
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 6,
                          borderWidth: 2,
                          borderColor: on ? accent.accent : colors.inputBorder,
                          backgroundColor: on ? accent.accent : colors.white,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {on ? <Icon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Body>{item.text}</Body>
                        {item.hint ? <Small>{item.hint}</Small> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </Card>
            </View>
          ))}
          <Card style={{ backgroundColor: '#FEE4E2', borderColor: '#FEE4E2', gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="warnung" size={18} color={colors.danger} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.danger }}>Warnsignale</Text>
            </View>
            {warnSignals.map((w) => (
              <Body key={w}>• {w}</Body>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
