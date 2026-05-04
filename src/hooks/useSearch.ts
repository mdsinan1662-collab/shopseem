'use client';
import { useState, useEffect } from 'react';
import { useDebounce } from './useDebounce';

export function useSearch(initialQuery = '') {
  const [query,       setQuery]       = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading,     setLoading]     = useState(false);
  const debouncedQuery = useDebounce(query, 250);

  useEffect(() => {
    if (debouncedQuery.length < 2) { setSuggestions([]); return; }
    setLoading(true);
    fetch(`/api/search?type=autocomplete&q=${encodeURIComponent(debouncedQuery)}&limit=6`)
      .then(r => r.json())
      .then(d => { setSuggestions(d.data ?? []); setLoading(false); })
      .catch(() => { setSuggestions([]); setLoading(false); });
  }, [debouncedQuery]);

  return { query, setQuery, suggestions, loading };
}
