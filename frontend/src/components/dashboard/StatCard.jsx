import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export default function StatCard({ label, value, formattedValue, icon: Icon, accent = 'burgundy', subtext }) {
  const [displayNum, setDisplayNum] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplayNum(0);
      return;
    }
    let start = 0;
    const duration = 550;
    const stepTime = 24;
    const steps = Math.max(1, Math.floor(duration / stepTime));
    const inc = target / steps;
    const timer = setInterval(() => {
      start += inc;
      if (start >= target) {
        setDisplayNum(target);
        clearInterval(timer);
      } else {
        setDisplayNum(Math.floor(start));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [value]);

  const iconStyles = {
    burgundy: 'bg-burgundy/10 text-burgundy',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
    charcoal: 'bg-neutral-100 text-charcoal',
    sky: 'bg-sky-50 text-sky-700',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="bg-white border border-softgray rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider truncate">
            {label}
          </p>
          <p className="text-2xl font-bold text-charcoal mt-1.5 truncate">
            {formattedValue ? formattedValue(displayNum) : displayNum.toLocaleString()}
          </p>
          {subtext && <p className="text-[11px] text-neutral-400 mt-1">{subtext}</p>}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconStyles[accent] || iconStyles.burgundy}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
