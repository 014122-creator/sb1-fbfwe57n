import { Briefcase, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

type HeaderProps = {
  onNavigate: (page: string) => void;
  currentPage: string;
};

export default function Header({ onNavigate, currentPage }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, userType, employer, teenProfile, isAdmin, signOut } = useAuth();

  const displayName = userType === 'employer' ? employer?.company_name : teenProfile?.full_name;
  const isAdminUser = isAdmin || userType === 'admin';

  const handleSignOut = async () => {
    await signOut();
    onNavigate('home');
    setMobileMenuOpen(false);
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-2xl font-bold text-blue-600 hover:text-blue-700 transition-colors"
          >
            <Briefcase className="w-8 h-8" />
            <span>jobly</span>
          </button>

          <div className="hidden md:flex items-center gap-6">
            <button
              onClick={() => onNavigate('browse')}
              className={`font-medium transition-colors ${
                currentPage === 'browse' ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              Browse Jobs
            </button>
            <button
              onClick={() => onNavigate('about')}
              className={`font-medium transition-colors ${
                currentPage === 'about' ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'
              }`}
            >
              About
            </button>
            {user ? (
              <>
                <button
                  onClick={() => onNavigate('dashboard')}
                  className={`font-medium transition-colors ${
                    currentPage === 'dashboard' ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'
                  }`}
                >
                  {isAdminUser ? 'Admin Portal' : userType === 'teen' ? 'Dashboard' : 'My Jobs'}
                </button>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600">
                    {isAdminUser ? 'Admin' : displayName}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              </>
            ) : (
              <button
                onClick={() => onNavigate('login')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Sign In
              </button>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  onNavigate('browse');
                  setMobileMenuOpen(false);
                }}
                className="text-left px-2 py-2 text-gray-700 hover:text-blue-600 font-medium"
              >
                Browse Jobs
              </button>
              <button
                onClick={() => {
                  onNavigate('about');
                  setMobileMenuOpen(false);
                }}
                className="text-left px-2 py-2 text-gray-700 hover:text-blue-600 font-medium"
              >
                About
              </button>
              {user ? (
                <>
                  <button
                    onClick={() => {
                      onNavigate('dashboard');
                      setMobileMenuOpen(false);
                    }}
                    className="text-left px-2 py-2 text-gray-700 hover:text-blue-600 font-medium"
                  >
                    {isAdminUser ? 'Admin Portal' : userType === 'teen' ? 'Dashboard' : 'My Jobs'}
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="text-left px-2 py-2 text-gray-700 hover:text-blue-600 font-medium"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    onNavigate('login');
                    setMobileMenuOpen(false);
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
