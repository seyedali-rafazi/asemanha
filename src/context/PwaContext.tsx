import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

declare global {
  interface Window {
    __ASE_DEFERRED_INSTALL_PROMPT__?: BeforeInstallPromptEvent | null;
  }
}

const BANNER_DISMISS_KEY = "ase:pwa-banner-dismissed-at";
const BANNER_DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const INSTALLED_FLAG_KEY = "ase:pwa-installed";

function readInstalledFlag(): boolean {
  try {
    return localStorage.getItem(INSTALLED_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

function writeInstalledFlag() {
  try {
    localStorage.setItem(INSTALLED_FLAG_KEY, "1");
  } catch {
    // Ignore storage failures
  }
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    nav.standalone === true
  );
}

function detectIos(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIos = /iPad|iPhone|iPod/.test(ua);
  const isIpadOs =
    navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1;
  return isClassicIos || isIpadOs;
}

function detectAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent || "");
}

function readBannerDismissed(): boolean {
  try {
    const raw = localStorage.getItem(BANNER_DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < BANNER_DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

export type InstallPromptResult =
  | "accepted"
  | "dismissed"
  | "manual"
  | "installed";

interface PwaContextValue {
  isInstalled: boolean;
  canPromptInstall: boolean;
  isIos: boolean;
  isAndroid: boolean;
  isOffline: boolean;
  needRefresh: boolean;
  installDialogOpen: boolean;
  isBannerDismissed: boolean;
  openInstallDialog: () => void;
  closeInstallDialog: () => void;
  promptInstall: () => Promise<InstallPromptResult>;
  applyUpdate: () => Promise<void>;
  dismissBanner: () => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function PwaProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(() =>
      typeof window !== "undefined"
        ? window.__ASE_DEFERRED_INSTALL_PROMPT__ ?? null
        : null
    );
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [installDialogOpen, setInstallDialogOpen] = useState(false);
  const [isBannerDismissed, setIsBannerDismissed] =
    useState<boolean>(
      () => readBannerDismissed() || readInstalledFlag() || detectStandalone()
    );

  const isIos = useMemo(() => detectIos(), []);
  const isAndroid = useMemo(() => detectAndroid(), []);

  const updateToastShownRef = useRef(false);
  const wasOfflineRef = useRef(isOffline);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check for app updates every 60 minutes while open
      window.setInterval(() => {
        registration.update().catch(() => {});
      }, 60 * 60 * 1000);
    },
  });

  // Listen for native install prompt & appinstalled events
  useEffect(() => {
    if (window.__ASE_DEFERRED_INSTALL_PROMPT__) {
      setDeferredPrompt(window.__ASE_DEFERRED_INSTALL_PROMPT__);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const promptEvent = event as BeforeInstallPromptEvent;
      window.__ASE_DEFERRED_INSTALL_PROMPT__ = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    if (detectStandalone()) writeInstalledFlag();

    const handleAppInstalled = () => {
      writeInstalledFlag();
      setIsBannerDismissed(true);
      setIsInstalled(true);
      window.__ASE_DEFERRED_INSTALL_PROMPT__ = null;
      setDeferredPrompt(null);
      setInstallDialogOpen(false);
      toast.success(t("pwa.installedToast"));
    };

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = () => {
      if (detectStandalone()) writeInstalledFlag();
      setIsInstalled(detectStandalone());
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    standaloneQuery.addEventListener?.("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      standaloneQuery.removeEventListener?.("change", handleDisplayModeChange);
    };
  }, [t]);

  // Listen for online/offline transitions
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      wasOfflineRef.current = true;
      toast.warning(t("pwa.offlineToast"), { id: "ase-pwa-network" });
    };

    const handleOnline = () => {
      setIsOffline(false);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        toast.success(t("pwa.onlineToast"), { id: "ase-pwa-network" });
      }
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [t]);

  // Notify when a new version of the app is ready
  const applyUpdate = useCallback(async () => {
    await updateServiceWorker(true);
  }, [updateServiceWorker]);

  useEffect(() => {
    if (!needRefresh || updateToastShownRef.current) return;
    updateToastShownRef.current = true;
    toast.info(t("pwa.updateAvailable"), {
      id: "ase-pwa-update",
      duration: Infinity,
      action: {
        label: t("pwa.updateNow"),
        onClick: () => {
          void applyUpdate();
        },
      },
    });
  }, [needRefresh, applyUpdate, t]);

  const dismissBanner = useCallback(() => {
    setIsBannerDismissed(true);
    try {
      localStorage.setItem(BANNER_DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures
    }
  }, []);

  const openInstallDialog = useCallback(() => {
    setInstallDialogOpen(true);
  }, []);

  const closeInstallDialog = useCallback(() => {
    setInstallDialogOpen(false);
  }, []);

  const promptInstall = useCallback(async (): Promise<InstallPromptResult> => {
    if (isInstalled) return "installed";

    const activePrompt =
      deferredPrompt ?? window.__ASE_DEFERRED_INSTALL_PROMPT__ ?? null;

    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const { outcome } = await activePrompt.userChoice;
        window.__ASE_DEFERRED_INSTALL_PROMPT__ = null;
        setDeferredPrompt(null);
        if (outcome === "accepted") {
          writeInstalledFlag();
          setIsBannerDismissed(true);
          setInstallDialogOpen(false);
          return "accepted";
        }
        dismissBanner();
        return "dismissed";
      } catch {
        // Prompt was already consumed or blocked by browser — fall back to manual guide
        window.__ASE_DEFERRED_INSTALL_PROMPT__ = null;
        setDeferredPrompt(null);
        setInstallDialogOpen(true);
        return "manual";
      }
    }

    // Fallback: open manual install guide (iOS Safari, Firefox, etc.)
    setInstallDialogOpen(true);
    return "manual";
  }, [deferredPrompt, isInstalled, dismissBanner]);

  const value = useMemo<PwaContextValue>(
    () => ({
      isInstalled,
      canPromptInstall: Boolean(deferredPrompt),
      isIos,
      isAndroid,
      isOffline,
      needRefresh,
      installDialogOpen,
      isBannerDismissed,
      openInstallDialog,
      closeInstallDialog,
      promptInstall,
      applyUpdate,
      dismissBanner,
    }),
    [
      isInstalled,
      deferredPrompt,
      isIos,
      isAndroid,
      isOffline,
      needRefresh,
      installDialogOpen,
      isBannerDismissed,
      openInstallDialog,
      closeInstallDialog,
      promptInstall,
      applyUpdate,
      dismissBanner,
    ]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used within a PwaProvider");
  }
  return ctx;
}
