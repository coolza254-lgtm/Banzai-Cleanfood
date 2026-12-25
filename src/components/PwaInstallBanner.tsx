import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (isStandalone || dismissed) return null;

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDismissed(true);
    }
    setDeferredPrompt(null);
  };

  if (!deferredPrompt && compact) return null;

  return (
    <div className="pwa-banner" style={compact ? { margin: '0 0 14px' } : undefined}>
      <div className="row" style={{ gap: 10 }}>
        <img
          src="/brand/flower-pink.png"
          alt="Banzai PWA"
          style={{ width: 32, height: 32, flexShrink: 0 }}
        />
        <div>
          <strong style={{ display: 'block', color: 'var(--pink-700)' }}>
            ติดตั้ง Banzai ลงหน้าจอมือถือ (PWA)
          </strong>
          <span style={{ color: 'var(--ink-secondary)', fontSize: '0.82rem' }}>
            {deferredPrompt
              ? 'กดติดตั้งเพื่อเปิดใช้งานเหมือนแอปจริงได้ทันที'
              : 'บน iPhone: กดปุ่มแชร์ (Share) แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"'}
          </span>
        </div>
      </div>
      <div className="row" style={{ gap: 6 }}>
        {deferredPrompt && (
          <button type="button" className="btn btn-primary btn-sm" onClick={handleInstall}>
            <Download size={15} /> ติดตั้ง
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          aria-label="ปิดคำแนะนำติดตั้ง"
          onClick={() => setDismissed(true)}
          style={{ padding: '6px 8px' }}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
