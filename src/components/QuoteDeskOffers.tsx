import React, { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Banknote, Check, ChevronLeft, ChevronRight, ClipboardList, Clock3, LockKeyhole, MessageCircleMore, ShieldCheck, Star } from 'lucide-react-native';
import type { components } from '../api/schema';
import i18n from '../i18n';
import { Theme } from '../styles/theme';
import { formatPkr } from '../utils/format';
import Button from './Button';
import OfferReviewSheet from './OfferReviewSheet';
import { Text } from './Typography';
import TactilePressable from './TactilePressable';

export type Offer = components['schemas']['BidResponse'];
const rowIcons = { price: Banknote, cash: Banknote, arrival: Clock3, scope: ClipboardList, reviews: Star } as const;

function OfferLabel({ label }: { label: keyof typeof rowIcons }) {
  const Icon = rowIcons[label];
  return (
    <View style={styles.offerLabel}>
      <Icon size={16} strokeWidth={1.8} color={Theme.colors.primary} accessible={false} />
      <Text style={styles.detail}>{i18n.t('quote.' + label)}</Text>
    </View>
  );
}

function arrival({ arrival_minutes: minutes }: Offer) {
  if (minutes == null) return i18n.t('quote.notProvided');
  return minutes % 60 === 0
    ? i18n.t('quote.estimateHours', { count: minutes / 60 })
    : i18n.t('quote.estimateMinutes', { count: minutes });
}

function reviewHistory(offer: Offer) {
  const reviews = offer.provider_rating_count
    ? [offer.provider_rating_average.toFixed(1), i18n.t('experience.task.verifiedReviews', { count: offer.provider_rating_count })].join(' · ')
    : i18n.t('experience.task.newProvider');
  return reviews + '\n' + i18n.t('experience.task.completedJobs', { count: offer.provider_completed_jobs });
}

function Privacy({ copy }: { copy: string }) {
  return <View style={styles.privacy}><LockKeyhole size={17} color={Theme.colors.primary} /><Text style={styles.privacyCopy}>{copy}</Text></View>;
}

function OfferProvider({ offer }: { offer: Offer }) {
  return (
    <>
      <Text style={styles.provider}>{offer.provider_display_name}</Text>
      <View style={styles.verified}>
        <ShieldCheck size={13} strokeWidth={1.8} color={Theme.colors.primary} accessible={false} />
        <Text style={styles.detail}>{i18n.t('experience.task.kyc')}</Text>
      </View>
    </>
  );
}

export function QuoteDeskOffers({ offers, busy, onReview }: { offers: Offer[]; busy: boolean; onReview: (offer: Offer) => void }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.35;
  const perPage = 2;
  const [start, setStart] = useState(0);
  const first = Math.min(start - (start % perPage), Math.floor((offers.length - 1) / perPage) * perPage);
  const visible = offers.slice(first, first + perPage);
  const rows = [
    { key: 'price', value: (offer: Offer) => formatPkr(offer.amount_paisa) },
    { key: 'arrival', value: arrival },
    { key: 'scope', value: (offer: Offer) => offer.note || i18n.t('quote.notProvided') },
    { key: 'reviews', value: reviewHistory },
  ] satisfies { key: keyof typeof rowIcons; value: (offer: Offer) => string }[];

  if (compact) {
    return (
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.heading}>{i18n.t('quote.compare')}</Text>
        {offers.map((offer) => (
          <View key={offer.id} style={styles.table}>
            <View style={styles.offerCardHeading}>
              <View style={styles.cell}><OfferProvider offer={offer} /></View>
              <Text style={styles.amount}>{formatPkr(offer.amount_paisa)}</Text>
            </View>
            <View style={styles.offerCardBody}>
              {rows.filter(({ key }) => key !== 'price').map(({ key, value }) => (
                <View key={key} style={styles.reviewRow}>
                  <OfferLabel label={key} />
                  <Text style={styles.cellText}>{value(offer)}</Text>
                </View>
              ))}
              <Button title={i18n.t('quote.review')} accessibilityLabel={i18n.t('quote.reviewProvider', { name: offer.provider_display_name })}
                type="outline" size="sm" style={styles.offerCardAction} disabled={busy} onPress={() => onReview(offer)} />
            </View>
          </View>
        ))}
        <Privacy copy={i18n.t('quote.privacy')} />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.comparisonHeader}>
        <View style={styles.comparisonTitle}>
          <Text accessibilityRole="header" style={styles.heading}>{i18n.t('quote.compare')}</Text>
          {offers.length > perPage && (
            <Text style={styles.detail} accessibilityLiveRegion="polite">{i18n.t('quote.compareLabel', { first: first + 1, last: first + visible.length, count: offers.length })}</Text>
          )}
        </View>
        {offers.length > perPage && <View style={styles.pager}>
          {([
            { label: 'previous', Icon: ChevronLeft, disabled: first === 0, offset: -perPage },
            { label: 'next', Icon: ChevronRight, disabled: first + visible.length >= offers.length, offset: perPage },
          ] as const).map(({ label, Icon, disabled, offset }) => (
            <TactilePressable key={label}
              accessibilityRole="button" accessibilityLabel={i18n.t('quote.' + label)} accessibilityState={{ disabled }}
              disabled={disabled} onPress={() => setStart(first + offset)}
              style={[styles.pagerButton, disabled && styles.pagerDisabled]}
            >
              <Icon size={19} strokeWidth={1.8} color={Theme.colors.primary} accessible={false} />
            </TactilePressable>
          ))}
        </View>}
      </View>
      <View style={styles.table}>
        <View style={[styles.row, styles.providerRow]}>
          <View style={styles.rowLabel} />
          {visible.map((offer) => (
            <View key={offer.id} style={styles.cell}>
              <OfferProvider offer={offer} />
            </View>
          ))}
        </View>
        {rows.map(({ key, value }) => (
          <View key={key} style={styles.row}>
            <View style={styles.rowLabel}><OfferLabel label={key} /></View>
            {visible.map((offer) => (
              <Text
                key={offer.id}
                accessibilityLabel={i18n.t('quote.' + key) + ', ' + offer.provider_display_name + ', ' + value(offer)}
                style={[styles.cell, key === 'price' ? styles.amount : styles.cellText]}
              >
                {value(offer)}
              </Text>
            ))}
          </View>
        ))}
        <View style={styles.row}>
          <View style={styles.rowLabel} />
          {visible.map((offer) => (
            <View key={offer.id} style={styles.cell}>
              <Button title={i18n.t('quote.review')} accessibilityLabel={i18n.t('quote.reviewProvider', { name: offer.provider_display_name })} type="outline" size="sm" style={styles.reviewButton} disabled={busy} onPress={() => onReview(offer)} />
            </View>
          ))}
        </View>
      </View>
      <Privacy copy={i18n.t('quote.privacy')} />
    </View>
  );
}

