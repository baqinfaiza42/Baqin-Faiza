import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { SeblakPlace } from '../types';

interface CompareContextValue {
  compareList: SeblakPlace[];
  toggleCompare: (place: SeblakPlace) => void;
  removeCompare: (id: number) => void;
  clearCompare: () => void;
  isInCompare: (id: number) => boolean;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareList, setCompareList] = useState<SeblakPlace[]>([]);

  const toggleCompare = useCallback((place: SeblakPlace) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === place.id);
      if (exists) {
        return prev.filter((p) => p.id !== place.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), place];
      }
      return [...prev, place];
    });
  }, []);

  const removeCompare = useCallback((id: number) => {
    setCompareList((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearCompare = useCallback(() => {
    setCompareList([]);
  }, []);

  const isInCompare = useCallback(
    (id: number) => compareList.some((p) => p.id === id),
    [compareList]
  );

  return (
    <CompareContext.Provider
      value={{ compareList, toggleCompare, removeCompare, clearCompare, isInCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used inside CompareProvider');
  }
  return ctx;
}
