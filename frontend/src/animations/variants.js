export const EASE_LUXURY = [0.22, 1, 0.36, 1];

export const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay, ease: EASE_LUXURY },
  }),
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: (delay = 0) => ({
    opacity: 1,
    transition: { duration: 0.45, delay, ease: EASE_LUXURY },
  }),
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_LUXURY },
  },
};

export const modalBackdrop = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22 } },
  exit: { opacity: 0, transition: { duration: 0.18 } },
};

export const modalPanel = {
  hidden: { opacity: 0, scale: 0.96, y: 12 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.28, ease: EASE_LUXURY } },
  exit: { opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.18 } },
};

export const drawerRight = {
  hidden: { x: '100%' },
  visible: { x: 0, transition: { duration: 0.34, ease: EASE_LUXURY } },
  exit: { x: '100%', transition: { duration: 0.25, ease: EASE_LUXURY } },
};

export const drawerLeft = {
  hidden: { x: '-100%' },
  visible: { x: 0, transition: { duration: 0.32, ease: EASE_LUXURY } },
  exit: { x: '-100%', transition: { duration: 0.24, ease: EASE_LUXURY } },
};
