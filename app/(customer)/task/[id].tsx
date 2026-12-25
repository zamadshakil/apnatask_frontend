import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronDown, ChevronUp, Clock3, MapPin, MessageCircleMore, ShieldCheck, Star, WalletCards } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/Typography';
import Badge from '../../../src/components/Badge';
import Button from '../../../src/components/Button';
import Card from '../../../src/components/Card';
import EmptyState from '../../../src/components/EmptyState';
import Input from '../../../src/components/Input';
import { FadeIn } from '../../../src/components/Motion';
import { Screen, StateView } from '../../../src/components/Screen';
import { QuoteDeskOffers, QuoteDeskReview, type Offer } from '../../../src/components/QuoteDeskOffers';
import TactilePressable from '../../../src/components/TactilePressable';
import { createIdempotencyKey, typedApi } from '../../../src/services/api';
import { Theme } from '../../../src/styles/theme';
import { formatPkr } from '../../../src/utils/format';
import i18n from '../../../src/i18n';

import { useSession } from '../../../src/providers/AuthProvider';
import TaskPhotos from '../../../src/components/TaskPhotos';
import { liveQueryOptions, problemDetail } from '../../../src/utils/marketplace';
import { savedPinLabel } from '../../../src/utils/taskLocation';

const statusVariant = (status: string): 'success' | 'warning' | 'info' | 'neutral' => status === 'open' || status === 'completed' ? 'success' : status === 'in_progress' || status === 'en_route' ? 'info' : status === 'completion_requested' ? 'warning' : 'neutral';

