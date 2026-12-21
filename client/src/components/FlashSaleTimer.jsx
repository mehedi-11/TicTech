import { useEffect, useState } from 'react';
import { FiClock } from 'react-icons/fi';

const getSecondsUntilMidnight = () => {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.floor((midnight - now) / 1000));
};

export default function FlashSaleTimer() {
  const [secondsLeft, setSecondsLeft] = useState(getSecondsUntilMidnight);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(getSecondsUntilMidnight());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const h = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-600">
      <FiClock className="h-3.5 w-3.5" />
      <span>Ends in</span>
      <span className="rounded bg-navy px-1.5 py-0.5 font-mono text-[11px] text-white">
        {h}:{m}:{s}
      </span>
    </div>
  );
}
