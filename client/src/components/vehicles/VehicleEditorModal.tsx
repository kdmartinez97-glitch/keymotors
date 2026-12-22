import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Upload,
  ImagePlus,
  Star,
  Trash2,
  Save,
  Car,
  Image as ImageIcon,
  ListChecks,
  Plus,
  CheckCircle2,
  ShieldCheck,
  Gauge,
  DollarSign,
} from 'lucide-react';
import { Vehicle, VehicleStatus } from '../../types';
import { useVehicleStore } from '../../store/useVehicleStore';
import Swal from 'sweetalert2';

interface VehicleEditorModalProps {
  isOpen: boolean;
  vehicle: Vehicle | null;
  onClose: () => void;
}

type EditorTab = 'general' | 'fotos' | 'detalles';

const INPUT_CLS =
  'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs sm:text-[13px] placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all';

export const VehicleEditorModal: React.FC<VehicleEditorModalProps> = ({
  isOpen,
  vehicle,
  onClose,
}) => {
  const { updateVehicle, addVehicle, uploadVehiclePhotos } = useVehicleStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<EditorTab>('general');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  // Campos del formulario
  const [marca, setMarca] = useState('Nissan');
  const [modelo, setModelo] = useState('');
  const [anio, setAnio] = useState(2025);
  const [placas, setPlacas] = useState('');
  const [vin, setVin] = useState('');
  const [estado, setEstado] = useState<VehicleStatus>('DISPONIBLE');
  const [kilometraje, setKilometraje] = useState(0);
  const [precio12Horas, setPrecio12Horas] = useState(900);
  const [precioPorDia, setPrecioPorDia] = useState(1200);
  const [precioHoraExtra, setPrecioHoraExtra] = useState(100);
  const [depositoGarantia, setDepositoGarantia] = useState(3000);
  const [transmision, setTransmision] = useState<'AUTOMATICA' | 'MANUAL'>('AUTOMATICA');
  const [combustible, setCombustible] = useState<'GASOLINA' | 'DIESEL' | 'HIBRIDO' | 'ELECTRICO'>('GASOLINA');
  const [capacidadPasajeros, setCapacidadPasajeros] = useState(5);
  const [capacidadMaletas, setCapacidadMaletas] = useState(3);
  const [polizaSeguro, setPolizaSeguro] = useState('');
  const [seguroVigencia, setSeguroVigencia] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [imagenPrincipal, setImagenPrincipal] = useState('/cars/versa-negro.jpg');
  const [imagenes, setImagenes] = useState<string[]>([]);
  const [caracteristicas, setCaracteristicas] = useState<string[]>([]);
  const [equipamiento, setEquipamiento] = useState<string[]>([]);
  const [newCaracteristica, setNewCaracteristica] = useState('');
  const [newEquipamiento, setNewEquipamiento] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('general');
    setNewPhotoUrl('');
    setNewCaracteristica('');
    setNewEquipamiento('');

    if (vehicle) {
      setMarca(vehicle.marca);
      setModelo(vehicle.modelo);
      setAnio(vehicle.anio);
      setPlacas(vehicle.placas);
      setVin(vehicle.vin);
      setEstado(vehicle.estado);
      setKilometraje(vehicle.kilometraje);
      setPrecio12Horas(vehicle.precio12Horas ?? 900);
      setPrecioPorDia(vehicle.precioPorDia ?? 1200);
      setPrecioHoraExtra(vehicle.precioHoraExtra ?? 100);
      setDepositoGarantia(vehicle.depositoGarantia);
      setTransmision(vehicle.transmision);
      setCombustible(vehicle.combustible);
      setCapacidadPasajeros(vehicle.capacidadPasajeros);
      setCapacidadMaletas(vehicle.capacidadMaletas);
      setPolizaSeguro(vehicle.polizaSeguro || '');
      setSeguroVigencia(vehicle.seguroVigencia || '');
      setObservaciones(vehicle.observaciones || '');
      const photos = vehicle.imagenes && vehicle.imagenes.length > 0
        ? vehicle.imagenes
        : [vehicle.imagenPrincipal];
      setImagenPrincipal(vehicle.imagenPrincipal || photos[0] || '/cars/versa-negro.jpg');
      setImagenes(photos);
      setCaracteristicas(vehicle.caracteristicas || []);
      setEquipamiento(vehicle.equipamiento || []);
    } else {
      setMarca('Nissan');
      setModelo('');
      setAnio(2025);
      setPlacas('');
      setVin('');
      setEstado('DISPONIBLE');
      setKilometraje(0);
      setPrecio12Horas(900);
      setPrecioPorDia(1200);
      setPrecioHoraExtra(100);
      setDepositoGarantia(3000);
      setTransmision('AUTOMATICA');
      setCombustible('GASOLINA');
      setCapacidadPasajeros(5);
      setCapacidadMaletas(3);
      setPolizaSeguro('');
      setSeguroVigencia('2027-12-31');
      setObservaciones('');
      setImagenPrincipal('/cars/versa-negro.jpg');
      setImagenes(['/cars/versa-negro.jpg']);
      setCaracteristicas(['Aire acondicionado', 'Motor 1.6L de alto rendimiento']);
      setEquipamiento(['Bolsas de aire frontales', 'Frenos ABS']);
    }
  }, [isOpen, vehicle]);

  if (!isOpen) return null;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsUploading(true);
    try {
      const uploaded = await uploadVehiclePhotos(e.target.files);
      if (uploaded.length > 0) {
        setImagenes((prev) => {
          const next = [...prev, ...uploaded];
          if (!imagenPrincipal || !next.includes(imagenPrincipal)) {
            setImagenPrincipal(uploaded[0]);
          }
          return next;
        });
      }
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    setImagenes((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    if (!imagenPrincipal) {
      setImagenPrincipal(trimmed);
    }
    setNewPhotoUrl('');
  };

  const handleRemovePhoto = (photoToRemove: string) => {
    if (imagenes.length <= 1) {
      Swal.fire({
        icon: 'info',
        title: 'Foto requerida',
        text: 'El vehículo debe conservar al menos una fotografía.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }
    const nextPhotos = imagenes.filter((img) => img !== photoToRemove);
    setImagenes(nextPhotos);
    if (imagenPrincipal === photoToRemove && nextPhotos.length > 0) {
      setImagenPrincipal(nextPhotos[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marca.trim() || !modelo.trim() || !placas.trim() || !vin.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Completa marca, modelo, placas y VIN antes de guardar.',
        background: '#FFFFFF',
        color: '#0F172A',
      });
      return;
    }

    setIsSaving(true);
    const cleanedCaracteristicas = caracteristicas.map((item) => item.trim()).filter(Boolean);
    const cleanedEquipamiento = equipamiento.map((item) => item.trim()).filter(Boolean);

    const finalPhotos = imagenes.length > 0 ? imagenes : [imagenPrincipal];
    const finalMainPhoto = finalPhotos.includes(imagenPrincipal) ? imagenPrincipal : finalPhotos[0];

    const payload: Omit<Vehicle, 'id'> = {
      marca: marca.trim(),
      modelo: modelo.trim(),
      anio: Number(anio) || 2025,
      placas: placas.trim().toUpperCase(),
      vin: vin.trim().toUpperCase(),
      categoriaId: vehicle?.categoriaId || 1,
      kilometraje: Math.max(0, Number(kilometraje) || 0),
      transmision,
      combustible,
      capacidadPasajeros: Number(capacidadPasajeros) || 5,
      capacidadMaletas: Number(capacidadMaletas) || 3,
      precio12Horas: Math.max(0, Number(precio12Horas) || 0),
      precioPorDia: Math.max(0, Number(precioPorDia) || 0),
      precioHoraExtra: Math.max(0, Number(precioHoraExtra) || 0),
      depositoGarantia: Math.max(0, Number(depositoGarantia) || 0),
      estado,
      permiteConChofer: false,
      permiteSinChofer: true,
      imagenPrincipal: finalMainPhoto,
      imagenes: finalPhotos,
      caracteristicas: cleanedCaracteristicas,
      equipamiento: cleanedEquipamiento,
      seguroVigencia: seguroVigencia.trim(),
      polizaSeguro: polizaSeguro.trim(),
      observaciones: observaciones.trim(),
    };

    try {
      const res = vehicle
        ? await updateVehicle(vehicle.id, payload)
        : await addVehicle(payload);

      if (res.success) {
        onClose();
        Swal.fire({
          icon: 'success',
          title: vehicle ? 'Unidad y tarifas actualizadas' : 'Vehículo registrado',
          text: res.message,
          timer: 1900,
          showConfirmButton: false,
          background: '#FFFFFF',
          color: '#0F172A',
        });
      }
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="portal-light fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Ejecutiva */}
        <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-11 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
              {imagenPrincipal ? (
                <img
                  src={imagenPrincipal}
                  alt={modelo || 'Unidad'}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Car className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                  {vehicle ? 'Editar unidad' : 'Nueva unidad'}
                </span>
                {placas && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[10px] font-bold">
                    {placas.toUpperCase()}
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight truncate mt-0.5">
                {vehicle ? `${marca} ${modelo} (${anio})` : 'Registrar vehículo en flotilla'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barra de pestañas */}
        <div className="px-6 py-2.5 border-b border-slate-200 flex flex-wrap gap-2 bg-slate-50 shrink-0">
          {[
            { id: 'general' as const, label: 'Información y Tarifas', icon: Car },
            { id: 'fotos' as const, label: `Fotos (${imagenes.length})`, icon: ImageIcon },
            { id: 'detalles' as const, label: 'Características y Equipo', icon: ListChecks },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Formulario con min-h-0 para evitar recorte superior */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto bg-slate-50/70 p-5 sm:p-6 space-y-4 text-xs">
            {/* TAB 1: INFORMACIÓN GENERAL Y TARIFAS */}
            {activeTab === 'general' && (
              <>
                {/* Bloque 1: Identificación de la Unidad */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                        Identificación de la Unidad
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Datos principales para catálogo, contratos y hoja de inspección.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Marca *</label>
                      <input
                        type="text"
                        required
                        value={marca}
                        onChange={(e) => setMarca(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Modelo *</label>
                      <input
                        type="text"
                        required
                        value={modelo}
                        onChange={(e) => setModelo(e.target.value)}
                        placeholder="Ej. Versa Exclusive (Negro)"
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Año *</label>
                      <input
                        type="number"
                        required
                        min={1995}
                        max={2030}
                        value={anio}
                        onChange={(e) => setAnio(Number(e.target.value))}
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Placas *</label>
                      <input
                        type="text"
                        required
                        value={placas}
                        onChange={(e) => setPlacas(e.target.value)}
                        className={`${INPUT_CLS} font-mono uppercase`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">VIN / Número de Serie *</label>
                      <input
                        type="text"
                        required
                        value={vin}
                        onChange={(e) => setVin(e.target.value)}
                        className={`${INPUT_CLS} font-mono uppercase`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Estado Operativo</label>
                      <select
                        value={estado}
                        onChange={(e) => setEstado(e.target.value as VehicleStatus)}
                        className={INPUT_CLS}
                      >
                        <option value="DISPONIBLE">Disponible</option>
                        <option value="RESERVADO">Reservado</option>
                        <option value="EN_USO">En renta</option>
                        <option value="MANTENIMIENTO">En mantenimiento</option>
                        <option value="FUERA_SERVICIO">Fuera de servicio</option>
                      </select>
                    </div>
                  </div>
                </section>

                {/* Bloque 2: Tarifas de Renta y Horas Extra */}
                <section className="bg-white border border-blue-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                          Tarifas de Renta y Horas Extra
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Al guardar, estos precios se aplican automáticamente en catálogo, cotizador y contratos.
                        </p>
                      </div>
                    </div>
                    <DollarSign className="w-4 h-4 text-blue-600" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Tarifa 12 Horas *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">$</span>
                        <input
                          type="number"
                          required
                          min={0}
                          step="1"
                          value={precio12Horas}
                          onChange={(e) => setPrecio12Horas(Number(e.target.value))}
                          className={`${INPUT_CLS} font-mono font-bold pl-7 pr-12`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 pointer-events-none">MXN</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Tarifa 24 Horas *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">$</span>
                        <input
                          type="number"
                          required
                          min={0}
                          step="1"
                          value={precioPorDia}
                          onChange={(e) => setPrecioPorDia(Number(e.target.value))}
                          className={`${INPUT_CLS} font-mono font-bold pl-7 pr-12`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 pointer-events-none">MXN</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-amber-800 font-semibold mb-1.5">
                        Hora Extra *
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-600 font-bold pointer-events-none">$</span>
                        <input
                          type="number"
                          required
                          min={0}
                          step="1"
                          value={precioHoraExtra}
                          onChange={(e) => setPrecioHoraExtra(Number(e.target.value))}
                          className={`${INPUT_CLS} font-mono font-bold pl-7 pr-12 border-amber-300 bg-amber-50/30`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-amber-700 pointer-events-none">MXN</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">
                        Depósito en Garantía
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold pointer-events-none">$</span>
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={depositoGarantia}
                          onChange={(e) => setDepositoGarantia(Number(e.target.value))}
                          className={`${INPUT_CLS} font-mono pl-7 pr-12`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 pointer-events-none">MXN</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">Resumen tarifario actual:</span>
                    <span className="font-mono font-bold">
                      12h ${Number(precio12Horas || 0).toLocaleString('es-MX')} · 24h ${Number(precioPorDia || 0).toLocaleString('es-MX')} · Hora extra +${Number(precioHoraExtra || 0).toLocaleString('es-MX')} · Depósito ${Number(depositoGarantia || 0).toLocaleString('es-MX')} MXN
                    </span>
                  </div>
                </section>

                {/* Bloque 3: Especificaciones Técnicas y Seguro */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                        Especificaciones Técnicas y Seguro
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Información operativa, capacidad, kilometraje y cobertura vigente.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Kilometraje</label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          value={kilometraje}
                          onChange={(e) => setKilometraje(Number(e.target.value))}
                          className={`${INPUT_CLS} font-mono pr-9`}
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 pointer-events-none">km</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Transmisión</label>
                      <select
                        value={transmision}
                        onChange={(e) => setTransmision(e.target.value as 'AUTOMATICA' | 'MANUAL')}
                        className={INPUT_CLS}
                      >
                        <option value="AUTOMATICA">Automática</option>
                        <option value="MANUAL">Estándar (Manual)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Combustible</label>
                      <select
                        value={combustible}
                        onChange={(e) => setCombustible(e.target.value as any)}
                        className={INPUT_CLS}
                      >
                        <option value="GASOLINA">Gasolina</option>
                        <option value="DIESEL">Diésel</option>
                        <option value="HIBRIDO">Híbrido</option>
                        <option value="ELECTRICO">Eléctrico</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Pasajeros</label>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={capacidadPasajeros}
                        onChange={(e) => setCapacidadPasajeros(Number(e.target.value))}
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Maletas</label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={capacidadMaletas}
                        onChange={(e) => setCapacidadMaletas(Number(e.target.value))}
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Póliza de Seguro</label>
                      <input
                        type="text"
                        value={polizaSeguro}
                        onChange={(e) => setPolizaSeguro(e.target.value)}
                        placeholder="Ej. AXA-99218-KM"
                        className={`${INPUT_CLS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5">Vigencia de Seguro</label>
                      <input
                        type="date"
                        value={seguroVigencia}
                        onChange={(e) => setSeguroVigencia(e.target.value)}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1.5">Observaciones / Descripción</label>
                    <textarea
                      rows={2}
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Notas generales sobre el estado de la unidad..."
                      className={`${INPUT_CLS} resize-none`}
                    />
                  </div>
                </section>
              </>
            )}

            {/* TAB 2: FOTOS DEL VEHÍCULO */}
            {activeTab === 'fotos' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-center gap-2.5 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">Subir fotos desde tu equipo</p>
                      <p className="text-[11px] text-slate-500">Puedes seleccionar varias imágenes a la vez (JPG, PNG, WEBP)</p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFilesSelected}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors disabled:opacity-60"
                    >
                      {isUploading ? 'Cargando fotos...' : 'Seleccionar imágenes'}
                    </button>
                  </div>

                  <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-slate-900 flex items-center gap-2">
                        <ImagePlus className="w-4 h-4 text-blue-700" />
                        <span>Agregar imagen por URL</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Pega el enlace de una imagen o una ruta local del proyecto (ej. /cars/foto.jpg).
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newPhotoUrl}
                        onChange={(e) => setNewPhotoUrl(e.target.value)}
                        placeholder="https://... o /cars/mi-foto.jpg"
                        className={`${INPUT_CLS} flex-1`}
                      />
                      <button
                        type="button"
                        onClick={handleAddPhotoUrl}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Galería actual */}
                <div className="space-y-2.5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                    <p className="font-bold text-slate-900">
                      Galería del vehículo ({imagenes.length} {imagenes.length === 1 ? 'foto' : 'fotos'})
                    </p>
                    <p className="text-[11px] text-slate-500">
                      La foto marcada como Principal se muestra en las tarjetas y portada.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                    {imagenes.map((imgUrl, idx) => {
                      const isMain = imagenPrincipal === imgUrl;
                      return (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className={`rounded-2xl overflow-hidden border bg-white flex flex-col ${
                            isMain ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200'
                          }`}
                        >
                          <div className="relative aspect-[16/10] bg-slate-50 p-2 flex items-center justify-center">
                            <img
                              src={imgUrl}
                              alt={`Foto ${idx + 1}`}
                              className="w-full h-full object-contain"
                            />
                            {isMain && (
                              <span className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center gap-1">
                                <Star className="w-3 h-3 fill-white" />
                                <span>Principal</span>
                              </span>
                            )}
                          </div>

                          <div className="p-2.5 flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60">
                            <button
                              type="button"
                              onClick={() => setImagenPrincipal(imgUrl)}
                              disabled={isMain}
                              className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                isMain
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200 cursor-default'
                                  : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'
                              }`}
                            >
                              {isMain ? 'Foto principal' : 'Hacer principal'}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(imgUrl)}
                              title="Eliminar foto"
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CARACTERÍSTICAS Y EQUIPAMIENTO */}
            {activeTab === 'detalles' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    title: 'Rendimiento y características',
                    subtitle: 'Visible en la ficha técnica y tarjeta principal.',
                    icon: Gauge,
                    accent: 'text-emerald-700',
                    iconBg: 'bg-emerald-50 border-emerald-200',
                    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    items: caracteristicas,
                    setItems: setCaracteristicas,
                    draft: newCaracteristica,
                    setDraft: setNewCaracteristica,
                    placeholder: 'Ej. Motor 1.6L de alto rendimiento',
                  },
                  {
                    title: 'Equipamiento y seguridad',
                    subtitle: 'Detalles de confort y asistencia al conducir.',
                    icon: ShieldCheck,
                    accent: 'text-blue-700',
                    iconBg: 'bg-blue-50 border-blue-200',
                    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
                    items: equipamiento,
                    setItems: setEquipamiento,
                    draft: newEquipamiento,
                    setDraft: setNewEquipamiento,
                    placeholder: 'Ej. Cámara de reversa y sensores',
                  },
                ].map((group) => {
                  const GroupIcon = group.icon;

                  const addItem = () => {
                    const text = group.draft.trim();
                    if (!text) return;
                    group.setItems([...group.items, text]);
                    group.setDraft('');
                  };

                  return (
                    <div
                      key={group.title}
                      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                          <div className="flex items-start gap-2.5">
                            <div className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${group.iconBg} ${group.accent}`}>
                              <GroupIcon className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">{group.title}</h4>
                              <p className="text-[11px] text-slate-500">{group.subtitle}</p>
                            </div>
                          </div>

                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${group.badgeBg}`}>
                            {group.items.length}
                          </span>
                        </div>

                        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                          {group.items.length === 0 ? (
                            <div className="py-6 text-center text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-xl">
                              Sin elementos agregados todavía.
                            </div>
                          ) : (
                            group.items.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 bg-slate-50 border border-slate-200 focus-within:border-blue-500 focus-within:bg-white rounded-xl px-3 py-2 transition-colors"
                              >
                                <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${group.accent}`} />
                                <input
                                  type="text"
                                  value={item}
                                  onChange={(e) => {
                                    const next = [...group.items];
                                    next[idx] = e.target.value;
                                    group.setItems(next);
                                  }}
                                  className="flex-1 bg-transparent text-xs text-slate-900 focus:outline-none border-0 p-0"
                                />
                                <button
                                  type="button"
                                  onClick={() => group.setItems(group.items.filter((_, i) => i !== idx))}
                                  aria-label="Eliminar elemento"
                                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2 border-t border-slate-100">
                        <input
                          type="text"
                          value={group.draft}
                          onChange={(e) => group.setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addItem();
                            }
                          }}
                          placeholder={group.placeholder}
                          className={`${INPUT_CLS} flex-1`}
                        />
                        <button
                          type="button"
                          onClick={addItem}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-semibold flex items-center gap-1 transition-colors flex-shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pie fijo */}
          <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-500 min-w-0 truncate">
              <strong className="text-slate-900">{marca} {modelo || 'Nueva unidad'}</strong>
              <span className="mx-1.5">•</span>
              <span className="font-mono text-blue-700 font-semibold">
                12h ${Number(precio12Horas || 0).toLocaleString('es-MX')} · 24h ${Number(precioPorDia || 0).toLocaleString('es-MX')} · +${Number(precioHoraExtra || 0).toLocaleString('es-MX')}/h
              </span>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm flex items-center gap-2 transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Guardando...' : vehicle ? 'Guardar cambios' : 'Registrar vehículo'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
