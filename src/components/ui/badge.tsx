import * as React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'accent' | 'cyan';
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(({ className, variant = 'default', ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-none tracking-tight transition-colors duration-200',
        variants[variant],
        className
      )}
      {...props}
    />
  );
});
Badge.displayName = 'Badge';

const variants = {
  default: 'border-primary/20 bg-primary-light text-primary',
  secondary: 'border-secondary bg-secondary text-secondary-foreground',
  destructive: 'border-destructive/20 bg-destructive-light text-destructive',
  outline: 'border-border bg-white text-foreground',
  success: 'border-success/20 bg-success-light text-success',
  accent: 'border-accent bg-accent text-accent-foreground',
  cyan: 'border-cyan/30 bg-cyan-light text-navy',
};

export { Badge, type BadgeProps };
