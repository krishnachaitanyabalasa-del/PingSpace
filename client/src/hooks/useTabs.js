import { useContext } from 'react';
import { TabContext } from '@/context/contexts';

export const useTabs = () => {
  const ctx = useContext(TabContext);
  if (!ctx) {
    throw new Error('useTabs must be used within a TabProvider');
  }
  return ctx;
};