function InfoRow({ icon: Icon, label, value, emphasized }: { icon: React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>; label: string; value: string; emphasized?: boolean }) {
  return <View style={styles.infoRow}><View style={styles.infoIcon}><Icon color={Theme.colors.primary} size={20} strokeWidth={1.9} /></View><View style={styles.infoText}><Text style={styles.infoLabel}>{label}</Text><Text style={[styles.infoValue, emphasized && styles.emphasized]}>{value}</Text></View></View>;
}

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cache = useQueryClient();
  const { user } = useSession();
  const [completionCode, setCompletionCode] = useState<string>();
  const [feedback, setFeedback] = useState<string>();
  const [busy, setBusy] = useState(false);
  const pendingAction = useRef(false);
  const [reviewOffer, setReviewOffer] = useState<Offer>();
  const [reviewError, setReviewError] = useState<string>();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const actionKeys = useRef<Record<string, string>>({});
  const keyFor = (action: string) => actionKeys.current[action] ??= createIdempotencyKey();
  useEffect(() => { setCompletionCode(undefined); setFeedback(undefined); setReviewed(false); setDetailsOpen(false); setReviewOffer(undefined); setReviewError(undefined); actionKeys.current = {}; }, [id, user?.id]);
  const [review, setReview] = useState('');
  const [rating, setRating] = useState(5);
  const [punctuality, setPunctuality] = useState(5);
  const [communication, setCommunication] = useState(5);
  const [workmanship, setWorkmanship] = useState(5);
  const task = useQuery({ ...liveQueryOptions, queryKey: ['booking', id], queryFn: async () => { const { data, error } = await typedApi.GET('/api/v2/bookings/{booking_id}', { params: { path: { booking_id: id } } }); if (error || !data) throw error; return data; } });
  const bids = useQuery({ ...liveQueryOptions, queryKey: ['booking-bids', id], enabled: task.data?.status === 'open', queryFn: async () => { const { data, error } = await typedApi.GET('/api/v2/bookings/{booking_id}/bids', { params: { path: { booking_id: id } } }); if (error) throw error; return (data ?? []).filter((offer) => offer.status === 'active'); } });
  const refresh = () => Promise.all([['booking', id], ['booking-bids', id], ['provider-assigned'], ['my-bookings'], ['active-task-dock'], ['threads']].map((queryKey) => cache.invalidateQueries({ queryKey })));
  const runAction = async (action: () => Promise<void>, onError = setFeedback) => {
    if (pendingAction.current) return;
    pendingAction.current = true;
    setBusy(true);
    onError(undefined);
    try {
      await action();
    } catch (error) {
      onError(problemDetail(error, i18n.t('flow.retry')));
    } finally {
      pendingAction.current = false;
      setBusy(false);
      void refresh();
    }
  };
  const recoverCode = async () => {
    const { data, error } = await typedApi.POST('/api/v2/bookings/{booking_id}/completion-code', { params: { path: { booking_id: id } }, headers: { 'Idempotency-Key': createIdempotencyKey() } });
    if (error || !data) throw error;
    setCompletionCode(data.completion_code); return data.completion_code;
  };
  const accept = (offer: Offer) => runAction(async () => {
    const { data: latest } = await bids.refetch({ throwOnError: true });
    if (!latest?.some((bid) => bid.id === offer.id && bid.updated_at === offer.updated_at)) {
      setReviewError(i18n.t('quote.changed'));
      return;
    }
    const { data, error } = await typedApi.POST('/api/v2/bookings/{booking_id}/bids/{bid_id}/accept', {
      params: { path: { booking_id: id, bid_id: offer.id }, query: { expected_updated_at: offer.updated_at } },
      headers: { 'Idempotency-Key': keyFor('accept:' + offer.id + ':' + offer.updated_at) },
    });
    if (error || !data) throw error;
    setCompletionCode((data as { completion_code?: string }).completion_code);
    setReviewOffer(undefined);
    setFeedback(i18n.t('experience.task.selected'));
  }, setReviewError);
  const confirmCompletion = () => runAction(async () => {
    const code = await recoverCode();
    const { error } = await typedApi.POST('/api/v2/bookings/{booking_id}/transition', { params: { path: { booking_id: id } }, headers: { 'Idempotency-Key': keyFor('complete:' + code) }, body: { action: 'confirm_completion', completion_code: code } });
    if (error) throw error;
    setCompletionCode(undefined);
  });
  const submitReview = () => runAction(async () => {
    const body = { rating, punctuality_rating: punctuality, communication_rating: communication, workmanship_rating: workmanship, comment: review.trim() || null };
    const { error } = await typedApi.POST('/api/v2/bookings/{booking_id}/reviews', { params: { path: { booking_id: id } }, headers: { 'Idempotency-Key': keyFor('review:' + JSON.stringify(body)) }, body });
    if (error) throw error;
    setReviewed(true); setFeedback(i18n.t('flow.reviewThanks'));
  });
  if (task.isLoading) return <StateView title={i18n.t('experience.task.loading')} loading />;
  if (task.isError || !task.data) return <StateView title={i18n.t('experience.task.unavailable')} onRetry={() => task.refetch()} />;
  const value = task.data;
  const isOpen = value.status === 'open';
  const timeline = value.timeline ?? [];
  const address = value.exact_address ? savedPinLabel(value.exact_address, i18n.t('everyday.pinnedLocation')) : i18n.t('experience.task.privateAddress');

  return <Screen topInset={false}>
    {!!feedback && <Text accessibilityRole="alert" style={styles.actionCopy}>{feedback}</Text>}
    {value.customer_id === user?.id && ['accepted', 'en_route', 'in_progress', 'completion_requested'].includes(value.status) && <Card variant="tinted"><Text style={styles.actionTitle}>{i18n.t('flow.code')}</Text><Text style={styles.actionCopy}>{i18n.t('flow.codeHint')}</Text>{completionCode ? <Text selectable style={styles.bidAmount}>{completionCode}</Text> : <Button title={i18n.t('flow.showCode')} loading={busy} onPress={() => void runAction(async () => { await recoverCode(); })} />}</Card>}
    <FadeIn>
      <View style={styles.titleRow}>
        <View style={styles.locality}>
          <MapPin size={16} color={Theme.colors.primary} strokeWidth={1.8} accessible={false} />
          <Text style={styles.localityText}>{value.approximate_area}</Text>
        </View>
        <Badge label={i18n.t(`experience.task.status.${value.status}`, { defaultValue: value.status.replaceAll('_', ' ') })} variant={statusVariant(value.status)} size="md" />
      </View>
      <Text style={styles.title}>{value.title}</Text>
      {isOpen && !detailsOpen && <TaskPhotos images={value.images} compact />}
      {isOpen && <Button title={i18n.t(detailsOpen ? 'quote.hideDetails' : 'quote.taskDetails')} expanded={detailsOpen} type="outline" size="sm" style={styles.detailsButton}
        icon={detailsOpen
          ? <ChevronUp size={16} color={Theme.colors.primary} strokeWidth={1.8} accessible={false} />
          : <ChevronDown size={16} color={Theme.colors.primary} strokeWidth={1.8} accessible={false} />}
        onPress={() => setDetailsOpen((open) => !open)}
      />}
      {(!isOpen || detailsOpen) && <>
        <Text style={styles.description}>{value.description}</Text>
        <TaskPhotos images={value.images} />
      </>}
    </FadeIn>

    {(!isOpen || detailsOpen) && <>
    <FadeIn delay={40}>
      <Card variant="glass" style={styles.timelineCard}>
        <Text style={styles.timelineTitle}>{i18n.t('experience.task.progress')}</Text>
        {timeline.map((event, index) => <View key={String(event.key)} style={styles.timelineRow}><View style={styles.timelineRail}><View style={[styles.timelineDot, event.complete && styles.timelineDotComplete, event.current && styles.timelineDotCurrent]} />{index < timeline.length - 1 && <View style={[styles.timelineLine, event.complete && styles.timelineLineComplete]} />}</View><View style={styles.timelineCopy}><Text style={[styles.timelineLabel, (event.current || event.complete) && styles.timelineLabelActive]}>{i18n.t(`experience.task.timeline.${String(event.key)}`, { defaultValue: String(event.label) })}</Text>{event.current && <Text style={styles.timelineCurrent}>{i18n.t('experience.task.current')}</Text>}</View></View>)}
      </Card>
    </FadeIn>

    <FadeIn delay={70}>
      <Card elevation="md" style={styles.infoCard}>
        <InfoRow icon={MapPin} label={i18n.t('experience.task.locality')} value={value.approximate_area} />
        <View style={styles.divider} />
        <InfoRow icon={WalletCards} label={i18n.t('experience.task.budget')} value={formatPkr(value.budget_paisa)} emphasized />
        <View style={styles.divider} />
        <InfoRow icon={ShieldCheck} label={i18n.t('experience.task.exactAddress')} value={address} />
        {value.selected_thread_id && <Button title={i18n.t('flow.messageProvider')} type="outline" icon={<MessageCircleMore size={17} color={Theme.colors.primary} />} onPress={() => {
          const thread = value.selected_thread_id;
          if (thread) router.push({ pathname: '/(customer)/thread/[id]', params: { id: thread } });
        }} />}
      </Card>
    </FadeIn>

    </>}

    {isOpen && value.customer_id === user?.id && (
      bids.isError ? <StateView title={i18n.t('taskStart.offerError')} onRetry={() => void bids.refetch()} />
      : bids.isLoading ? <StateView title={i18n.t('experience.task.checkingOffers')} loading />
      : bids.data?.length ? <QuoteDeskOffers key={id} offers={bids.data} busy={busy} onReview={(offer) => { setReviewError(undefined); setReviewOffer(offer); }} />
      : <Card variant="glass" style={styles.emptyCard}>
        <EmptyState icon={MessageCircleMore} title={i18n.t('experience.task.noOffers')} detail={i18n.t('taskStart.waitingCopy')}
          actionLabel={i18n.t('taskStart.refreshOffers')} actionDisabled={bids.isFetching} onAction={() => void bids.refetch()} />
      </Card>
    )}

    {isOpen && reviewOffer && <QuoteDeskReview
      offer={reviewOffer}
      changed={!bids.data?.some((offer) => offer.id === reviewOffer.id && offer.updated_at === reviewOffer.updated_at)}
      busy={busy}
      error={reviewError}
      onClose={() => setReviewOffer(undefined)}
      onConfirm={() => void accept(reviewOffer)}
      onMessage={() => {
        setReviewOffer(undefined);
        router.push({ pathname: '/(customer)/thread/[id]', params: { id: reviewOffer.thread_id } });
      }}
    />}

    {value.status === 'completion_requested' && <Card variant="tinted" elevation="md"><View style={styles.actionIcon}><Clock3 color={Theme.colors.primary} /></View><Text style={styles.actionTitle}>{i18n.t('experience.task.workFinished')}</Text><Text style={styles.actionCopy}>{i18n.t('experience.task.confirmCopy')}</Text><Button loading={busy} title={i18n.t('experience.task.confirm')} onPress={() => void confirmCompletion()} /></Card>}
    {value.status === 'completed' && value.customer_id === user?.id && (reviewed || value.has_reviewed
      ? <Card variant="tinted"><Text style={styles.actionTitle}>{i18n.t('experience.task.reviewPublished')}</Text></Card>
      : <Card elevation="md"><Text style={styles.actionTitle}>{i18n.t('experience.task.reviewWork')}</Text><Text style={styles.actionCopy}>{i18n.t('experience.task.reviewCopy')}</Text><RatingRow label={i18n.t('experience.task.overall')} value={rating} onChange={setRating} /><RatingRow label={i18n.t('experience.task.punctuality')} value={punctuality} onChange={setPunctuality} /><RatingRow label={i18n.t('experience.task.communication')} value={communication} onChange={setCommunication} /><RatingRow label={i18n.t('experience.task.workmanship')} value={workmanship} onChange={setWorkmanship} /><Input label={i18n.t('experience.task.comment')} value={review} onChangeText={setReview} multiline /><Button loading={busy} title={i18n.t('experience.task.publishReview')} onPress={() => void submitReview()} /></Card>)}
  </Screen>;
}

