// Bausteine nur für das Admin-Dashboard. Farben und Schriften kommen aus dem Theme,
// damit das Designkit später auch hier greift.

import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { formatDate, formatNumber } from '@/lib/format';
import { colors, fonts, useTheme } from '@/theme/theme';

/** Kennzahl-Kachel: grosse Zahl, Beschriftung, optional kleine Zusatzzeile. */
export function StatTile({ label, value, detail }: { label: string; value: number | null; detail?: string }) {
  const shown = value === null ? '–' : formatNumber(value);
  return (
    <Card style={s.tile}>
      <View accessible accessibilityLabel={`${label}: ${shown}${detail ? `, ${detail}` : ''}`}>
        <Text style={s.tileLabel}>{label}</Text>
        <Text style={s.tileValue}>{shown}</Text>
        {detail ? <Text style={s.tileDetail}>{detail}</Text> : null}
      </View>
    </Card>
  );
}

/** Raster für Kacheln: auf breiten Bildschirmen mehrere pro Zeile, auf dem Handy zwei. */
export function TileGrid({ children }: { children: ReactNode }) {
  return <View style={s.grid}>{children}</View>;
}

type Point = { day: string; value: number };

/**
 * Einfaches Säulendiagramm pro Tag (eine Reihe, eine Achse).
 * Antippen oder mit der Maus darüberfahren zeigt Tag und Wert.
 * Für Screenreader steht eine Zusammenfassung im Label.
 */
export function DailyBars({ title, points, height = 120 }: { title: string; points: Point[]; height?: number }) {
  const { accent } = useTheme();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const shown = active !== null ? points[active] : null;
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <View style={{ gap: 8 }}>
      <View style={s.chartHead}>
        <Text style={s.chartTitle}>{title}</Text>
        <Text style={s.chartValue}>
          {shown ? `${formatDate(shown.day)}: ${formatNumber(shown.value)}` : `Total ${formatNumber(total)}`}
        </Text>
      </View>
      <View
        style={[s.plot, { height }]}
        accessible
        accessibilityLabel={`${title}: total ${formatNumber(total)} in ${points.length} Tagen, Höchstwert ${formatNumber(max === 1 && total === 0 ? 0 : max)}`}
      >
        <View style={[s.gridLine, { bottom: height / 2 }]} />
        {points.map((p, i) => {
          const h = p.value === 0 ? 0 : Math.max(3, (p.value / max) * (height - 4));
          return (
            <Pressable
              key={p.day}
              style={s.barSlot}
              onPress={() => setActive(active === i ? null : i)}
              onHoverIn={() => setActive(i)}
              onHoverOut={() => setActive(null)}
              accessibilityElementsHidden
              importantForAccessibility="no"
            >
              <View
                style={[
                  s.bar,
                  { height: h, backgroundColor: accent.accent, opacity: active === null || active === i ? 1 : 0.45 },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
      {first && last ? (
        <View style={s.axis}>
          <Text style={s.axisText}>{formatDate(first.day)}</Text>
          <Text style={s.axisText}>max. {formatNumber(max === 1 && total === 0 ? 0 : max)} pro Tag</Text>
          <Text style={s.axisText}>{formatDate(last.day)}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { flexGrow: 1, flexBasis: 150, padding: 16, gap: 4 },
  tileLabel: { fontSize: 13, fontWeight: '600', color: colors.textSoft, fontFamily: fonts.body },
  tileValue: { fontSize: 30, fontWeight: '700', color: colors.text, fontFamily: fonts.heading },
  tileDetail: { fontSize: 12.5, color: colors.muted, fontFamily: fonts.body },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' },
  chartTitle: { fontSize: 15, fontWeight: '600', color: colors.text, fontFamily: fonts.body },
  chartValue: { fontSize: 14, color: colors.textSoft, fontFamily: fonts.body },
  plot: { flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: colors.border },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.track },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 1 },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisText: { fontSize: 12, color: colors.muted, fontFamily: fonts.body },
});
