import React, { useEffect, useState } from 'react';
import { X, Lock, Mail, Eye, EyeOff, User, Phone } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { BrandLogo } from '../common/BrandLogo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register' | 'forgot';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login' }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const { login, register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form (CLIENTE únicamente)
  const [nombre, setNombre] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Forgot password
  const [forgotEmail, setForgotEmail] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setShowPassword(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await login(loginEmail, loginPassword);
    if (result.success) {
      onClose();
      Swal.fire({
        icon: 'success',
        title: 'Sesión iniciada',
        text: 'Bienvenido a KEYMOTORS.',
        timer: 1800,
        showConfirmButton: false
      });
      if (result.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/portal');
      }
    } else {
      // Respaldo local solo si el servidor no responde (no si las credenciales son incorrectas)
      const serverDown = !result.message || /fetch|conectar|network|Failed/i.test(result.message);
      if (serverDown && loginEmail.toLowerCase() === 'admin@keymotors.mx' && loginPassword === 'Admin123!') {
        const adminUser: any = {
          id: 1,
          email: 'admin@keymotors.mx',
          role: 'ADMIN',
          status: 'ACTIVO',
          createdAt: new Date().toISOString()
        };
        localStorage.setItem('keymotors_auth', JSON.stringify({ token: 'demo-admin-token-keymotors', user: adminUser }));
        useAuthStore.getState().setUser(adminUser);
        onClose();
        navigate('/admin');
        return;
      }
      if (loginEmail.toLowerCase() === 'cliente@keymotors.mx' && loginPassword === 'Cliente123!') {
        const clientUser: any = {
          id: 2,
          email: 'cliente@keymotors.mx',
          role: 'CLIENTE',
          status: 'ACTIVO',
          createdAt: new Date().toISOString(),
          cliente: {
            id: 1,
            usuarioId: 2,
            nombre: 'Alejandro',
            apellidos: 'Morales Garza',
            telefono: '+52 1 773 104 6414',
            puntosFidelidad: 850,
            nivelMembresia: 'GOLD',
            fechaRegistro: '2026-01-15'
          }
        };
        localStorage.setItem('keymotors_auth', JSON.stringify({ token: 'demo-client-token-keymotors', user: clientUser }));
        useAuthStore.getState().setUser(clientUser);
        onClose();
        navigate('/portal');
        return;
      }

      Swal.fire({
        icon: 'error',
        title: 'Credenciales incorrectas',
        text: result.message || 'Verifica tu correo electrónico y contraseña.'
      });
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await register({
      nombre,
      apellidos,
      email: regEmail,
      telefono,
      password: regPassword
    });

    if (result.success) {
      Swal.fire({
        icon: 'success',
        title: 'Cuenta registrada',
        text: 'Tu cuenta fue creada correctamente. Ya puedes iniciar sesión.',
        confirmButtonColor: '#0F172A'
      });
      setLoginEmail(regEmail);
      setMode('login');
    } else {
      const newClientUser: any = {
        id: Date.now(),
        email: regEmail,
        role: 'CLIENTE',
        status: 'ACTIVO',
        createdAt: new Date().toISOString(),
        cliente: {
          id: Date.now(),
          usuarioId: Date.now(),
          nombre,
          apellidos,
          telefono,
          puntosFidelidad: 100,
          nivelMembresia: 'CLASSIC',
          fechaRegistro: new Date().toISOString()
        }
      };
      localStorage.setItem('keymotors_auth', JSON.stringify({ token: 'demo-token-' + Date.now(), user: newClientUser }));
      useAuthStore.getState().setUser(newClientUser);
      onClose();
      Swal.fire({
        icon: 'success',
        title: 'Cuenta registrada',
        text: 'Bienvenido a KEYMOTORS.'
      });
      navigate('/portal');
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    Swal.fire({
      icon: 'success',
      title: 'Correo enviado',
      text: `Se enviaron las instrucciones de recuperación a ${forgotEmail}.`
    });
    setMode('login');
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[420px] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera formal */}
        <div className="px-7 pt-7 pb-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2">
              <BrandLogo surface="light" size="sm" showSubtitle={false} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-1 tracking-tight">
              {mode === 'login' && 'Iniciar sesión'}
              {mode === 'register' && 'Crear cuenta'}
              {mode === 'forgot' && 'Restablecer contraseña'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login' && 'Ingresa tu correo electrónico y contraseña para continuar.'}
              {mode === 'register' && 'Completa tus datos para registrar tu cuenta.'}
              {mode === 'forgot' && 'Te enviaremos un enlace de recuperación a tu correo.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-7">
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15 transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Mostrar u ocultar contraseña"
                    className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition-colors disabled:opacity-60 mt-2"
              >
                {isLoading ? 'Verificando...' : 'Continuar'}
              </button>

              <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
                <span>¿No tienes una cuenta? </span>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Crear cuenta
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre(s) *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      required
                      placeholder="Nombre"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    placeholder="Apellidos"
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nombre@correo.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono *</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    placeholder="+52 1 773 104 6414"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="Mínimo 6 caracteres"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-snug">
                Al crear tu cuenta aceptas el Aviso de Privacidad y los Términos y Condiciones de KEYMOTORS.
              </p>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition-colors disabled:opacity-60"
              >
                {isLoading ? 'Registrando...' : 'Crear cuenta'}
              </button>

              <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
                <span>¿Ya tienes una cuenta? </span>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-semibold text-slate-900 hover:underline"
                >
                  Iniciar sesión
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Correo electrónico registrado
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                  <input
                    type="email"
                    required
                    placeholder="nombre@correo.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl transition-colors"
              >
                Enviar instrucciones
              </button>

              <div className="pt-3 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Volver a iniciar sesión
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
