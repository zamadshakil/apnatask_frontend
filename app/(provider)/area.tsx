import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { LocateFixed, MapPin } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Button from '../../src/components/Button';
import Card from '../../src/components/Card';
import DynamicMap from '../../src/components/maps/DynamicMap';
import { FadeIn } from '../../src/components/Motion';
import { Screen, StateView } from '../../src/components/Screen';
import TactilePressable from '../../src/components/TactilePressable';
import { Text } from '../../src/components/Typography';
import { typedApi } from '../../src/services/api';
import type { Coordinates } from '../../src/services/maps';
import { Theme } from '../../src/styles/theme';
import { problemDetail } from '../../src/utils/marketplace';
import i18n from '../../src/i18n';

const PAKISTAN_CENTER = { latitude: 30.3753, longitude: 69.3451 };
const RADIUS_OPTIONS = [5, 12, 25, 50] as const;

// Workers choose their work area on the map. GPS is optional, so a refused
// permission or a desktop browser can never leave them stuck.
export default function WorkAreaScreen() {
  const cache = useQueryClient();
  const presence = useQuery({ queryKey: ['provider-presence'], queryFn: async () => {
    const { data, error } = await typedApi.GET('/api/v2/provider/presence');
    if (error || !data) throw error;
    return data;
  } });
  const [center, setCenter] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState(12);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  useEffect(() => {
    if (!presence.data || center) return;
    const { latitude, longitude, service_radius_km: savedRadius } = presence.data;
    setCenter(latitude != null && longitude != null ? { latitude, longitude } : PAKISTAN_CENTER);
    setRadius(savedRadius);
  }, [presence.data, center]);

  const useMyLocation = async () => {
    setStatus(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('permission');
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCenter({ latitude: position.coords.latitude, longitude: position.coords.longitude });
    } catch {
      setStatus({ tone: 'error', text: i18n.t('experience.post.locationPermission') });
    }
  };

  const save = async () => {
    if (!center || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      const { error } = await typedApi.PUT('/api/v2/provider/location', { body: {
        latitude: center.latitude,
        longitude: center.longitude,
        is_available: presence.data?.is_available ?? false,
        service_radius_km: radius,
      } });
      if (error) throw error;
      await Promise.all([['provider-presence'], ['provider-jobs']].map((queryKey) => cache.invalidateQueries({ queryKey })));
      setStatus({ tone: 'success', text: i18n.t('everyday.areaSaved') });
      if (router.canGoBack()) router.back();
    } catch (error) {
      setStatus({ tone: 'error', text: problemDetail(error, i18n.t('everyday.areaFailed')) });
    } finally {
      setSaving(false);
    }
  };

  if (presence.isLoading) return <StateView title={i18n.t('flow.checkingPresence')} loading />;
  if (presence.isError || !center) return <StateView title={i18n.t('everyday.areaFailed')} onRetry={() => void presence.refetch()} />;
  const zoomedIn = presence.data?.latitude != null || center.latitude !== PAKISTAN_CENTER.latitude;

  return (
    <Screen topInset={false}>
      <FadeIn>
        <Text accessibilityRole="header" style={styles.title}>{i18n.t('everyday.areaTitle')}</Text>
        <Text style={styles.copy}>{i18n.t('everyday.areaHint')}</Text>
      </FadeIn>
      <DynamicMap center={center} mode="picker" height={360} zoom={zoomedIn ? 13 : 5} onCenterChange={setCenter} />
      <Button title={i18n.t('everyday.useMyLocation')} type="outline" icon={<LocateFixed color={Theme.colors.primary} size={18} />} onPress={() => void useMyLocation()} style={styles.locate} />
      <Card style={styles.card}>
        <Text style={styles.label}>{i18n.t('everyday.distance')}</Text>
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
      </Card>
      {!!status && <Text accessibilityRole="alert" style={[styles.status, status.tone === 'error' && styles.statusError]}>{status.text}</Text>}
      <Button title={i18n.t('everyday.saveArea')} size="lg" icon={<MapPin color={Theme.colors.white} size={18} />} loading={saving} onPress={() => void save()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...Theme.typography.h1, color: Theme.colors.textPrimary },
  copy: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginTop: Theme.spacing.sm, marginBottom: Theme.spacing.lg },
  locate: { marginTop: Theme.spacing.md },
  card: { marginTop: Theme.spacing.lg },
  label: { ...Theme.typography.bodySmall, fontWeight: '600', color: Theme.colors.textPrimary, marginBottom: Theme.spacing.sm },
  radiusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm },
  radius: { minWidth: 68, paddingHorizontal: Theme.spacing.md, minHeight: 44, borderRadius: Theme.radius.full, borderWidth: 1, borderColor: Theme.colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Theme.colors.surface },
  radiusSelected: { backgroundColor: Theme.colors.primary, borderColor: Theme.colors.primary },
  radiusText: { ...Theme.typography.bodySmall, fontWeight: '600', color: Theme.colors.textPrimary },
  radiusTextSelected: { color: Theme.colors.white },
  status: { ...Theme.typography.bodySmall, color: Theme.colors.primary, marginVertical: Theme.spacing.md },
  statusError: { color: Theme.colors.error },
});
