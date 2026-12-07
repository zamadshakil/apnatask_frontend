import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import type { components } from '../api/schema';
import i18n from '../i18n';
import { Theme } from '../styles/theme';

function Photo({ photo, index, compact }: { photo: components['schemas']['BookingImageResponse']; index: number; compact: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const url = photo.url;
  if (!url || url === failedUrl) {
    return compact ? null : <Text style={styles.unavailable}>{i18n.t('flow.imageUnavailable')}</Text>;
  }
  return (
    <Image
      source={{ uri: url }}
      accessibilityLabel={i18n.t('flow.photo', { count: index + 1 })}
      onError={() => setFailedUrl(url)}
      resizeMode={compact ? 'cover' : 'contain'}
      style={[styles.photo, compact && styles.thumbnail]}
    />
  );
}

export default function TaskPhotos({ images = [], compact = false }: { images?: components['schemas']['BookingImageResponse'][]; compact?: boolean }) {
  const photos = compact ? images.filter((photo) => photo.url).slice(0, 3) : images;
  if (!photos.length) return null;
  return (
    <View style={compact ? styles.strip : styles.gallery}>
      {!compact && <Text style={styles.title}>{i18n.t('flow.photos')}</Text>}
      {photos.map((photo, index) => <Photo key={photo.id} photo={photo} index={index} compact={compact} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 230, borderRadius: Theme.radius.md, backgroundColor: Theme.colors.surfaceMuted },
  thumbnail: { width: 84, height: 64, borderRadius: Theme.radius.sm },
  strip: { marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gallery: { marginVertical: 20, gap: 12 },
  title: { ...Theme.typography.h3, color: Theme.colors.textPrimary },
  unavailable: { color: Theme.colors.textSecondary },
});
