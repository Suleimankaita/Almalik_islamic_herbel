const STORAGE_KEY = 'almalik-include-expenses-in-sales-overview';

export const readIncludeExpensesInSalesOverview = (): boolean => {
  if (typeof window === 'undefined') return true;

  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'false';
  } catch (error) {
    console.error('Unable to read the sales overview expense preference.', error);
    return true;
  }
};

export const saveIncludeExpensesInSalesOverview = (includeExpenses: boolean): void => {
  window.localStorage.setItem(STORAGE_KEY, String(includeExpenses));
};
