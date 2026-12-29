import { tr as bi } from '../components/Display';
import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

const path = '/api/customer/preferences';
const limits = { saved: 200, compare: 3 };
const empty = { saved: [], compare: [] };
function guestLists() {
  const read = (key) => {
    try {
      const list = JSON.parse(localStorage.getItem('tpv_auto:' + key));
      return Array.isArray(list)
        ? [...new Set(list.filter((id) => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id)))].slice(
            0,
            limits[key],
          )
        : [];
    } catch {
      return [];
    }
  };
  return { saved: read('saved'), compare: read('compare') };
}
function store(lists) {
  try {
    for (const key of Object.keys(limits))
      localStorage.setItem('tpv_auto:' + key, JSON.stringify(lists[key]));
  } catch {
    /* Private browsing may disable persistence. */
  }
}

export default function usePreferences(token) {
  const [state, set] = useState(() => ({ owner: '', lists: guestLists() }));
  const [error, fail] = useState('');
  const [version, refresh] = useState(0);
  const pending = useRef(false);
  const generation = useRef(0);
  const retry = useCallback(() => refresh((v) => v + 1), []);
  useEffect(() => {
    const epoch = ++generation.current;
    const controller = new AbortController();
    const config = { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal };
    const local = guestLists();
    fail('');
    pending.current = false;
    async function load(initial) {
      if (pending.current) return;
      const merge = initial && (local.saved.length || local.compare.length);
      pending.current = true;
      try {
        const { data } = merge
          ? await axios.post(path + '/merge', local, config)
          : await axios.get(path, config);
        if (epoch !== generation.current) return;
        set({ owner: token, lists: data });
        if (merge) store(empty);
        fail('');
      } catch {
        if (epoch === generation.current)
          fail(
            bi(
              'Chưa tải được xe đã lưu và danh sách so sánh.',
              'Could not load your saved cars or comparison list.',
            ),
          );
      } finally {
        if (epoch === generation.current) pending.current = false;
      }
    }
    const onFocus = () => load(false);
    if (token) {
      load(true);
      window.addEventListener('focus', onFocus);
    } else set({ owner: '', lists: local });
    return () => {
      generation.current = epoch + 1;
      controller.abort();
      window.removeEventListener('focus', onFocus);
    };
  }, [token, version]);

  const lists = state.owner === token ? state.lists : empty;
  async function toggle(list, productId) {
    if (pending.current || state.owner !== token) {
      fail(bi('Đang đồng bộ danh sách. Vui lòng thử lại sau giây lát.', 'Syncing. Try again in a moment.'));
      return;
    }
    const selected = !lists[list].includes(productId);
    if (selected && lists[list].length >= limits[list]) {
      fail(bi('Danh sách đã đạt giới hạn ', 'List limit reached ') + limits[list] + ' xe.');
      return;
    }
    fail('');
    if (!token) {
      const next = {
        ...lists,
        [list]: selected ? [...lists[list], productId] : lists[list].filter((id) => id !== productId),
      };
      store(next);
      set({ owner: '', lists: next });
      return;
    }
    const epoch = generation.current;
    pending.current = true;
    try {
      const { data } = await axios.patch(
        path,
        { list, productId, selected },
        { headers: { Authorization: 'Bearer ' + token } },
      );
      if (epoch === generation.current) {
        set({ owner: token, lists: data });
        fail('');
      }
    } catch (err) {
      if (epoch === generation.current)
        fail(
          err.response?.data?.message ||
            bi(
              'Chưa lưu được thay đổi. Hãy tải lại danh sách và thử lại.',
              'Failed to save changes. Refresh and try again.',
            ),
        );
    } finally {
      if (epoch === generation.current) pending.current = false;
    }
  }
  return {
    ...lists,
    error,
    retry,
    toggleSave: (id) => toggle('saved', id),
    toggleCompare: (id) => toggle('compare', id),
  };
}
