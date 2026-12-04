/**
 * Shared date utilities for AI Advisor tools.
 * Uses UTC month boundaries to match DashboardService and Prisma UTC date storage.
 */

export function getCurrentMonthBounds() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1; // 1-12
  return getMonthBounds(month, year);
}

export function getMonthBounds(month: number, year: number) {
  return {
    start: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)),
  };
}
