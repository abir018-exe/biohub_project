import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import { forwardRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link' | 'accent';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, ...rest }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
          variants[variant],
          sizes[size],
          className
        )}
        {...rest}
      />
    );
  }
);
Button.displayName = 'Button';

const variants = {
  default:
    'bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm hover:shadow-glow',
  secondary:
    'bg-secondary text-secondary-foreground hover:bg-secondary-hover shadow-sm hover:shadow-md',
  accent:
    'bg-accent text-accent-foreground hover:bg-accent-hover shadow-sm hover:shadow-glow-accent',
  destructive:
    'bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm',
  outline:
    'border border-border bg-white text-foreground hover:border-primary/40 hover:bg-primary-light/60 hover:text-primary',
  ghost:
    'bg-transparent text-foreground hover:bg-primary-light/70 hover:text-primary',
  link: 'text-primary underline-offset-4 hover:underline',
};

const sizes = {
  default: 'h-10 px-5 py-2.5',
  sm: 'h-9 rounded-lg px-3.5 text-xs',
  lg: 'h-12 rounded-xl px-7 text-base',
  icon: 'h-10 w-10 rounded-xl',
};

export { Button, type ButtonProps };
