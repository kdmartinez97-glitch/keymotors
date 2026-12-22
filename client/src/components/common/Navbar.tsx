import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Menu, 
  X, 
  LogOut, 
  ShieldCheck, 
  LayoutDashboard
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onOpenAuthModal?: (mode: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuthModal }) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { user, isAuthenticated, logout } = useAuthStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Flotilla', href: '#flotilla' },
    { name: 'Cotizador', href: '#cotizador' },
    { name: 'Servicios', href: '#servicios' },
    { name: 'Preguntas', href: '#faq' },
    { name: 'Contacto', href: '#contacto' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const el = document.querySelector(href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        setMobileMenuOpen(false);
      }
    } else {
      navigate('/' + href);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled ? 'glass-nav shadow-premium py-2.5' : 'bg-transparent py-4'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Logo KEYMOTORS */}
          <Link to="/" aria-label="Inicio KEYMOTORS">
            <BrandLogo />
          </Link>

          {/* Menú Desktop */}
          <nav className="hidden lg:flex items-center gap-2">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="relative px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Acciones de usuario y autenticación */}
          <div className="hidden sm:flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {user?.role === 'ADMIN' ? (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white text-sm font-semibold rounded-xl shadow-lg transition-all"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Panel Admin</span>
                  </Link>
                ) : (
                  <Link
                    to="/portal"
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-electric-600 to-electric hover:from-electric hover:to-electric-glow text-white text-sm font-semibold rounded-xl shadow-glow transition-all"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Mi Portal</span>
                  </Link>
                )}

                <button
                  onClick={logout}
                  title="Cerrar Sesión"
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuthModal ? onOpenAuthModal('login') : navigate('/login')}
                  className="px-4 py-2 text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/5 rounded-xl border border-white/10 transition-all"
                >
                  Iniciar Sesión
                </button>
                <button
                  onClick={() => onOpenAuthModal ? onOpenAuthModal('register') : navigate('/registro')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-electric-600 to-electric hover:from-electric hover:to-electric-glow rounded-xl shadow-glow transition-all"
                >
                  Registrarse
                </button>
              </div>
            )}
          </div>

          {/* Botón menú móvil */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Menú desplegable Móvil */}
      {mobileMenuOpen && (
        <div className="lg:hidden glass-panel border-b border-white/10 px-4 pt-4 pb-6 mt-3 space-y-3 animate-slide-up">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 font-medium text-sm"
              >
                <span>{link.name}</span>
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                {user?.role === 'ADMIN' ? (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-2.5 bg-amber-600 text-white text-sm font-semibold rounded-xl"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Panel Administrativo
                  </Link>
                ) : (
                  <Link
                    to="/portal"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-2.5 bg-electric text-white text-sm font-semibold rounded-xl"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Mi Portal de Cliente
                  </Link>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2 text-rose-400 hover:bg-rose-500/10 rounded-xl text-sm font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar Sesión
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (onOpenAuthModal) onOpenAuthModal('login');
                    else navigate('/login');
                  }}
                  className="py-2.5 text-center text-sm font-semibold text-slate-200 border border-white/10 rounded-xl"
                >
                  Iniciar Sesión
                </button>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (onOpenAuthModal) onOpenAuthModal('register');
                    else navigate('/registro');
                  }}
                  className="py-2.5 text-center text-sm font-semibold text-white bg-electric rounded-xl shadow-glow"
                >
                  Registrarse
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

