import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-teal-200 dark:border-teal-500/30 bg-teal-50/70 dark:bg-teal-500/10 hover:bg-teal-100/70 dark:hover:bg-teal-500/20 text-teal-800 dark:text-teal-200 text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Share className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install VisualBrain on iPhone or iPad"
          >
            <button
              type="button"
              aria-label="Close install guide backdrop"
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
              onClick={() => setShowIOSGuide(false)}
            />
            <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white dark:bg-[#131820] border border-slate-200 dark:border-[#263040] p-5 shadow-2xl space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Install VisualBrain
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1A212C]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari’s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Open VisualBrain offline anytime directly from your home screen.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
