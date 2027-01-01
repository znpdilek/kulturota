import { useEffect, useState } from 'react';

// Değer `delay` ms boyunca değişmeyince günceller. Aramada her tuş vuruşunda
// istek atılmasını (ve dakikalık istek sınırına takılmayı) önler.
export const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
