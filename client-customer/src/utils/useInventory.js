import { tr as bi } from '../components/Display';
import axios from 'axios';
import { useEffect, useState } from 'react';

export default function useInventory(search, enabled = true) {
  const [result, set] = useState(null);
  const [version, retry] = useState(0);
  useEffect(() => {
    const refresh = () => retry((v) => v + 1);
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const { data } = await axios.get('/api/customer/inventory?' + search, {
            signal: controller.signal,
          });
          if (!Array.isArray(data.products)) throw new Error();
          if (!controller.signal.aborted) set({ ...data, search });
        } catch (err) {
          if (!controller.signal.aborted)
            set({
              search,
              error: err.response?.data?.message || bi('Chưa tải được kết quả.', 'Could not load results.'),
            });
        }
      },
      search.includes('q=') || search.includes('max=') ? 220 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, version, enabled]);
  const current = enabled && result?.search === search ? result : null;
  return {
    products: [],
    total: 0,
    page: 1,
    pages: 0,
    ...current,
    loading: enabled && !current,
    retry: () => {
      set(null);
      retry((v) => v + 1);
    },
  };
}
