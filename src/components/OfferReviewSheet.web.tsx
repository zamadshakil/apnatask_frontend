import { Button as AnimateButton } from '@animate-ui/react/primitives/buttons/button';
import { motionTokens, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { motion, useDragControls } from 'motion/react';
import { X } from 'lucide-react-native';
import React, { useEffect, useId, useRef } from 'react';
import type { OfferReviewSheetProps } from './OfferReviewSheet';
import i18n from '../i18n';
import './offerReviewSheet.css';

export default function OfferReviewSheet({ title, busy, onClose, children }: OfferReviewSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const reduced = useShouldReduceMotion();
  const controls = useDragControls();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element.showModal();
    heading.current?.focus();
    return () => {
      element.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="offer-review-sheet"
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientY < rect.top || event.clientX < rect.left || event.clientX > rect.right) onClose();
      }}
    >
      <motion.div
        className="offer-review-panel"
        initial={reduced ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={motionTokens.transition.fade}
        drag={reduced || busy ? false : 'y'}
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.1, bottom: 0.75 }}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          if (!busy && (info.offset.y > 95 || (info.offset.y > 24 && info.velocity.y > 650))) onClose();
        }}
      >
        <div aria-hidden="true" className="offer-review-handle" onPointerDown={(event) => { if (!reduced && !busy) controls.start(event); }} />
        <div className="offer-review-content">
          <header className="offer-review-heading">
            <h2 id={titleId} ref={heading} tabIndex={-1}>{title}</h2>
            <AnimateButton className="offer-review-close" type="button" aria-label={i18n.t('quote.close')} disabled={busy} onClick={onClose}>
              <X size={18} strokeWidth={1.8} aria-hidden={true} />
            </AnimateButton>
          </header>
          {children}
        </div>
      </motion.div>
    </dialog>
  );
}
