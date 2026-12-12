import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { ChevronRight, MapPin } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import Button from '../../src/components/Button';
import Card from '../../src/components/Card';
import { FadeIn } from '../../src/components/Motion';
import { Screen, StateView } from '../../src/components/Screen';
import TactilePressable from '../../src/components/TactilePressable';
import { Text } from '../../src/components/Typography';
import { createIdempotencyKey, typedApi } from '../../src/services/api';
import { Theme } from '../../src/styles/theme';
import { problemDetail } from '../../src/utils/marketplace';
import i18n from '../../src/i18n';

const RADIUS_OPTIONS = [5, 12, 25, 50] as const;

export default function ProviderServicesScreen() {
  const cache = useQueryClient();
  const services = useQuery({ queryKey: ['provider-services'], queryFn: async () => {
    const { data, error } = await typedApi.GET('/api/v2/provider/services');
    if (error || !data) throw error;
    return data;
  } });
  const presence = useQuery({ queryKey: ['provider-presence'], queryFn: async () => {
    const { data, error } = await typedApi.GET('/api/v2/provider/presence');
    if (error || !data) throw error;
    return data;
  } });
  const [enabled, setEnabled] = useState<Set<string> | null>(null);
  const [available, setAvailable] = useState(false);
  const [radius, setRadius] = useState(12);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (services.data && !enabled) setEnabled(new Set(services.data.filter((item) => item.enabled).map((item) => item.category_id)));
  }, [services.data, enabled]);
  useEffect(() => {
    if (presence.data) { setAvailable(presence.data.is_available); setRadius(presence.data.service_radius_km); }
  }, [presence.data]);

  const toggle = (categoryId: string, on: boolean) => setEnabled((current) => {
    const next = new Set(current);
    if (on) next.add(categoryId); else next.delete(categoryId);
    return next;
  });

  const save = async () => {
    if (!enabled || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      const servicesResult = await typedApi.PUT('/api/v2/provider/services', {
        headers: { 'Idempotency-Key': createIdempotencyKey() }, body: { category_ids: [...enabled] },
      });
      if (servicesResult.error) throw servicesResult.error;
      const presenceResult = await typedApi.PUT('/api/v2/provider/availability', {
        headers: { 'Idempotency-Key': createIdempotencyKey() }, body: { is_available: available, service_radius_km: radius },
      });
      if (presenceResult.error) throw presenceResult.error;
      await Promise.all([['provider-services'], ['provider-presence'], ['provider-jobs']].map((queryKey) => cache.invalidateQueries({ queryKey })));
      setStatus({ tone: 'success', text: i18n.t('everyday.servicesSaved') });
    } catch (error) {
      setStatus({ tone: 'error', text: problemDetail(error, i18n.t('everyday.servicesFailed')) });
    } finally {
      setSaving(false);
    }
  };

  if (services.isLoading || presence.isLoading || !enabled) {
    return <StateView title={i18n.t('everyday.servicesTitle')} loading={services.isLoading || presence.isLoading}
      onRetry={() => { void services.refetch(); void presence.refetch(); }} />;
  }

  return (
    <Screen topInset={false}>
      <FadeIn>
        <Text accessibilityRole="header" style={styles.title}>{i18n.t('everyday.servicesTitle')}</Text>
        <Text style={styles.copy}>{i18n.t('everyday.servicesHint')}</Text>
      </FadeIn>
      <Card style={styles.group}>
        {services.data?.map((item, index) => {
          const label = i18n.t(`categories.${item.slug}`, { defaultValue: item.name_en });
          return (
            <View key={item.category_id} style={[styles.row, index > 0 && styles.divided]}>
              <Text style={styles.rowTitle}>{label}</Text>
              <Switch accessibilityLabel={label} value={enabled.has(item.category_id)} onValueChange={(on) => toggle(item.category_id, on)}
                trackColor={{ true: Theme.colors.primary, false: Theme.colors.border }} thumbColor={Theme.colors.white} />
            </View>
          );
        })}
      </Card>
      <Card style={styles.group}>
        <View style={styles.row}>
          <Text style={styles.rowTitle}>{i18n.t('everyday.availableNow')}</Text>
          <Switch accessibilityLabel={i18n.t('everyday.availableNow')} value={available} onValueChange={setAvailable}
            trackColor={{ true: Theme.colors.primary, false: Theme.colors.border }} thumbColor={Theme.colors.white} />
        </View>
        <Text style={[styles.label, styles.divided]}>{i18n.t('everyday.distance')}</Text>
        <View style={styles.radiusRow}>
          {RADIUS_OPTIONS.map((value) => {
            const selected = radius === value;
            return (
              <TactilePressable key={value} accessibilityRole="button" accessibilityState={{ selected }}
                accessibilityLabel={i18n.t('experience.provider.radiusA11y', { count: value })}
                onPress={() => setRadius(value)} style={[styles.radius, selected && styles.radiusSelected]}>
                <Text style={[styles.radiusText, selected && styles.radiusTextSelected]}>{value} km</Text>
              </TactilePressable>
            );
          })}
        </View>
        <TactilePressable accessibilityRole="button" onPress={() => router.push('/(provider)/area' as Href)} style={[styles.row, styles.divided]}>
          <MapPin color={Theme.colors.primary} size={20} />
          <Text style={[styles.rowTitle, styles.linkText]}>{i18n.t('everyday.workArea')}</Text>
          <ChevronRight color={Theme.colors.textTertiary} size={18} />
        </TactilePressable>
      </Card>
      {!!status && <Text accessibilityRole="alert" style={[styles.status, status.tone === 'error' && styles.statusError]}>{status.text}</Text>}
      <Button title={i18n.t('everyday.saveServices')} size="lg" loading={saving} onPress={() => void save()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...Theme.typography.h1, color: Theme.colors.textPrimary },
  copy: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginTop: Theme.spacing.sm, marginBottom: Theme.spacing.lg },
  group: { marginBottom: Theme.spacing.lg },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md },
  divided: { borderTopWidth: 1, borderTopColor: Theme.colors.divider, paddingTop: Theme.spacing.md, marginTop: Theme.spacing.md },
  rowTitle: { ...Theme.typography.body, fontWeight: '600', color: Theme.colors.textPrimary, flex: 1 },
  linkText: { color: Theme.colors.primary },
  label: { ...Theme.typography.bodySmall, fontWeight: '600', color: Theme.colors.textPrimary, marginBottom: Theme.spacing.sm },
  radiusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm },
  radius: { minWidth: 68, paddingHorizontal: Theme.spacing.md, minHeight: 44, borderRadius: Theme.radius.full, borderWidth: 1, borderColor: Theme.colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Theme.colors.surface },
  radiusSelected: { backgroundColor: Theme.colors.primary, borderColor: Theme.colors.primary },
  radiusText: { ...Theme.typography.bodySmall, fontWeight: '600', color: Theme.colors.textPrimary },
  radiusTextSelected: { color: Theme.colors.white },
  status: { ...Theme.typography.bodySmall, color: Theme.colors.primary, marginVertical: Theme.spacing.md },
  statusError: { color: Theme.colors.error },
});
