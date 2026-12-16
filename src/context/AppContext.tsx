import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode
} from 'react';
import type { IFraudeDataService } from '../services/fraudeDataService';

interface ToastState {
  visible: boolean;
  title: string;
  message: string;
}

interface AppContextValue {
  dataService: IFraudeDataService;
  syncVersion: number;
  lastIngestionUtc: string | null;
  toast: ToastState;
  showToast: (title: string, message: string) => void;
  triggerSync: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  dataService,
  children
}: {
  dataService: IFraudeDataService;
  children: ReactNode;
}) {
  const [syncVersion, setSyncVersion] = useState(0);
  const [lastIngestionUtc, setLastIngestionUtc] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>({
    visible: false,
    title: '',
    message: ''
  });
  const toastTimerRef = useRef<number | undefined>(undefined);

  const showToast = useCallback((title: string, message: string) => {
    setToast({ visible: true, title, message });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3500);
  }, []);

  const refreshIngestion = useCallback(async () => {
    try {
      const utc = await dataService.getUltimaIngestaoUtc();
      setLastIngestionUtc(utc);
    } catch {
      // mantém último valor exibido
    }
  }, [dataService]);

  useEffect(() => {
    void refreshIngestion();
    return () => window.clearTimeout(toastTimerRef.current);
  }, [refreshIngestion]);

  const triggerSync = useCallback(async () => {
    await refreshIngestion();
    setSyncVersion((v) => v + 1);
  }, [refreshIngestion]);

  return (
    <AppContext.Provider
      value={{
        dataService,
        syncVersion,
        lastIngestionUtc,
        toast,
        showToast,
        triggerSync
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext deve ser usado dentro de AppProvider');
  return ctx;
}
