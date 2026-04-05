import React from 'react';
import Dashboard from '@/components/Dashboard';

interface Props {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export default function Home({ darkMode, toggleDarkMode }: Props) {
  return <Dashboard darkMode={darkMode} toggleDarkMode={toggleDarkMode} />;
}
