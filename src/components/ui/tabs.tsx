'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { triggerSectionPulse } from './navigation-loader';
import { SLIDING_SPRING } from './motion-primitives';

interface TabsContextValue {
  activeValue: string;
  layoutId: string;
}

const TabsIndicatorContext = React.createContext<TabsContextValue>({
  activeValue: '',
  layoutId: 'biohub-tabs-pill',
});

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>
>(({ value, defaultValue, onValueChange, ...props }, ref) => {
  const [internalValue, setInternalValue] = React.useState<string>(
    value ?? defaultValue ?? ''
  );
  const reactId = React.useId();

  React.useEffect(() => {
    if (value !== undefined) {
      setInternalValue(value);
    }
  }, [value]);

  const activeValue = value !== undefined ? value : internalValue;

  const handleValueChange = (nextValue: string) => {
    if (value === undefined) {
      setInternalValue(nextValue);
    }
    onValueChange?.(nextValue);
  };

  return (
    <TabsIndicatorContext.Provider
      value={{ activeValue, layoutId: `tabs-pill-${reactId}` }}
    >
      <TabsPrimitive.Root
        ref={ref}
        value={activeValue}
        onValueChange={handleValueChange}
        {...props}
      />
    </TabsIndicatorContext.Provider>
  );
});
Tabs.displayName = TabsPrimitive.Root.displayName;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'relative inline-flex max-w-full flex-wrap sm:flex-nowrap items-center justify-center gap-1 rounded-xl bg-primary-light/80 p-1 text-muted-foreground border border-primary/10',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, onClick, value, children, ...props }, ref) => {
  const { activeValue, layoutId } = React.useContext(TabsIndicatorContext);
  const isActive = activeValue === value;

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      onClick={(e) => {
        triggerSectionPulse();
        onClick?.(e);
      }}
      className={cn(
        'relative inline-flex items-center justify-center rounded-lg px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]',
        isActive ? 'text-navy' : 'hover:text-navy',
        className
      )}
      {...props}
    >
      {isActive && (
        <motion.span
          layoutId={layoutId}
          transition={SLIDING_SPRING}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg bg-card shadow-sm border border-border/50"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring animate-tab-in',
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
