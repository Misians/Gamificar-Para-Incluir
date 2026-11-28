import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

import Header from './components/Header';
import Footer from './components/Footer';
import AccessibilityControls from './components/AccessibilityControls';
import CourseCatalog from './components/CourseCatalog';
import ContactForm from './components/ContactForm';
import GameDetails from './components/GameDetails';

import AdminPanel from './pages/adminPanel';
import Login from './pages/Login';
import RegisterHidden from './pages/RegisterHidden';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { useGames } from './hooks/useGames';

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedGameId, setSelectedGameId] = useState<string>('eduedu');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [fontSizeScale, setFontSizeScale] = useState<number>(() => {
    const saved = localStorage.getItem('fontSizeScale');
    const parsed = saved ? parseFloat(saved) : 1;
    return !Number.isNaN(parsed) && parsed >= 0.85 && parsed <= 1.5 ? parsed : 1;
  });
  const [highContrast, setHighContrast] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('darkMode') === 'true');

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSizeScale * 100}%`;
    localStorage.setItem('fontSizeScale', String(fontSizeScale));
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [fontSizeScale]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  const { games } = useGames();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  const handleSetCurrentPage = (page: string) => {
    if (page === 'catalog') navigate('/');
    else if (page === 'contact') navigate('/contact');
    else if (page === 'admin') navigate('/admin');
  };

  const handleSelectGame = (gameId: string) => {
    setSelectedGameId(gameId);
    navigate(`/game/${gameId}`);
  };

  const isLoginPage = location.pathname === '/login';
  const isHiddenRegisterPage = location.pathname === '/cadastro-secreto-admin-2026';
  const hideChrome = isLoginPage || isHiddenRegisterPage;

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-all duration-300 ${
        highContrast
          ? darkMode
            ? 'bg-black text-white selection:bg-[#ff8c00] selection:text-black'
            : 'bg-white text-black selection:bg-black selection:text-white'
          : 'bg-[#fbf9f8] text-[#1b1c1c] dark:bg-[#121214] dark:text-[#f3f2f0] selection:bg-[#ffdcc3] selection:text-[#2f1500]'
      }`}
      id="inclusive-app-root"
    >
      {!hideChrome && (
        <Header
          currentPage={location.pathname === '/' ? 'catalog' : (location.pathname.replace('/', '') as any)}
          setCurrentPage={handleSetCurrentPage}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSetGameId={handleSelectGame}
        />
      )}

      {!hideChrome && (
        <div className="fixed bottom-6 left-6 z-50 flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => navigate(location.pathname === '/admin' ? '/' : '/admin')}
            className={`px-4 py-2 rounded-full font-bold shadow-lg transition-all ${
              highContrast ? 'bg-[#ff8c00] text-black' : 'bg-[#1b1c1c] text-white hover:bg-[#ff8c00]'
            }`}
          >
            {location.pathname === '/admin' ? '← Voltar ao Site' : '⚙️ Admin'}
          </button>

          <AccessibilityControls
            fontSizeScale={fontSizeScale}
            setFontSizeScale={setFontSizeScale}
            highContrast={highContrast}
            setHighContrast={setHighContrast}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />
        </div>
      )}

      <main className="flex-1 w-full" id="main-content-flow">
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route
              path="/"
              element={
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
                  <CourseCatalog
                    onSelectGame={handleSelectGame}
                    setCurrentPage={handleSetCurrentPage}
                    searchQuery={searchQuery}
                    games={games}
                  />
                </motion.div>
              }
            />

            <Route
              path="/game/:id"
              element={
                <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }}>
                  <GameDetails
                    gameId={selectedGameId}
                    onBack={() => navigate('/')}
                    games={games}
                  />
                </motion.div>
              }
            />

            <Route
              path="/contact"
              element={
                <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
                  <ContactForm />
                </motion.div>
              }
            />

            <Route
              path="/login"
              element={
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Login />
                </motion.div>
              }
            />

            <Route
              path="/cadastro-secreto-admin-2026"
              element={
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <RegisterHidden />
                </motion.div>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
                    <AdminPanel />
                  </motion.div>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </main>

      {!hideChrome && <Footer setCurrentPage={handleSetCurrentPage} />}
    </div>
  );
}

export default function App() {
  const routerBase = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  return (
    <AuthProvider>
      <BrowserRouter basename={routerBase}>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}
