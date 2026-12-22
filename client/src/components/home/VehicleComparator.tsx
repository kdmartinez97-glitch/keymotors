import React, { useState } from 'react';
import { 
  Scale, 
  X, 
  CheckCircle2, 
  Trash2, 
  Users, 
  Briefcase, 
  Cog 
} from 'lucide-react';
import { useVehicleStore } from '../../store/useVehicleStore';
import { useBookingStore } from '../../store/useBookingStore';

export const VehicleComparator: React.FC = () => {
  const { comparisonList, removeFromComparison, clearComparison } = useVehicleStore();
  const { selectVehicle } = useBookingStore();
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (comparisonList.length === 0) return null;

  const handleBookVehicle = (v: any) => {
    selectVehicle(v);
    setIsModalOpen(false);
    const cotizador = document.getElementById('cotizador');
    if (cotizador) {
      cotizador.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Barra flotante discreta cuando el cliente marca vehículos para comparar */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-2xl glass-panel rounded-2xl px-4 py-3 border border-electric/40 shadow-2xl flex items-center justify-between gap-3 animate-slide-up">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-electric/20 text-electric flex items-center justify-center flex-shrink-0">
            <Scale className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">
              Comparador ({comparisonList.length}/3 seleccionados)
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {comparisonList.map(v => v.modelo).join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-electric hover:bg-electric-glow text-white text-xs font-bold shadow-glow transition-all"
          >
            Ver Tabla
          </button>
          <button
            onClick={clearComparison}
            title="Limpiar comparador"
            className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Modal Comparativo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-3xl border border-white/15 w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <Scale className="w-5 h-5 text-electric" />
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-white">Comparativa de Vehículos</h3>
                  <p className="text-xs text-slate-400">Especificaciones y tarifas reales lado a lado</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[680px] rounded-2xl border border-white/10 overflow-hidden bg-navy-950/60">
                {/* Fila 1: Vehículos */}
                <div className="grid grid-cols-4 bg-navy-900/90 border-b border-white/10">
                  <div className="p-4 flex items-end text-xs text-slate-400 font-semibold uppercase tracking-wider">
                    Modelo
                  </div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-4 relative border-l border-white/10 flex flex-col justify-between">
                      <button
                        onClick={() => removeFromComparison(v.id)}
                        className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-navy-950/80 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                        title="Quitar"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="aspect-[16/10] rounded-xl overflow-hidden mb-3 bg-white">
                        <img src={v.imagenPrincipal} alt={v.modelo} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="text-[10px] text-electric font-semibold uppercase">{v.marca}</p>
                        <h4 className="text-sm font-bold text-white mb-1">{v.modelo} ({v.anio})</h4>
                        <p className="text-sm font-black text-white">12h $900 · 24h $1,200 <span className="text-[10px] font-normal text-slate-400">MXN</span></p>
                        <p className="text-[10px] text-amber-400 font-semibold">+ $100/h extra</p>
                      </div>
                      <button
                        onClick={() => handleBookVehicle(v)}
                        className="mt-3 w-full py-2 bg-electric hover:bg-electric-glow text-white text-xs font-bold rounded-lg transition-all"
                      >
                        Elegir este Auto
                      </button>
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={`empty-${i}`} className="p-4 border-l border-white/10 flex items-center justify-center text-xs text-slate-500 text-center">
                      Sin seleccionar
                    </div>
                  ))}
                </div>

                {/* Pasajeros */}
                <div className="grid grid-cols-4 border-b border-white/5 text-xs">
                  <div className="p-3.5 font-semibold text-slate-300 flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-electric" />
                    <span>Pasajeros</span>
                  </div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-3.5 border-l border-white/10 text-slate-200 font-semibold">
                      {v.capacidadPasajeros} pasajeros
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={i} className="p-3.5 border-l border-white/10 text-slate-600">—</div>
                  ))}
                </div>

                {/* Maletas */}
                <div className="grid grid-cols-4 border-b border-white/5 text-xs">
                  <div className="p-3.5 font-semibold text-slate-300 flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-electric" />
                    <span>Equipaje</span>
                  </div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-3.5 border-l border-white/10 text-slate-200">
                      {v.capacidadMaletas} maletas
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={i} className="p-3.5 border-l border-white/10 text-slate-600">—</div>
                  ))}
                </div>

                {/* Transmisión */}
                <div className="grid grid-cols-4 border-b border-white/5 text-xs">
                  <div className="p-3.5 font-semibold text-slate-300 flex items-center gap-2">
                    <Cog className="w-3.5 h-3.5 text-electric" />
                    <span>Transmisión</span>
                  </div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-3.5 border-l border-white/10 text-slate-200">
                      {v.transmision} · {v.combustible}
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={i} className="p-3.5 border-l border-white/10 text-slate-600">—</div>
                  ))}
                </div>

                {/* Depósito */}
                <div className="grid grid-cols-4 border-b border-white/5 text-xs">
                  <div className="p-3.5 font-semibold text-slate-300">Depósito garantía</div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-3.5 border-l border-white/10 text-amber-300 font-mono font-semibold">
                      ${v.depositoGarantia.toLocaleString()} MXN
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={i} className="p-3.5 border-l border-white/10 text-slate-600">—</div>
                  ))}
                </div>

                {/* Equipamiento */}
                <div className="grid grid-cols-4 text-xs">
                  <div className="p-3.5 font-semibold text-slate-300">Destacado</div>
                  {comparisonList.map((v) => (
                    <div key={v.id} className="p-3.5 border-l border-white/10 space-y-1">
                      {v.caracteristicas.slice(0, 3).map((c, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 text-slate-300 text-[11px]">
                          <CheckCircle2 className="w-3 h-3 text-electric mt-0.5 flex-shrink-0" />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                  {Array.from({ length: 3 - comparisonList.length }).map((_, i) => (
                    <div key={i} className="p-3.5 border-l border-white/10 text-slate-600">—</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

