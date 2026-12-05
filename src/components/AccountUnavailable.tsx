import React from 'react';
import { useTranslation } from 'react-i18next';
import { StateView } from './Screen';

export default function AccountUnavailable({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <StateView
      title={t('accountStartup.unavailable')}
      detail={t('accountStartup.retryHint')}
      onRetry={onRetry}
      retryLabel={t('common.retry')}
    />
  );
}
