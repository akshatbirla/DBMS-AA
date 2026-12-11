import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { getRoleLabel } from '../utils/format';

const PersonContext = createContext();

const STORAGE_KEY = 'eventsphere_current_user_id';

export function PersonProvider({ children }) {
  const [personas, setPersonas] = useState([]);
  const [currentPerson, setCurrentPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [appName, setAppName] = useState('EventSphere');
  const [taxPercent, setTaxPercent] = useState(0);

  const refreshAlertsCount = useCallback(async (userId) => {
    if (!userId) return;
    try {
      const res = await api.get('/alerts/my');
      setUnreadAlerts(res.data?.data?.unread_count || 0);
    } catch {
      setUnreadAlerts(0);
    }
  }, []);

  const loadPersonas = useCallback(async () => {
    try {
      setLoading(true);
      const [pRes, sRes] = await Promise.all([
        api.get('/users/personas'),
        api.get('/settings').catch(() => ({ data: { data: {} } })),
      ]);
      const list = pRes.data?.data || [];
      setPersonas(list);

      if (sRes.data?.data?.app_name) setAppName(sRes.data.data.app_name);
      if (sRes.data?.data?.tax_percent !== undefined) setTaxPercent(Number(sRes.data.data.tax_percent || 0));

      const savedId = localStorage.getItem(STORAGE_KEY);
      let chosen = list.find((u) => u.id === savedId);
      if (!chosen) {
        chosen = list.find((u) => u.role === 'admin') || list[0] || null;
      }
      if (chosen) {
        localStorage.setItem(STORAGE_KEY, chosen.id);
        setCurrentPerson(chosen);
        await refreshAlertsCount(chosen.id);
      }
    } catch {
      // Backend might not have DB connected yet; keep graceful state
    } finally {
      setLoading(false);
    }
  }, [refreshAlertsCount]);

  useEffect(() => {
    loadPersonas();
  }, [loadPersonas]);

  const switchPerson = useCallback(
    async (person, silent = false) => {
      if (!person) return;
      localStorage.setItem(STORAGE_KEY, person.id);
      setCurrentPerson(person);
      if (!silent) {
        toast.success(`Switched to ${person.name} (${getRoleLabel(person.role)})`);
      }
      await refreshAlertsCount(person.id);
    },
    [refreshAlertsCount]
  );

  const addPerson = useCallback(
    async (payload) => {
      const res = await api.post('/users', payload);
      const created = res.data.data;
      setPersonas((prev) => [...prev, created]);
      await switchPerson(created);
      return created;
    },
    [switchPerson]
  );

  return (
    <PersonContext.Provider
      value={{
        personas,
        currentPerson,
        loading,
        unreadAlerts,
        appName,
        taxPercent,
        setAppName,
        setTaxPercent,
        switchPerson,
        addPerson,
        loadPersonas,
        refreshAlertsCount: () => refreshAlertsCount(currentPerson?.id),
      }}
    >
      {children}
    </PersonContext.Provider>
  );
}

export function usePerson() {
  return useContext(PersonContext);
}
