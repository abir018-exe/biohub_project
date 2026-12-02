import * as React from 'react';
import { cn } from '@/lib/utils';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('animate-pulse rounded-xl bg-primary-light/70', className)}
    {...props}
  />
));
Skeleton.displayName = 'Skeleton';

export { Skeleton, type SkeletonProps };
