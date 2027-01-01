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
  Copy,
  Download,
  ExternalLink,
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

/**
 * Runs synchronously in <head> before React hydrates so we never miss
 * Chrome's early `beforeinstallprompt` event or delay SW registration.
 */
export const PWA_INIT_SCRIPT = `(function(){try{window.__biohubDeferredPrompt=null;window.__biohubAppInstalled=false;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__biohubDeferredPrompt=e;window.dispatchEvent(new Event('biohub-install-ready'));});window.addEventListener('appinstalled',function(){window.__biohubAppInstalled=true;window.__biohubDeferredPrompt=null;window.dispatchEvent(new Event('biohub-app-installed'));});if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});});}}catch(e){}})();`;

interface PwaInstallContextValue {
  canNativeInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isInAppBrowser: boolean;
  installing: boolean;
  triggerInstall: () => Promise<void>;
  openGuide: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue>({
  canNativeInstall: false,
  isInstalled: false,
  isIos: false,
  isAndroid: false,
  isInAppBrowser: false,
  installing: false,
  triggerInstall: async () => {},
  openGuide: () => {},
});

function getGlobalPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === 'undefined') return null;
  return ((window as any).__biohubDeferredPrompt as BeforeInstallPromptEvent) || null;
}

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      Boolean((window as any).__biohubAppInstalled);
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent || '';
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const androidDevice = /Android/i.test(ua);
    const inApp = /FBAN|FBAV|Instagram|Line|WhatsApp|Snapchat|wv\)/i.test(ua);
    setIsIos(iosDevice);
    setIsAndroid(androidDevice);
    setIsInAppBrowser(inApp);

    // Ensure service worker is registered even if loaded after window.load
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    const earlyPrompt = getGlobalPrompt();
    if (earlyPrompt) {
      setDeferredPrompt(earlyPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      (window as any).__biohubDeferredPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleEarlyReady = () => {
      const promptEvent = getGlobalPrompt();
      if (promptEvent) {
        setDeferredPrompt(promptEvent);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      (window as any).__biohubDeferredPrompt = null;
      setGuideOpen(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('biohub-install-ready', handleEarlyReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('biohub-app-installed', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('biohub-install-ready', handleEarlyReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('biohub-app-installed', handleAppInstalled);
    };
  }, []);

  const promptNativeInstall = useCallback(async (promptEvent: BeforeInstallPromptEvent) => {
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      (window as any).__biohubDeferredPrompt = null;
      return true;
    } catch {
      return false;
    }
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled || installing) return;

    const immediatePrompt = deferredPrompt || getGlobalPrompt();
    if (immediatePrompt) {
      await promptNativeInstall(immediatePrompt);
      return;
    }

    // If SW just finished registering on first visit, wait briefly for beforeinstallprompt
    if ('serviceWorker' in navigator && !isIos && !isInAppBrowser) {
      setInstalling(true);
      try {
        await navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((resolve) => setTimeout(resolve, 900)),
        ]);
        await new Promise((resolve) => setTimeout(resolve, 400));
        const latePrompt = getGlobalPrompt();
        if (latePrompt) {
          setDeferredPrompt(latePrompt);
          const ok = await promptNativeInstall(latePrompt);
          if (ok) return;
        }
      } finally {
        setInstalling(false);
      }
    }

    setGuideOpen(true);
  }, [deferredPrompt, installing, isInAppBrowser, isInstalled, isIos, promptNativeInstall]);

  const handleOpenInChromeAndroid = () => {
    if (typeof window === 'undefined') return;
    const hostAndPath = `${window.location.host}${window.location.pathname}${window.location.search}`;
    window.location.href = `intent://${hostAndPath}#Intent;scheme=https;package=com.android.chrome;end`;
  };

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <PwaInstallContext.Provider
      value={{
        canNativeInstall: Boolean(deferredPrompt),
        isInstalled,
        isIos,
        isAndroid,
        isInAppBrowser,
        installing,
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
            {isInAppBrowser ? (
              <div className="space-y-3 text-sm">
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs sm:text-sm text-foreground leading-relaxed">
                  In-app browsers (WhatsApp / Instagram / Facebook) block app installation. Open{' '}
                  <strong className="text-navy">biologyhub.in</strong> in{' '}
                  <strong className="text-navy">{isIos ? 'Safari' : 'Chrome'}</strong> to install the app.
                </div>
                {isAndroid && (
                  <Button
                    type="button"
                    onClick={handleOpenInChromeAndroid}
                    className="w-full gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Open in Chrome Browser
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyLink}
                  className="w-full gap-2"
                >
                  <Copy className="w-4 h-4" />
                  {copiedUrl ? 'Link Copied!' : 'Copy Website Link'}
                </Button>
              </div>
            ) : isIos ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Share className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">1. Tap the Share button in Safari</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Tap the Share icon at the bottom or top bar of Safari.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Smartphone className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">2. Tap &ldquo;Add to Home Screen&rdquo;</p>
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
                    <p className="font-semibold text-navy">On Android Phone (Chrome / Brave / Edge)</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Tap the <MoreVertical className="w-3.5 h-3.5 inline" /> browser menu (top-right or bottom-right) and select{' '}
                      <strong className="text-navy">Add to Home screen</strong> → <strong className="text-navy">Install</strong>.
                    </p>
                  </div>
                </div>
                {isAndroid && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenInChromeAndroid}
                    className="w-full gap-2 text-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open in Google Chrome (for 1-Tap Install)
                  </Button>
                )}
                <div className="flex items-start gap-3 p-3 rounded-xl bg-primary-light/60 border border-primary/15">
                  <Monitor className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-navy">On Desktop (Chrome / Edge)</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Click the <strong className="text-navy">Install BioHub</strong> icon on the right side of the address bar.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/70">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                Full-screen app experience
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
