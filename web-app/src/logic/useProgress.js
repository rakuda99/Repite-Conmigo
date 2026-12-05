import { useEffect, useState } from 'react';
import { getMetrics, SRS_EVENT, SRS_STORAGE_KEY, weekSeries } from './srs';

/**
 * React adapter over the SRS engine.
 * Re-renders whenever a review is recorded (local event or another tab).
 */
export function useProgress() {
  const [metrics, setMetrics] = useState(() => getMetrics());

  useEffect(() => {
    const refresh = () => setMetrics(getMetrics());
    window.addEventListener(SRS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener(SRS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return metrics;
}

export function useWeekSeries(days = 7) {
  const [series, setSeries] = useState(() => weekSeries(days));
  useEffect(() => {
    const refresh = () => setSeries(weekSeries(days));
    window.addEventListener(SRS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    refresh();
    return () => {
      window.removeEventListener(SRS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [days]);
  return series;
}

export { SRS_EVENT, SRS_STORAGE_KEY };
