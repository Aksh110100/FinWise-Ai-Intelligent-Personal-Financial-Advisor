import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../api/client';

export interface GoalContribution {
  id: string;
  amount: number;
  date: string;
  note?: string | null;
  name?: string;
}

export const useGoals = () => {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/goals');
      const json = res.data;

      if (json.success) {
        setGoals(json.data.items || []);
        setError(null);
      } else {
        setError(json.message || 'Failed to fetch goals');
      }
    } catch (e: any) {
      setError(e.message || 'Error fetching goals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  useEffect(() => {
    const handleSync = () => {
      fetchGoals();
    };
    window.addEventListener('goalAdded', handleSync);
    window.addEventListener('goalUpdated', handleSync);
    window.addEventListener('goalDeleted', handleSync);
    window.addEventListener('savingAdded', handleSync);
    window.addEventListener('savingUpdated', handleSync);
    window.addEventListener('savingDeleted', handleSync);
    return () => {
      window.removeEventListener('goalAdded', handleSync);
      window.removeEventListener('goalUpdated', handleSync);
      window.removeEventListener('goalDeleted', handleSync);
      window.removeEventListener('savingAdded', handleSync);
      window.removeEventListener('savingUpdated', handleSync);
      window.removeEventListener('savingDeleted', handleSync);
    };
  }, [fetchGoals]);

  const addGoal = async (data: any) => {
    const res = await apiClient.post('/goals', data);
    const json = res.data;
    if (json.success) {
      setGoals((prev) => [json.data, ...prev]);
      window.dispatchEvent(new Event('goalUpdated'));
      return json.data;
    }
    throw new Error(json.message || 'Failed to create goal');
  };

  const updateGoal = async (id: string, data: any) => {
    const res = await apiClient.patch(`/goals/${id}`, data);
    const json = res.data;
    if (json.success) {
      setGoals((prev) => prev.map((g) => (g.id === id ? json.data : g)));
      window.dispatchEvent(new Event('goalUpdated'));
      return json.data;
    }
    throw new Error(json.message || 'Failed to update goal');
  };

  const addContribution = async (
    id: string,
    payload: { amount: number; date?: string; note?: string }
  ) => {
    const res = await apiClient.post(`/goals/${id}/contributions`, payload);
    const json = res.data;
    if (json.success) {
      const updatedGoal = json.data?.goal || json.data;
      setGoals((prev) => prev.map((g) => (g.id === id ? updatedGoal : g)));
      window.dispatchEvent(new Event('goalUpdated'));
      window.dispatchEvent(new Event('savingAdded'));
      return updatedGoal;
    }
    throw new Error(json.message || 'Failed to add contribution');
  };

  const deleteGoal = async (id: string) => {
    const res = await apiClient.delete(`/goals/${id}`);
    const json = res.data;
    if (json.success) {
      setGoals((prev) => prev.filter((g) => g.id !== id));
      window.dispatchEvent(new Event('goalDeleted'));
      return true;
    }
    throw new Error(json.message || 'Failed to delete goal');
  };

  return {
    goals,
    loading,
    error,
    fetchGoals,
    addGoal,
    updateGoal,
    addContribution,
    deleteGoal,
  };
};
