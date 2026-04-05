import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Home from './pages/Home';
import Predict from './pages/Predict';
import History from './pages/History';

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('darkMode') === 'true';
    }
    return false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<Home darkMode={darkMode} toggleDarkMode={() => setDarkMode(!darkMode)} />} />
            <Route path="/predict" element={<Predict darkMode={darkMode} toggleDarkMode={() => setDarkMode(!darkMode)} />} />
            <Route path="/history" element={<History darkMode={darkMode} toggleDarkMode={() => setDarkMode(!darkMode)} />} />
          </Routes>
        </div>
        <Toaster position="top-right" />
      </div>
    </BrowserRouter>
  );
}