'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  CheckCircle2,
  Download,
  Monitor,
  MoreVertical,
  Share,
  Smartphone,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaInstallContextValue {
  canNativeInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  triggerInstall: () => Promise<void>;
  openGuide: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue>({
  canNativeInstall: false,
  isInstalled: false,
  isIos: false,
  triggerInstall: async () => {},
  openGuide: () => {},
});

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Detect standalone installed state
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIos(iosDevice);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) return;
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback to manual install guide modal
      }
    }
    setGuideOpen(true);
  }, [deferredPrompt, isInstalled]);

  return (
    <PwaInstallContext.Provider
      value={{
        canNativeInstall: Boolean(deferredPrompt),
        isInstalled,
        isIos,
        triggerInstall,
        openGuide: () => setGuideOpen(true),
      }}
    >
      {children}

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0">
          <div className="bg-royal-gradient text-white px-6 py-5">
            <div className="flex items-center gap-3.5">
              <div className="biohub-logo-frame w-12 h-12 rounded-2xl bg-white p-1 shadow-md overflow-hidden shrink-0">
                <img
                  src="/icons/icon-192.png"
                  alt="BioHub App Icon"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <DialogHeader>
                  <DialogTitle className="text-lg sm:text-xl font-extrabold text-white">
                    Install BioHub Web App
                  </DialogTitle>
                  <DialogDescription className="text-white/80 text-xs sm:text-sm">
                    Add BioHub to your Home Screen or Desktop for quick app access
                  </DialogDescription>
                </DialogHeader>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {isIos ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Share className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">1. Tap the Share button</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Look for the Share icon at the bottom or top bar of Safari.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Smartphone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">2. Select &ldquo;Add to Home Screen&rdquo;</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Tap Add in the top-right corner to install BioHub on your iPhone or iPad.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Smartphone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">On Android (Chrome / Edge / Brave)</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-1">
                      Tap the browser menu (<MoreVertical className="w-3.5 h-3.5 inline" />) and choose{' '}
                      <strong className="text-navy">Install app</strong> or{' '}
                      <strong className="text-navy">Add to Home screen</strong>.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Monitor className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">On Desktop (Chrome / Edge)</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Click the <strong className="text-navy">Install BioHub</strong> icon on the right side of the browser address bar.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/70">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                Works offline-ready &amp; full screen
              </span>
              <Button type="button" onClick={() => setGuideOpen(false)} size="sm">
                <Download className="w-3.5 h-3.5" />
                Got it
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall() {
  return useContext(PwaInstallContext);
}
