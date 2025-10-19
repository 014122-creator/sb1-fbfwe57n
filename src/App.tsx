import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Header from './components/Header';
import LaunchBanner from './components/LaunchBanner';
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import AboutPage from './pages/AboutPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import TeenDashboardPage from './pages/TeenDashboardPage';
import AccountTypePage from './pages/AccountTypePage';
import AdminPortalPage from './pages/AdminPortalPage';
import AdminSignInPage from './pages/AdminSignInPage';

function AppContent() {
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedAccountType, setSelectedAccountType] = useState<'teen' | 'employer' | null>(null);
  const { userType, isAdmin, loading } = useAuth();

  const handleSelectAccountType = (type: 'teen' | 'employer') => {
    setSelectedAccountType(type);
    setCurrentPage('auth');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={setCurrentPage} />;
      case 'browse':
        return <BrowsePage />;
      case 'about':
        return <AboutPage />;
      case 'select-account':
        return <AccountTypePage onSelectType={handleSelectAccountType} onNavigate={setCurrentPage} />;
      case 'auth':
        return <AuthPage onNavigate={setCurrentPage} accountType={selectedAccountType || 'teen'} />;
      case 'login':
        return <AccountTypePage onSelectType={handleSelectAccountType} onNavigate={setCurrentPage} />;
      case 'admin-signin':
        return <AdminSignInPage onNavigate={setCurrentPage} />;
      case 'admin-access-portal':
        return <AdminPortalPage onNavigate={setCurrentPage} />;
      case 'dashboard':
        if (loading) {
          return (
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading your dashboard...</p>
              </div>
            </div>
          );
        }

        if (isAdmin || userType === 'admin') {
          return <AdminPortalPage onNavigate={setCurrentPage} />;
        } else if (userType === 'teen') {
          return <TeenDashboardPage onNavigate={setCurrentPage} />;
        } else if (userType === 'employer') {
          return <DashboardPage onNavigate={setCurrentPage} />;
        }

        return <AccountTypePage onSelectType={handleSelectAccountType} onNavigate={setCurrentPage} />;
      default:
        return <HomePage onNavigate={setCurrentPage} />;
    }
  };

  const showHeader = !['select-account', 'auth', 'admin-signin'].includes(currentPage);

  return (
    <div className="min-h-screen bg-gray-50">
      {showHeader && <LaunchBanner />}
      {showHeader && <Header onNavigate={setCurrentPage} currentPage={currentPage} />}
      {renderPage()}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
