import React from 'react';
import { 
  Building2, 
  Target, 
  Eye, 
  HeartHandshake, 
  Award, 
  CheckCircle2, 
  History, 
  ShieldCheck 
} from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section id="nosotros" className="py-24 bg-dark-bg relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-electric/10 border border-electric/25 text-electric text-xs font-semibold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>Nuestra Identidad Corporativa</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Acerca de <span className="text-electric-400">KEYMOTORS</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-400">
            Nacimos con la convicción de revolucionar la industria de arrendamiento vehicular a través de tecnología, transparencia y servicio prémium genuino.
          </p>
        </div>

        {/* Quiénes Somos & Historia */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
            <div className="space-y-3">
              <h3 className="text-2xl font-bold text-white flex items-center gap-2.5">
                <History className="w-6 h-6 text-electric" />
                <span>Nuestra Historia y Quiénes Somos</span>
              </h3>
              <p>
                Fundada por un grupo de entusiastas del mundo automotriz y arquitectos de tecnología empresarial, <strong className="text-white">KEYMOTORS</strong> surgió ante la recurrente frustración de los usuarios con las arrendadoras convencionales: tarifas engañosas, contratos con letra pequeña y unidades descuidadas.
              </p>
              <p>
                Decidimos trazar un nuevo camino donde cada cliente recibe un trato prioritario, con una flotilla moderna, mantenimiento riguroso y total transparencia en cada contrato.
              </p>
            </div>

            <div className="p-5 rounded-2xl glass-card border-l-4 border-electric space-y-2">
              <h4 className="font-bold text-white text-base">Nuestro Compromiso Inquebrantable</h4>
              <p className="text-xs text-slate-300">
                Garantizamos vehículos en estado de revista, cero cargos ocultos al finalizar tu renta y asistencia técnica satelital activa en cada minuto de tu viaje.
              </p>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden glass-panel border border-white/10 shadow-glow">
              <img
                src="https://images.unsplash.com/photo-1549399542-7e3f8b79c341?q=80&w=1200&auto=format&fit=crop"
                alt="Flotilla Ejecutiva KEYMOTORS"
                className="w-full h-full object-cover"
              />
            </div>
            {/* Tarjeta flotante de estadística */}
            <div className="absolute -bottom-6 -left-6 glass-panel bg-navy-900/90 border border-electric/40 p-4 rounded-2xl shadow-2xl flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-electric flex items-center justify-center text-white font-black text-lg">
                100%
              </div>
              <div className="text-xs">
                <p className="font-bold text-white">Flotilla Asegurada</p>
                <p className="text-slate-400">Pólizas amplias y mantenimiento digital</p>
              </div>
            </div>
          </div>
        </div>

        {/* Misión, Visión y Valores */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Misión */}
          <div className="glass-card rounded-3xl p-8 border border-white/10 hover:border-electric/40 transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-electric/20 text-electric flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Nuestra Misión</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Proveer soluciones de movilidad seguras, elegantes y tecnológicamente avanzadas, superando las expectativas de nuestros clientes mediante procesos transparentes y un servicio cálido y eficiente.
            </p>
          </div>

          {/* Visión */}
          <div className="glass-card rounded-3xl p-8 border border-white/10 hover:border-electric/40 transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Nuestra Visión</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Consolidarnos como la plataforma inteligente de renta y movilidad ejecutiva de referencia en el país, reconocida por la excelencia de su flotilla, integridad de precios y experiencia digital de vanguardia.
            </p>
          </div>

          {/* Valores */}
          <div className="glass-card rounded-3xl p-8 border border-white/10 hover:border-electric/40 transition-all space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold text-white">Nuestros Valores</h3>
            <ul className="text-xs sm:text-sm text-slate-300 space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Transparencia:</strong> Cero costos ocultos ni letras pequeñas.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Puntualidad:</strong> Valoramos tu tiempo y tus compromisos.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Excelencia Mecánica:</strong> Unidades siempre impecables.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span><strong>Seguridad:</strong> Unidades revisadas mecánicamente y cobertura amplia.</span>
              </li>
            </ul>
          </div>

        </div>

      </div>
    </section>
  );
};

