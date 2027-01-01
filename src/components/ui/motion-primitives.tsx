'use client';

import { motion, MotionConfig } from 'framer-motion';
import { cn } from '@/lib/utils';

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export const SLIDING_SPRING = {
  type: 'spring' as const,
  stiffness: 440,
  damping: 34,
  mass: 0.9,
};

export const PANEL_EASE = [0.22, 1, 0.36, 1] as const;

export function SlidingPill({
  layoutId,
  className,
}: {
  layoutId: string;
  className?: string;
}) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={SLIDING_SPRING}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 rounded-full', className)}
    />
  );
}

export function AnimatedPanel({
  panelKey,
  className,
  children,
}: {
  panelKey: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      key={panelKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: PANEL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
