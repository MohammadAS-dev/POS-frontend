import { useEffect, useRef, useState } from 'react';

/**
 * Loads data for a page: const { data, error, reload } = useData(() => listSales(range), [range]).
 * data is null while loading. Answers that arrive after a newer request are ignored.
 */
export default function useData(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, error: null });
  const latest = useRef(0);

  const reload = async () => {
    latest.current += 1;
    const turn = latest.current;
    let next;
    try {
      next = { data: await fetcher(), error: null };
    } catch (error) {
      next = { data: null, error };
    }
    if (turn === latest.current) setState(next);
  };

  useEffect(() => {
    setState({ data: null, error: null });
    reload();
    return () => { latest.current += 1; };
  }, deps);

  return { ...state, reload };
}