export function QuoteDeskReview({ offer, busy, error, changed, onClose, onConfirm, onMessage }: {
  offer: Offer;
  busy: boolean;
  changed: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
  onMessage: () => void;
}) {
  return (
    <OfferReviewSheet title={i18n.t('quote.choose', { name: offer.provider_display_name })} busy={busy} onClose={onClose}>
      <View style={styles.reviewRow}><OfferLabel label="cash" /><Text style={styles.amount}>{formatPkr(offer.amount_paisa)}</Text></View>
      <View style={styles.reviewRow}><OfferLabel label="arrival" /><Text style={styles.cellText}>{arrival(offer)}</Text></View>
      <View style={styles.reviewRow}><OfferLabel label="scope" /><Text style={styles.cellText}>{offer.note || i18n.t('quote.notProvided')}</Text></View>
      <Privacy copy={i18n.t('quote.choosing', { name: offer.provider_display_name })} />
      {(changed || error) && <Text accessibilityRole="alert" style={styles.error}>{changed ? i18n.t('quote.changed') : error}</Text>}
      <View style={styles.actions}>
        <Button title={i18n.t('quote.messageFirst')} type="outline" style={styles.reviewAction} disabled={busy} onPress={onMessage} icon={<MessageCircleMore size={16} strokeWidth={1.8} color={Theme.colors.primary} accessible={false} />} />
        <Button title={i18n.t('experience.task.select')} style={styles.reviewAction} disabled={changed} loading={busy} onPress={onConfirm} icon={<Check size={16} strokeWidth={1.8} color={Theme.colors.white} accessible={false} />} />
      </View>
    </OfferReviewSheet>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 22, gap: 10 },
  comparisonHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  comparisonTitle: { flex: 1, minWidth: 0, gap: 4 },
  heading: { ...Theme.typography.h2, color: Theme.colors.textPrimary },
  table: { borderWidth: 1, borderColor: Theme.colors.border, backgroundColor: Theme.colors.surface, borderRadius: Theme.radius.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 10, paddingHorizontal: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: Theme.colors.border },
  providerRow: { backgroundColor: Theme.colors.primaryMist },
  offerCardHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 10, padding: 12, backgroundColor: Theme.colors.primaryMist },
  offerCardBody: { paddingHorizontal: 12, paddingBottom: 12 },
  offerCardAction: { marginTop: 12 },
  rowLabel: { width: '24%' },
  offerLabel: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  verified: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  cell: { flex: 1, minWidth: 0, gap: 2 },
  detail: { ...Theme.typography.caption, color: Theme.colors.textSecondary },
  provider: { ...Theme.typography.bodySmall, color: Theme.colors.textPrimary, fontWeight: '700' },
  amount: { ...Theme.typography.h3, color: Theme.colors.textPrimary, fontVariant: ['tabular-nums'] },
  cellText: { ...Theme.typography.bodySmall, color: Theme.colors.textPrimary, flexShrink: 1 },
  reviewButton: { paddingHorizontal: 6 },
  pager: { flexDirection: 'row', gap: 6 },
  pagerButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Theme.radius.action, borderWidth: 1, borderColor: Theme.colors.border, backgroundColor: Theme.colors.surface },
  pagerDisabled: { opacity: 0.45 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  reviewAction: { flexGrow: 1, flexBasis: 146, paddingHorizontal: 12 },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, padding: 10, borderRadius: Theme.radius.sm, backgroundColor: Theme.colors.primaryMist, marginVertical: 6 },
  privacyCopy: { ...Theme.typography.bodySmall, color: Theme.colors.textPrimary, flex: 1 },
  reviewRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderColor: Theme.colors.border },
  error: { ...Theme.typography.bodySmall, color: Theme.colors.error },
});
