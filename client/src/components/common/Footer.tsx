import React, { useState } from 'react';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  ShieldCheck, 
  ChevronRight, 
  Instagram, 
  Facebook, 
  Linkedin, 
  Twitter,
  X
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

type InfoModalType = 'empresa' | 'privacidad' | 'terminos' | 'politicas' | null;

export const Footer: React.FC = () => {
  const [infoModal, setInfoModal] = useState<InfoModalType>(null);

  const modalContent: Record<Exclude<InfoModalType, null>, { title: string; body: string[] }> = {
    empresa: {
      title: 'Sobre KEYMOTORS',
      body: [
        'KEYMOTORS nace con el compromiso de ofrecer renta de automóviles confiable, formal y sin letras chiquitas, tanto para traslados de negocio como para uso particular.',
        'Misión: Brindar soluciones de movilidad seguras, puntuales y transparentes con unidades Nissan en óptimas condiciones mecánicas.',
        'Visión: Consolidarnos como la opción de referencia en renta ejecutiva y familiar por trato honesto, tarifas claras y excelencia operativa.'
      ]
    },
    privacidad: {
      title: 'Aviso de Privacidad',
      body: [
        'Tus datos personales (nombre, teléfono, correo e identificación) se utilizan exclusivamente para gestionar reservaciones, contratos de arrendamiento y facturación.',
        'No compartimos ni vendemos tu información a terceros ajenos a la operación del servicio o cobertura de seguro.'
      ]
    },
    terminos: {
      title: 'Términos y Condiciones',
      body: [
        'El arrendatario debe ser mayor de 21 años, contar con licencia de conducir vigente e identificación oficial.',
        'Tarifas oficiales: 12 horas ($900 MXN), 24 horas ($1,200 MXN) y hora extra ($100 MXN). El vehículo se entrega con tanque lleno y debe devolverse igual y en las condiciones entregadas.'
      ]
    },
    politicas: {
      title: 'Políticas de Renta y Cancelación',
      body: [
        'Para proceder y confirmar cualquier reservación se requiere cubrir un anticipo del 50% de forma presencial en oficina. En caso de cancelar la renta, el anticipo no es reembolsable y se pierde en su totalidad.',
        'El depósito en garantía ($2,800 a $3,500 MXN según unidad) se libera íntegramente al concluir la renta sin adeudos ni daños.'
      ]
    }
  };
  return (
    <footer className="bg-navy-950 border-t border-white/10 text-slate-400 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          
          {/* Columna 1: Marca y Eslogan */}
          <div className="space-y-4">
            <BrandLogo size="lg" />

            <p className="text-sm text-slate-300 leading-relaxed font-medium italic">
              "No solo rentamos autos, creamos experiencias de movilidad."
            </p>

            <p className="text-xs text-slate-400 leading-relaxed">
              Soluciones formales de renta de vehículos con tarifas transparentes, unidades revisadas y atención personalizada.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <a href="#" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-electric hover:text-white flex items-center justify-center transition-all">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-electric hover:text-white flex items-center justify-center transition-all">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-electric hover:text-white flex items-center justify-center transition-all">
                <Linkedin className="w-4 h-4" />
              </a>
              <a href="#" className="w-9 h-9 rounded-xl bg-white/5 hover:bg-electric hover:text-white flex items-center justify-center transition-all">
                <Twitter className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Columna 2: Enlaces Rápidos */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 border-l-2 border-electric pl-3">
              Navegación Rápida
            </h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { name: 'Nuestra Flotilla', href: '#flotilla' },
                { name: 'Cotizador en Línea', href: '#cotizador' },
                { name: 'Servicios de Renta', href: '#servicios' },
                { name: 'Opiniones de Clientes', href: '#testimonios' },
                { name: 'Preguntas Frecuentes', href: '#faq' },
                { name: 'Contacto Directo', href: '#contacto' },
              ].map((item) => (
                <li key={item.name}>
                  <a 
                    href={item.href}
                    className="flex items-center gap-1.5 hover:text-white hover:translate-x-1 transition-all"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-electric" />
                    <span>{item.name}</span>
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => setInfoModal('empresa')}
                  className="flex items-center gap-1.5 hover:text-white hover:translate-x-1 transition-all"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-electric" />
                  <span>Sobre KEYMOTORS</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Columna 3: Servicios Destacados */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 border-l-2 border-electric pl-3">
              Servicios de Movilidad
            </h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-electric mt-1.5 flex-shrink-0"></div>
                <div>
                  <strong className="text-slate-200 block text-sm">Renta por Día / Semana / Mes</strong>
                  Planes flexibles con tarifas preferenciales.
                </div>
              </li>
            </ul>
          </div>

          {/* Columna 4: Contacto & Sucursales */}
          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 border-l-2 border-electric pl-3">
              Atención Central
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-electric flex-shrink-0 mt-0.5" />
                <span>Grupo Keysistem, 42950, Centro, 42950 Tlaxcoapan, Hgo.</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-electric flex-shrink-0" />
                <span>+52 1 773 104 6414</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-electric flex-shrink-0" />
                <span>contacto@keymotors.mx</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-electric flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium">Lunes a Domingo</p>
                  <p className="text-xs text-slate-400">Atención 24/7 en Aeropuerto y Emergencias</p>
                </div>
              </li>
            </ul>

            <div className="mt-4 p-3 rounded-xl bg-electric/10 border border-electric/20 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-electric flex-shrink-0" />
              <p className="text-[11px] text-slate-300">
                Póliza de seguro integral con asistencia vial satelital incluida en cada contrato.
              </p>
            </div>
          </div>

        </div>

        {/* Separador inferior & Políticas legales */}
        <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} KEYMOTORS Technologies Inc. Todos los derechos reservados.</p>
          
          <div className="flex flex-wrap items-center gap-6">
            <button type="button" onClick={() => setInfoModal('empresa')} className="hover:text-white transition-colors">Sobre KEYMOTORS</button>
            <button type="button" onClick={() => setInfoModal('privacidad')} className="hover:text-white transition-colors">Aviso de Privacidad</button>
            <button type="button" onClick={() => setInfoModal('terminos')} className="hover:text-white transition-colors">Términos y Condiciones</button>
            <button type="button" onClick={() => setInfoModal('politicas')} className="hover:text-white transition-colors">Políticas de Renta y Cancelación</button>
          </div>
        </div>
      </div>

      {infoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-3xl border border-white/15 w-full max-w-lg p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">{modalContent[infoModal].title}</h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
              {modalContent[infoModal].body.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-5 py-2 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-bold"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

