import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function StartupIntro() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !sessionStorage.getItem('ka_intro_seen');
  });

  const dismiss = () => {
    sessionStorage.setItem('ka_intro_seen', '1');
    setVisible(false);
  };

  useEffect(() => {
    if (!visible) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      dismiss();
      return;
    }
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-0 z-[100] bg-white flex items-center justify-center p-4"
        >
          <video
            src="/videos/intro.mp4"
            autoPlay
            muted
            playsInline
            onEnded={dismiss}
            className="max-w-lg w-full max-h-[80vh] object-contain rounded-2xl"
          />
          <button
            type="button"
            onClick={dismiss}
            className="absolute bottom-6 right-6 min-h-[40px] px-5 rounded-xl bg-[#176B45] text-white text-xs font-bold shadow-md hover:bg-[#135838] ka-transition"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
