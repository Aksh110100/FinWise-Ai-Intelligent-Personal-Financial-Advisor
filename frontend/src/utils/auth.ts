let inMemoryToken: string | null = null;

export interface StoredUser {
  id?: string;
  name?: string;
  email?: string;
  currency?: string;
  timezone?: string;
}

const USER_STORAGE_KEY = 'finwise_user';

export const setToken = (token: string | null) => {
  inMemoryToken = token;
};

export const getToken = () => {
  return inMemoryToken;
};

export const setStoredUser = (user: StoredUser | null) => {
  if (typeof window === 'undefined') return;
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
};

export const getStoredUser = (): StoredUser | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getTimeGreeting = (date: Date = new Date()): string => {
  const hour = date.getHours();
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
};

export const getPeriodHeaderLabels = (range: string = 'THIS_MONTH', now: Date = new Date()) => {
  if (range === 'LAST_MONTH') {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return {
      monthLabel: prev.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase(),
      badgeLabel: 'LAST MONTH',
    };
  }
  if (range === 'THIS_YEAR') {
    return {
      monthLabel: `${now.getFullYear()}`,
      badgeLabel: 'THIS YEAR',
    };
  }
  return {
    monthLabel: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase(),
    badgeLabel: 'THIS MONTH',
  };
};
