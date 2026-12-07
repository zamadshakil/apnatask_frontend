import { Link, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../../src/components/Typography';
import { Screen } from '../../../../src/components/Screen';
import { Theme } from '../../../../src/styles/theme';

const services: Record<string, { en: string; roman: string }> = {
  plumbing: { en: 'Plumbing', roman: 'Nal ka kaam' },
  electrical: { en: 'Electrical work', roman: 'Bijli ka kaam' },
  cleaning: { en: 'Cleaning', roman: 'Safai' },
  'ac-repair': { en: 'AC repair', roman: 'AC ki marammat' },
  carpentry: { en: 'Carpentry', roman: 'Lakri ka kaam' },
  painting: { en: 'Painting', roman: 'Rang ka kaam' },
  'appliance-repair': { en: 'Appliance repair', roman: 'Gharelu machines ki marammat' },
};

export function generateStaticParams() {
  return Object.keys(services).map(category => ({ city: 'lahore', category }));
}

export default function ServiceLanding() {
  const { city, category } = useLocalSearchParams<{ city: string; category: string }>();
  const { i18n } = useTranslation();
  const roman = i18n.language === 'ur-Latn';
  const service = services[category];
  const requestedLaunchService = city?.toLowerCase() === 'lahore' && service;
  const title = requestedLaunchService
    ? (roman ? `Lahore mein ${service.roman}` : `${service.en} in Lahore`)
    : (roman ? 'ApnaTask ki service coverage' : 'ApnaTask service coverage');
  const description = requestedLaunchService
    ? (roman ? 'Lahore se shuru kar rahe hain. Offers apne area mein providers ki availability par depend karti hain.'
      : 'ApnaTask is starting in Lahore. Offers depend on provider availability in your neighbourhood.')
    : (roman ? 'Pehla beta Lahore ke liye tayyar ho raha hai.' : 'The first beta is planned for Lahore.');

  return (
    <>
      <Head>
        <title>{title} | ApnaTask</title>
        <meta name="description" content={description} />
        {!requestedLaunchService && <meta name="robots" content="noindex, follow" />}
      </Head>
      <Screen>
        <View style={styles.body}>
          <Text style={styles.eyebrow}>APNATASK</Text>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Text style={styles.copy}>{description}</Text>
          {requestedLaunchService ? (
            <>
              <Text style={styles.copy}>{roman
                ? 'Apna kaam batayein, private offers compare karein, aur kaam poora hone par cash dein.'
                : 'Describe the work, compare private offers, and pay cash after the job is complete.'}</Text>
              <Link style={styles.link} href={{ pathname: '/', params: { intent: 'customer' } }}>
                {roman ? 'ApnaTask kholein' : 'Open ApnaTask'}
              </Link>
            </>
          ) : (
            <Link style={styles.link} href={{ pathname: '/services/[city]/[category]', params: { city: 'lahore', category: 'plumbing' } }}>
              {roman ? 'Lahore ki service dekhein' : 'See Lahore coverage'}
            </Link>
          )}
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  body: { marginVertical: 24, padding: 24, maxWidth: 680, borderRadius: 24, backgroundColor: Theme.colors.primaryMist, gap: 16 },
  eyebrow: { ...Theme.typography.caption, color: Theme.colors.primary, fontWeight: '800' },
  title: { ...Theme.typography.h1, color: Theme.colors.textPrimary },
  copy: { ...Theme.typography.body, color: Theme.colors.textSecondary },
  link: { ...Theme.typography.body, color: Theme.colors.primary, fontWeight: '700', textDecorationLine: 'underline', paddingVertical: 12 },
});
