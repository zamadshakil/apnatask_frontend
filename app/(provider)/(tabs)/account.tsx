import { router, type Href } from 'expo-router';
import { BadgeCheck, ChevronRight, CircleUserRound, LogOut, MapPin, ShieldCheck, UserRoundCog } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/Typography';
import Button from '../../../src/components/Button';
import Card from '../../../src/components/Card';
import { useDialog } from '../../../src/components/Dialog';
import { FadeIn } from '../../../src/components/Motion';
import { Screen } from '../../../src/components/Screen';
import TactilePressable from '../../../src/components/TactilePressable';
import { useSession } from '../../../src/providers/AuthProvider';
import { Theme } from '../../../src/styles/theme';
import i18n from '../../../src/i18n';

type IconType = React.ComponentType<{ color?: string; size?: number }>;

function ActionRow({ icon: Icon, title, detail, onPress }: { icon: IconType; title: string; detail: string; onPress: () => void }) {
  return (
    <TactilePressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.row}>
      <View style={styles.rowIcon}><Icon color={Theme.colors.primary} size={20} /></View>
      <View style={styles.rowCopy}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowDetail}>{detail}</Text></View>
      <ChevronRight color={Theme.colors.textTertiary} size={18} />
    </TactilePressable>
  );
}

export default function ProviderAccount() {
  const { user, signOut } = useSession();
  const dialog = useDialog();
  const initials = (user?.display_name || 'Provider').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  const confirmSignOut = async () => {
    const confirmed = await dialog.confirm({
      title: i18n.t('everyday.signOut'), message: i18n.t('everyday.signOutConfirm'),
      confirmLabel: i18n.t('everyday.signOut'), cancelLabel: i18n.t('everyday.cancel'),
    });
    if (confirmed) await signOut();
  };
  return (
    <Screen>
      <FadeIn>
        <Text style={styles.overline}>PROVIDER PROFILE</Text>
        <View style={styles.profile}>
          <View style={styles.avatar}><Text style={styles.initials}>{initials}</Text></View>
          <View style={styles.profileCopy}>
            <Text style={styles.title}>{user?.display_name || 'Provider'}</Text>
            <View style={styles.verified}><BadgeCheck size={17} color={Theme.colors.verified} /><Text style={styles.verifiedText}>{i18n.t('everyday.verified')}</Text></View>
          </View>
        </View>
      </FadeIn>
      <FadeIn delay={80}>
        <Card elevation="md" style={styles.group}>
          <ActionRow icon={UserRoundCog} title={i18n.t('everyday.services')} detail={i18n.t('everyday.servicesDetail')} onPress={() => router.push('/(provider)/services' as Href)} />
          <View style={styles.divider} />
          <ActionRow icon={MapPin} title={i18n.t('everyday.workArea')} detail={i18n.t('everyday.workAreaDetail')} onPress={() => router.push('/(provider)/area' as Href)} />
          <View style={styles.divider} />
          <View accessible accessibilityLabel={`${i18n.t('everyday.verification')}: ${i18n.t('everyday.verified')}`} style={styles.row}>
            <View style={styles.rowIcon}><ShieldCheck color={Theme.colors.primary} size={20} /></View>
            <View style={styles.rowCopy}><Text style={styles.rowTitle}>{i18n.t('everyday.verification')}</Text><Text style={styles.rowDetail}>{i18n.t('everyday.verified')}</Text></View>
          </View>
        </Card>
      </FadeIn>
      <FadeIn delay={140}>
        <Button title={i18n.t('everyday.switchToCustomer')} type="outline" icon={<CircleUserRound color={Theme.colors.primary} size={18} />} onPress={() => router.replace('/(customer)/(tabs)' as Href)} style={styles.switch} />
        <Text style={styles.modeNote}>Your customer and provider activity stays separate while using one account.</Text>
        <Button title={i18n.t('everyday.signOut')} type="glass" icon={<LogOut color={Theme.colors.primary} size={18} />} onPress={() => void confirmSignOut()} style={styles.signOut} />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  overline: { ...Theme.typography.overline, color: Theme.colors.textTertiary },
  profile: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.lg, marginTop: Theme.spacing.lg, marginBottom: Theme.spacing.xxl },
  avatar: { width: 72, height: 72, borderRadius: 25, backgroundColor: Theme.colors.primary, alignItems: 'center', justifyContent: 'center' },
  initials: { ...Theme.typography.h2, color: Theme.colors.white },
  profileCopy: { flex: 1 },
  title: { ...Theme.typography.h1, color: Theme.colors.textPrimary },
  verified: { flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs, marginTop: Theme.spacing.xs },
  verifiedText: { ...Theme.typography.caption, color: Theme.colors.textSecondary },
  group: { padding: 0, overflow: 'hidden' },
  row: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, paddingHorizontal: Theme.spacing.lg, paddingVertical: Theme.spacing.md },
  rowIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: Theme.colors.primaryMist, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1 },
  rowTitle: { ...Theme.typography.body, fontWeight: '600', color: Theme.colors.textPrimary },
  rowDetail: { ...Theme.typography.caption, color: Theme.colors.textTertiary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Theme.colors.divider, marginLeft: 68 },
  switch: { marginTop: Theme.spacing.xl },
  modeNote: { ...Theme.typography.caption, color: Theme.colors.textTertiary, textAlign: 'center', marginTop: Theme.spacing.md, paddingHorizontal: Theme.spacing.xl },
  signOut: { marginTop: Theme.spacing.xxl },
});