function RatingRow({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <View style={styles.ratingRow}><Text style={styles.ratingLabel}>{label}</Text><View accessibilityRole="radiogroup" style={styles.rating}>{[1, 2, 3, 4, 5].map((option) => <TactilePressable key={option} onPress={() => onChange(option)} accessibilityRole="radio" accessibilityLabel={i18n.t('experience.task.stars', { label, count: option })} accessibilityState={{ checked: value === option }}><Star color={Theme.colors.warning} fill={option <= value ? Theme.colors.warning : 'transparent'} size={27} /></TactilePressable>)}</View></View>;
}

const styles = StyleSheet.create({
  detailsButton: { alignSelf: 'flex-start', marginTop: Theme.spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Theme.spacing.md, marginBottom: Theme.spacing.md },
  locality: { flexDirection: 'row', flex: 1, alignItems: 'center', gap: 6, marginRight: 10 },
  localityText: { ...Theme.typography.bodySmall, color: Theme.colors.primary, flexShrink: 1 },
  title: { ...Theme.typography.display, color: Theme.colors.textPrimary, maxWidth: 620 },
  description: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginTop: Theme.spacing.md, maxWidth: 620 },
  timelineCard: { marginTop: Theme.spacing.xl },
  timelineTitle: { ...Theme.typography.h3, color: Theme.colors.textPrimary, marginBottom: Theme.spacing.md },
  timelineRow: { minHeight: 47, flexDirection: 'row' },
  timelineRail: { width: 26, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 5, backgroundColor: Theme.colors.border },
  timelineDotComplete: { backgroundColor: Theme.colors.primaryLight },
  timelineDotCurrent: { width: 16, height: 16, borderRadius: 8, marginTop: 3, backgroundColor: Theme.colors.primary, borderWidth: 3, borderColor: Theme.colors.primaryMist },
  timelineLine: { width: 2, flex: 1, backgroundColor: Theme.colors.divider },
  timelineLineComplete: { backgroundColor: Theme.colors.primaryLight },
  timelineCopy: { flex: 1, paddingLeft: Theme.spacing.sm },
  timelineLabel: { ...Theme.typography.bodySmall, color: Theme.colors.textTertiary },
  timelineLabelActive: { color: Theme.colors.textPrimary, fontWeight: '700' },
  timelineCurrent: { ...Theme.typography.caption, color: Theme.colors.primary, marginTop: 1 },
  infoCard: { marginTop: Theme.spacing.xxl, paddingVertical: Theme.spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Theme.spacing.md },
  infoIcon: { width: 43, height: 43, borderRadius: 15, backgroundColor: Theme.colors.primaryMist, alignItems: 'center', justifyContent: 'center', marginRight: Theme.spacing.md },
  infoText: { flex: 1 },
  infoLabel: { ...Theme.typography.caption, color: Theme.colors.textTertiary },
  infoValue: { ...Theme.typography.body, color: Theme.colors.textPrimary, marginTop: 2 },
  emphasized: { color: Theme.colors.moneyGreen, fontSize: 21, lineHeight: 27, fontWeight: '700' },
  divider: { height: 1, backgroundColor: Theme.colors.divider, marginLeft: 56 },
  bidAmount: { fontSize: 27, lineHeight: 33, fontWeight: '700', letterSpacing: -0.6, color: Theme.colors.moneyGreen, marginTop: 4 },
  rating: { flexDirection: 'row', gap: Theme.spacing.sm, marginBottom: Theme.spacing.lg },
  ratingRow: { marginBottom: Theme.spacing.sm },
  ratingLabel: { ...Theme.typography.caption, color: Theme.colors.textSecondary, marginBottom: Theme.spacing.xs },
  emptyCard: { padding: 0, marginTop: Theme.spacing.lg },
  actionIcon: { width: 48, height: 48, borderRadius: 17, backgroundColor: Theme.colors.surfaceGlass, alignItems: 'center', justifyContent: 'center', marginBottom: Theme.spacing.lg },
  actionTitle: { ...Theme.typography.h2, color: Theme.colors.textPrimary },
  actionCopy: { ...Theme.typography.body, color: Theme.colors.textSecondary, marginTop: 7, marginBottom: Theme.spacing.lg },
});
