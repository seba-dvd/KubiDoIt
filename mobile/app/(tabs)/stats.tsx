import {
  formatPeriod,
  formatPeriodTotal,
  getPeriodStats,
  STATS_COMPLETED_LABELS,
  STATS_PERIOD_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_ORDER,
  type StatsPeriod,
} from '@kubidoit/shared';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Icon,
  ProgressBar,
  SegmentedButtons,
  Text,
  useTheme,
} from 'react-native-paper';

import { useNow } from '@/hooks/useNow';
import { useTasks } from '@/state/tasks-context';

const PERIODS: StatsPeriod[] = ['today', 'week'];

/** Statistici (R7): the same numbers as the web page, from getPeriodStats() in @kubidoit/shared. */
export default function StatsScreen() {
  const { tasks, status, refreshing, error, reload, refresh } = useTasks();
  const now = useNow();
  const theme = useTheme();
  const [period, setPeriod] = useState<StatsPeriod>('week');

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.centered}>
        <Icon source="cloud-alert-outline" size={56} color={theme.colors.error} />
        <Text variant="titleMedium" style={styles.centeredText}>
          Eroare la încărcare
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.centeredText, { color: theme.colors.onSurfaceVariant }]}
        >
          {error}
        </Text>
        <Button mode="contained" icon="refresh" onPress={reload}>
          Reîncearcă
        </Button>
      </View>
    );
  }

  const { completed, total, counts, rate } = getPeriodStats(tasks, period, now);
  const percent = rate === null ? null : Math.round(rate * 100);
  const muted = { color: theme.colors.onSurfaceVariant };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            void refresh();
          }}
        />
      }
    >
      <SegmentedButtons
        value={period}
        onValueChange={(value) => setPeriod(value as StatsPeriod)}
        // „Săptămâna aceasta” gets twice the width, as in the wireframe, so the ✓ fits beside it.
        buttons={PERIODS.map((option) => ({
          value: option,
          label: STATS_PERIOD_LABELS[option],
          showSelectedCheck: true,
          style: option === 'week' ? styles.wide : undefined,
        }))}
      />

      <Card mode="contained">
        <Card.Content style={styles.summary}>
          <Text variant="bodyMedium" style={muted}>
            {STATS_COMPLETED_LABELS[period]}
          </Text>
          <Text variant="displayMedium" style={styles.bold}>
            {completed}
          </Text>
          <Text variant="bodySmall" style={muted}>
            {formatPeriod(period, now)}
          </Text>
        </Card.Content>
      </Card>

      <View style={styles.rate}>
        <View style={styles.rateRow}>
          <Text variant="titleMedium">Rata de finalizare</Text>
          {percent !== null && (
            <Text variant="titleMedium" style={styles.bold}>
              {percent}%
            </Text>
          )}
        </View>
        {rate === null ? (
          <Text variant="bodyMedium" style={muted}>
            Nu există activități de finalizat în această perioadă.
          </Text>
        ) : (
          <>
            {/* Fixed height: in the web preview, ProgressBar takes 100% of its parent's height. */}
            <View style={styles.progress}>
              <ProgressBar
                progress={rate}
                color={STATUS_COLORS.completed}
                accessibilityLabel="Rata de finalizare"
              />
            </View>
            <Text variant="bodySmall" style={muted}>
              Activitățile anulate nu se iau în calcul.
            </Text>
          </>
        )}
      </View>

      <View style={styles.grid}>
        {STATUS_ORDER.map((taskStatus) => (
          <Card
            key={taskStatus}
            mode="contained"
            style={[styles.stat, { borderTopColor: STATUS_COLORS[taskStatus] }]}
          >
            <Card.Content>
              <Text variant="displaySmall">{counts[taskStatus]}</Text>
              <Text variant="bodyMedium">{STATUS_LABELS[taskStatus]}</Text>
            </Card.Content>
          </Card>
        ))}
      </View>

      <Text variant="bodyMedium" style={muted}>
        {formatPeriodTotal(total, period)}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 16 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  centeredText: { textAlign: 'center' },
  summary: { gap: 4 },
  bold: { fontWeight: 'bold' },
  rate: { gap: 8 },
  rateRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { height: 4 },
  wide: { flex: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { width: '45%' as const, flexGrow: 1, borderTopWidth: 5 },
});
