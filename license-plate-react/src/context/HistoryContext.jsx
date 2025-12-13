// src/context/HistoryContext.jsx
import { createContext, useContext, useEffect, useState } from "react";

const HistoryContext = createContext(null);

const STORAGE_KEY = "plate_history_v1";

export function HistoryProvider({ children }) {
  const [entries, setEntries] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  const addEntry = (entry) => {
    // entry can come from backend (/analyze/image) or manual form
    const normalized = {
      id: entry.id ?? crypto.randomUUID(),
      plate: entry.plate,
      confidence: entry.confidence ?? null,
      source: entry.source ?? "manual",
      timestamp: entry.timestamp ?? new Date().toISOString(),
      plate_image_url: entry.plate_image_url ?? null,
      user_id: entry.user_id ?? null,
      user_name: entry.user_name ?? null,
      user_id_image_url: entry.user_id_image_url ?? null,
    };

    setEntries((prev) => [normalized, ...prev]);
  };

  const updateEntry = (id, updates) => {
    setEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, ...updates } : entry
      )
    );
  };

  const deleteEntry = (id) => {
    setEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  const clearHistory = () => setEntries([]);

  return (
    <HistoryContext.Provider
      value={{
        entries,
        addEntry,
        updateEntry,
        deleteEntry,
        clearHistory,
      }}
    >
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) {
    throw new Error("useHistory must be used inside HistoryProvider");
  }
  return ctx;
}

// Alias for components using the old name
export { useHistory as useHistoryStore };
