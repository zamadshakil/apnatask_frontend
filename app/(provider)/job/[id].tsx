import { useQuery } from '@tanstack/react-query';
import { router, type Href, useLocalSearchParams } from 'expo-router';
import { Flag, LockKeyhole, MapPin, MessageCircleMore } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/Typography';
import Badge from '../../../src/components/Badge';
import Button from '../../../src/components/Button';
import Card from '../../../src/components/Card';
import Input from '../../../src/components/Input';
import { FadeIn } from '../../../src/components/Motion';
import { Screen, StateView } from '../../../src/components/Screen';
import TactilePressable from '../../../src/components/TactilePressable';
import { createIdempotencyKey, typedApi } from '../../../src/services/api';
import { trackEvent } from '../../../src/services/analytics';
import { Theme } from '../../../src/styles/theme';
import { useSession } from '../../../src/providers/AuthProvider';
import { formatPkr } from '../../../src/utils/format';
import i18n from '../../../src/i18n';

import TaskPhotos from '../../../src/components/TaskPhotos';
import { liveQueryOptions, problemDetail } from '../../../src/utils/marketplace';

export default function ProviderJob() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSession();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [arrivalMinutes, setArrivalMinutes] = useState(60);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [matchFeedbackOpen, setMatchFeedbackOpen] = useState(false);
  const [matchFeedbackReason, setMatchFeedbackReason] = useState('');
  const [reportingMatch, setReportingMatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const offerRequest = useRef<{ fingerprint: string; key: string } | null>(null);
  const initializedOffer = useRef<string | undefined>(undefined);
  const sending = useRef(false);
  const query = useQuery({ ...liveQueryOptions, queryKey: ['booking', id], queryFn: async () => { const { data, error } = await typedApi.GET('/api/v2/bookings/{booking_id}', { params: { path: { booking_id: id } } }); if (error || !data) throw error; return data; } });
  const credits = useQuery({ queryKey: ['credit-balance'], queryFn: async () => { const { data, error } = await typedApi.GET('/api/v2/credits'); if (error || !data) throw error; return data; } });
  const ownOfferQuery = useQuery({
    ...liveQueryOptions,
    queryKey: ['provider-booking-offer', id, user?.provider_id],
    enabled: !!user?.provider_id && query.data?.status === 'open',
    queryFn: async () => {
      const { data, error } = await typedApi.GET('/api/v2/bookings/{booking_id}/bids', { params: { path: { booking_id: id } } });
      if (error) throw error;
      return data?.find((offer) => offer.provider_id === user?.provider_id && offer.status === 'active') ?? null;
    },
  });
  const ownOffer = ownOfferQuery.data;
  useEffect(() => {
    initializedOffer.current = undefined;
    offerRequest.current = null;
    setAmount('');
    setNote('');
    setArrivalMinutes(60);
    setFeedback(null);
  }, [id, user?.provider_id]);
  useEffect(() => {
    if (!ownOfferQuery.isSuccess || initializedOffer.current === id) return;
    initializedOffer.current = id;
    if (ownOffer) {
      setAmount(String(ownOffer.amount_paisa / 100));
      setNote(ownOffer.note ?? '');
      setArrivalMinutes(ownOffer.arrival_minutes ?? 60);
    }
  }, [id, ownOffer, ownOfferQuery.isSuccess]);
  const feeVerified = ownOfferQuery.isSuccess && (Boolean(ownOffer) || credits.isSuccess);
  const quoteFee = ownOffer || !credits.data?.paid_bids_enabled ? 0 : credits.data.bid_fee_paisa;
  const quoteAmount = amount.trim() ? Number(amount) : NaN;
  const arrivalChoices = [...new Set([30, 60, 120, 240, arrivalMinutes])].sort((a, b) => a - b);
  const submit = async () => {
    if (sending.current || !feeVerified || query.data?.status !== 'open' || query.data.verification_status !== 'verified') return;
    const paisa = Math.round(quoteAmount * 100);
    if (!Number.isFinite(quoteAmount) || paisa < 1 || paisa > 100_000_000) {
      setFeedback(i18n.t('experience.job.invalidOffer'));
      return;
    }
    sending.current = true;
    setFeedback(null);
    setBusy(true);
    const body = { amount_paisa: paisa, note: note.trim() || null, arrival_minutes: arrivalMinutes };
    const fingerprint = JSON.stringify([id, body]);
    if (offerRequest.current?.fingerprint !== fingerprint) offerRequest.current = { fingerprint, key: createIdempotencyKey() };
    try {
      const { data, error } = await typedApi.POST('/api/v2/bookings/{booking_id}/bids', { params: { path: { booking_id: id } }, headers: { 'Idempotency-Key': offerRequest.current.key }, body });
      if (error || !data) throw error;
      offerRequest.current = null;
      void trackEvent('bid_sheet', { outcome: 'submitted', arrival_minutes: arrivalMinutes, has_note: Boolean(note.trim()) });
      router.replace(('/provider/thread/' + data.thread_id) as Href);
    } catch (error) { setFeedback(problemDetail(error, i18n.t('experience.job.offerFailed'))); }
    finally { sending.current = false; setBusy(false); }
  };
  const reportMatch = async () => {
    if (!matchFeedbackReason) return;
    setReportingMatch(true);
    const { error } = await typedApi.POST('/api/v2/reports', {
      headers: { 'Idempotency-Key': createIdempotencyKey() },
      body: {
        booking_id: id,
        reason: `irrelevant_match:${matchFeedbackReason}`,
        details: 'Provider-submitted relevance feedback from the opportunity screen.',
      },
    });
    setReportingMatch(false);
    if (error) {
      setFeedback(i18n.t('experience.job.feedbackFailed'));
      return;
    }
    setFeedback(i18n.t('experience.job.feedbackThanks'));
    setMatchFeedbackOpen(false);
    void trackEvent('provider_feed', { outcome: 'irrelevant_match_reported', feedback_reason: matchFeedbackReason });
  };
  if (query.isLoading) return <StateView title={i18n.t('experience.job.loading')} loading />;
  if (query.isError || !query.data) return <StateView title={i18n.t('experience.job.unavailable')} />;
  return (
    <Screen topInset={false}>
      <FadeIn>
        <Badge label={i18n.t('experience.task.status.' + query.data.status, { defaultValue: query.data.status })} variant="success" />
        <Text style={styles.title}>{query.data.title}</Text>
        <View style={styles.area}><MapPin color={Theme.colors.primary} size={17} /><Text style={styles.areaText}>{query.data.approximate_area}</Text></View>
        <Text style={styles.description}>{query.data.description}</Text>
        <TaskPhotos images={query.data.images} />
      </FadeIn>
      <View style={styles.budget}>
        <Text style={styles.budgetLabel}>{i18n.t('experience.task.budget')}</Text>
        <Text style={styles.budgetValue}>{formatPkr(query.data.budget_paisa)}</Text>
      </View>
      <FadeIn delay={48}>
        <Card style={styles.quoteCard}>
          <Text accessibilityRole="header" style={styles.offerTitle}>{i18n.t('quote.offerTitle')}</Text>
          <Input label={i18n.t('experience.job.yourOffer')} keyboardType="decimal-pad" value={amount}
            onChangeText={(value) => { if (/^\d*(?:\.\d{0,2})?$/.test(value)) setAmount(value); }}
            placeholder={i18n.t('experience.job.offerPlaceholder')} />
          <Text style={styles.fieldLabel}>{i18n.t('quote.arrival')}</Text>
          <View style={styles.arrivalOptions}>
            {arrivalChoices.map((value) => {
              const label = value % 60 === 0
                ? i18n.t('experience.task.arrivesHours', { count: value / 60 })
                : i18n.t('experience.task.arrivesMinutes', { count: value });
              return <TactilePressable accessibilityRole="button" accessibilityState={{ selected: arrivalMinutes === value }} key={value}
                onPress={() => setArrivalMinutes(value)} style={[styles.arrivalChip, arrivalMinutes === value && styles.selected]}>
                <Text style={[styles.arrivalText, arrivalMinutes === value && styles.selectedText]}>{label}</Text>
              </TactilePressable>;
            })}
          </View>
          <Input label={i18n.t('quote.workNote')} value={note} onChangeText={setNote} multiline maxLength={1000} placeholder={i18n.t('quote.workHint')} />
          <View style={styles.chargePanel}>
            <Text style={styles.chargeLabel}>{i18n.t('quote.bidFee')}</Text>
            <Text style={styles.chargeValue}>{feeVerified ? formatPkr(quoteFee) : ownOfferQuery.isLoading || credits.isLoading ? i18n.t('quote.checkingFee') : i18n.t('quote.feeUnavailable')}</Text>
          </View>
          {(!feeVerified && (ownOfferQuery.isError || credits.isError)) &&
            <Button title={i18n.t('common.retry')} type="outline" size="sm" onPress={() => { void ownOfferQuery.refetch(); void credits.refetch(); }} />}
          {!!feedback && <View accessibilityRole="alert" style={styles.feedback}><Text style={styles.feedbackText}>{feedback}</Text></View>}
          <Button
            title={ownOffer ? i18n.t('quote.revise') : i18n.t('experience.job.send', { amount: Number.isFinite(quoteAmount) ? formatPkr(Math.round(quoteAmount * 100)) : i18n.t('experience.job.offerWord') })}
            disabled={!feeVerified || query.data.status !== 'open' || query.data.verification_status !== 'verified'}
            loading={busy}
            onPress={() => void submit()}
            icon={<MessageCircleMore color={Theme.colors.white} size={18} />}
          />
          <Text style={styles.chargeCopy}>{i18n.t('quote.cashProvider')}</Text>
        </Card>
        <View style={styles.privacy}><LockKeyhole color={Theme.colors.textTertiary} size={16} /><Text style={styles.privacyText}>{i18n.t('experience.job.privacy')}</Text></View>
        <Button title={matchFeedbackOpen ? i18n.t('experience.job.closeFeedback') : i18n.t('experience.job.irrelevant')} type="outline" icon={<Flag color={Theme.colors.primary} size={17} />} onPress={() => setMatchFeedbackOpen((value) => !value)} />
        {matchFeedbackOpen && <Card variant="tinted" style={styles.matchFeedback}>
          <Text style={styles.matchFeedbackTitle}>{i18n.t('experience.job.why')}</Text>
          <Text style={styles.matchFeedbackCopy}>{i18n.t('experience.job.improve')}</Text>
          <View style={styles.feedbackReasons}>{[
            ['wrong_service', i18n.t('experience.job.wrongService')],
            ['too_far', i18n.t('experience.job.tooFar')],
            ['timing', i18n.t('experience.job.timing')],
            ['scope_unclear', i18n.t('experience.job.unclear')],
          ].map(([value, label]) => <TactilePressable key={value} accessibilityRole="button" accessibilityState={{ selected: matchFeedbackReason === value }} onPress={() => setMatchFeedbackReason(value)} style={[styles.reasonChip, matchFeedbackReason === value && styles.selected]}><Text style={[styles.arrivalText, matchFeedbackReason === value && styles.selectedText]}>{label}</Text></TactilePressable>)}</View>
          <Button title={i18n.t('experience.job.sendFeedback')} disabled={!matchFeedbackReason} loading={reportingMatch} onPress={() => void reportMatch()} />
        </Card>}
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...Theme.typography.h1, color: Theme.colors.textPrimary, marginTop: Theme.spacing.md },
  area: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs, marginTop: Theme.spacing.sm },
  areaText: { ...Theme.typography.bodySmall, color: Theme.colors.primary, fontWeight: '600' },
  description: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginVertical: Theme.spacing.xl },
  budget: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, paddingVertical: 12, borderTopWidth: 1, borderColor: Theme.colors.border, marginTop: 14 },
  budgetValue: { ...Theme.typography.bodySmall, color: Theme.colors.textPrimary, fontWeight: '600' },
  quoteCard: { marginTop: 8, borderRadius: 16 },
  budgetLabel: { ...Theme.typography.caption, color: Theme.colors.textTertiary },
  offerTitle: { ...Theme.typography.h2, color: Theme.colors.textPrimary, marginBottom: 16 },
  selected: { backgroundColor: Theme.colors.primaryMist, borderColor: Theme.colors.primary },
  selectedText: { color: Theme.colors.primary },
  fieldLabel: { ...Theme.typography.caption, color: Theme.colors.textTertiary, marginBottom: Theme.spacing.sm },
  arrivalOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm, marginBottom: Theme.spacing.lg },
  arrivalChip: { minWidth: 72, minHeight: 44, borderWidth: 1, borderColor: Theme.colors.border, borderRadius: Theme.radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Theme.spacing.md },
  arrivalText: { ...Theme.typography.caption, color: Theme.colors.textSecondary, fontWeight: '700' },
  chargePanel: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, borderTopWidth: 1, borderColor: Theme.colors.border, paddingVertical: 10 },
  chargeLabel: { ...Theme.typography.caption, color: Theme.colors.textTertiary },
  chargeValue: { ...Theme.typography.h3, color: Theme.colors.moneyGreen, marginTop: 3 },
  chargeCopy: { ...Theme.typography.caption, color: Theme.colors.textSecondary, marginTop: 3 },
  feedback: { backgroundColor: Theme.colors.errorLight, borderLeftWidth: 4, borderLeftColor: Theme.colors.error, borderRadius: Theme.radius.sm, padding: Theme.spacing.md, marginBottom: Theme.spacing.md },
  feedbackText: { ...Theme.typography.bodySmall, color: Theme.colors.textPrimary },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: Theme.spacing.sm, padding: Theme.spacing.lg },
  privacyText: { ...Theme.typography.caption, color: Theme.colors.textTertiary, flex: 1 },
  matchFeedback: { marginTop: Theme.spacing.md },
  matchFeedbackTitle: { ...Theme.typography.h3, color: Theme.colors.textPrimary },
  matchFeedbackCopy: { ...Theme.typography.bodySmall, color: Theme.colors.textSecondary, marginTop: Theme.spacing.xs, marginBottom: Theme.spacing.md },
  feedbackReasons: { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm, marginBottom: Theme.spacing.md },
  reasonChip: { minHeight: 44, borderWidth: 1, borderColor: Theme.colors.border, borderRadius: Theme.radius.full, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Theme.spacing.md },
});
