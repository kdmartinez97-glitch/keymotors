import { create } from 'zustand';
import { Vehicle } from '../types';
import { api } from '../services/api';

export interface AdditionalServices {
  seguroPremium: boolean;
  gps: boolean;
  sillaBebe: boolean;
  tanqueLleno: boolean;
  kilometrajeIlimitado: boolean;
}

export interface DomicilioEntrega {
  calleNumero: string;
  colonia: string;
  ciudad: string;
  codigoPostal: string;
  referencias: string;
  lat: number | null;
  lng: number | null;
  mapsUrl: string;
}

export const EMPTY_DOMICILIO: DomicilioEntrega = {
  calleNumero: '',
  colonia: '',
  ciudad: '',
  codigoPostal: '',
  referencias: '',
  lat: null,
  lng: null,
  mapsUrl: '',
};

export const formatDomicilioEntrega = (d: DomicilioEntrega, includeReferencias = true): string => {
  const parts: string[] = [];
  if (d.calleNumero.trim()) parts.push(d.calleNumero.trim());
  if (d.colonia.trim()) parts.push(`Col. ${d.colonia.trim()}`);
  if (d.ciudad.trim()) parts.push(d.ciudad.trim());
  if (d.codigoPostal.trim()) parts.push(`C.P. ${d.codigoPostal.trim()}`);
  let base = parts.length > 0 ? `Domicilio del Cliente: ${parts.join(', ')}` : 'Domicilio del Cliente';
  if (includeReferencias && d.referencias.trim()) base += ` (Ref: ${d.referencias.trim()})`;
  if (parts.length === 0 && d.lat !== null && d.lng !== null) {
    base = `Domicilio del Cliente (GPS: ${d.lat.toFixed(5)}, ${d.lng.toFixed(5)})`;
    if (includeReferencias && d.referencias.trim()) base += ` — Ref: ${d.referencias.trim()}`;
  }
  return base;
};

export interface BookingState {
  // Datos del paso 1 al 5
  step: number; // 1: Seleccionar auto, 2: Fechas y lugares, 3: Servicios adicionales, 4: Cotización y desglose, 5: Confirmación
  selectedVehicle: Vehicle | null;
  tipoTarifa: '12H' | '24H';
  horasExtra: number;
  fechaInicio: string;
  fechaFin: string;
  horaInicio: string;
  horaFin: string;
  lugarRecogida: string;
  lugarDevolucion: string;
  domicilioEntrega: DomicilioEntrega;
  serviciosAdicionales: AdditionalServices;
  codigoCupon: string;
  descuentoAplicado: number;
  notasCliente: string;
  
  // Costos calculados
  tarifa12Horas: number;
  tarifa24Horas: number;
  tarifaHoraExtra: number;
  tarifaSeguroPremiumPorDia: number;
  tarifaGpsPorDia: number;
  tarifaSillaBebe: number;
  tarifaTanqueLleno: number;
  tarifaKmIlimitadoPorDia: number;

  // Acciones
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  selectVehicle: (vehicle: Vehicle) => void;
  setTipoTarifa: (tipo: '12H' | '24H') => void;
  setHorasExtra: (horas: number) => void;
  setBookingDates: (inicio: string, fin: string, horaIni?: string, horaFin?: string) => void;
  setBookingLocations: (recogida: string, devolucion: string) => void;
  setDomicilioEntrega: (updates: Partial<DomicilioEntrega>) => void;
  toggleServicio: (servicio: keyof AdditionalServices) => void;
  setCodigoCupon: (codigo: string) => void;
  setNotasCliente: (notas: string) => void;
  aplicarCupon: (codigo: string) => Promise<{ success: boolean; message: string; descuento?: number }>;
  
  // Cálculos transparentes
  calcularDias: () => number;
  calcularTotales: () => {
    numDias: number;
    tipoTarifa: '12H' | '24H';
    horasExtra: number;
    tarifa12Horas: number;
    tarifa24Horas: number;
    tarifaHoraExtra: number;
    precioBase: number;
    costoHorasExtra: number;
    costoServiciosAdicionales: number;
    desgloseServicios: { nombre: string; costo: number }[];
    subtotal: number;
    descuento: number;
    total: number;
    depositoGarantia: number;
  };

  resetBooking: () => void;
}

const TARIFA_12_HORAS = 900;
const TARIFA_24_HORAS = 1200;
const TARIFA_HORA_EXTRA = 100;
const TARIFA_SEGURO_PREMIUM_DIA = 250;
const TARIFA_GPS_DIA = 80;
const TARIFA_SILLA_BEBE = 150;
const TARIFA_TANQUE_LLENO = 1200;
const TARIFA_KM_ILIMITADO_DIA = 300;

export const useBookingStore = create<BookingState>((set, get) => ({
  step: 1,
  selectedVehicle: null,
  tipoTarifa: '24H',
  horasExtra: 0,
  fechaInicio: '',
  fechaFin: '',
  horaInicio: '10:00',
  horaFin: '10:00',
  lugarRecogida: 'Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)',
  lugarDevolucion: 'Oficina Grupo Keysistem (Centro, 42950 Tlaxcoapan, Hgo.)',
  domicilioEntrega: { ...EMPTY_DOMICILIO },
  serviciosAdicionales: {
    seguroPremium: false,
    gps: false,
    sillaBebe: false,
    tanqueLleno: false,
    kilometrajeIlimitado: false
  },
  codigoCupon: '',
  descuentoAplicado: 0,
  notasCliente: '',

  tarifa12Horas: TARIFA_12_HORAS,
  tarifa24Horas: TARIFA_24_HORAS,
  tarifaHoraExtra: TARIFA_HORA_EXTRA,
  tarifaSeguroPremiumPorDia: TARIFA_SEGURO_PREMIUM_DIA,
  tarifaGpsPorDia: TARIFA_GPS_DIA,
  tarifaSillaBebe: TARIFA_SILLA_BEBE,
  tarifaTanqueLleno: TARIFA_TANQUE_LLENO,
  tarifaKmIlimitadoPorDia: TARIFA_KM_ILIMITADO_DIA,

  setStep: (step) => set({ step }),
  nextStep: () => set((state) => ({ step: Math.min(state.step + 1, 4) })),
  prevStep: () => set((state) => ({ step: Math.max(state.step - 1, 1) })),
  
  selectVehicle: (vehicle) => set({ selectedVehicle: vehicle, step: 2 }),

  setTipoTarifa: (tipo) => set({ tipoTarifa: tipo }),
  setHorasExtra: (horas) => set({ horasExtra: Math.max(0, Math.min(12, Math.floor(horas || 0))) }),
  
  setBookingDates: (inicio, fin, horaIni = '10:00', horaFin = '10:00') => set({
    fechaInicio: inicio,
    fechaFin: fin,
    horaInicio: horaIni,
    horaFin: horaFin
  }),

  setBookingLocations: (recogida, devolucion) => set({
    lugarRecogida: recogida,
    lugarDevolucion: devolucion
  }),

  setDomicilioEntrega: (updates) => set((state) => ({
    domicilioEntrega: { ...state.domicilioEntrega, ...updates }
  })),

  toggleServicio: (servicio) => set((state) => ({
    serviciosAdicionales: {
      ...state.serviciosAdicionales,
      [servicio]: !state.serviciosAdicionales[servicio]
    }
  })),

  setCodigoCupon: (codigo) => set({ codigoCupon: codigo }),
  setNotasCliente: (notas) => set({ notasCliente: notas }),

  aplicarCupon: async (codigo) => {
    const codeClean = codigo.trim().toUpperCase();
    if (codeClean === 'KEYPROMO10') {
      set({ descuentoAplicado: 0.10 });
      return { success: true, message: '¡Cupón aplicado con éxito! 10% de descuento en tu renta.', descuento: 0.10 };
    } else if (codeClean === 'BIENVENIDO15') {
      set({ descuentoAplicado: 0.15 });
      return { success: true, message: '¡Felicidades! 15% de descuento por primer viaje con KEYMOTORS.', descuento: 0.15 };
    } else if (codeClean === 'VIPKEY') {
      set({ descuentoAplicado: 0.20 });
      return { success: true, message: '¡Membresía VIP! 20% de descuento especial activado.', descuento: 0.20 };
    }
    return { success: false, message: 'El código de cupón no es válido o ha expirado.' };
  },

  calcularDias: () => {
    const { fechaInicio, fechaFin } = get();
    if (!fechaInicio || !fechaFin) return 1;
    const ini = new Date(fechaInicio);
    const fin = new Date(fechaFin);
    const diff = fin.getTime() - ini.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 1;
  },

  calcularTotales: () => {
    const state = get();
    const is12H = state.tipoTarifa === '12H';
    const numDias = is12H ? 1 : state.calcularDias();
    const vehicle = state.selectedVehicle;
    const tarifa12 = Number.isFinite(Number(vehicle?.precio12Horas))
      ? Number(vehicle?.precio12Horas)
      : state.tarifa12Horas;
    const tarifa24 = Number.isFinite(Number(vehicle?.precioPorDia))
      ? Number(vehicle?.precioPorDia)
      : state.tarifa24Horas;
    const tarifaHoraEx = Number.isFinite(Number(vehicle?.precioHoraExtra))
      ? Number(vehicle?.precioHoraExtra)
      : state.tarifaHoraExtra;
    const precioBase = is12H ? tarifa12 : tarifa24 * numDias;
    const horasExtra = state.horasExtra;
    const costoHorasExtra = horasExtra * tarifaHoraEx;

    // Adicionales
    const desgloseServicios: { nombre: string; costo: number }[] = [];
    let costoServiciosAdicionales = 0;

    if (state.serviciosAdicionales.seguroPremium) {
      const costo = state.tarifaSeguroPremiumPorDia * numDias;
      costoServiciosAdicionales += costo;
      desgloseServicios.push({ nombre: `Seguro Cobertura Total Plus (${numDias} días)`, costo });
    }
    if (state.serviciosAdicionales.gps) {
      const costo = state.tarifaGpsPorDia * numDias;
      costoServiciosAdicionales += costo;
      desgloseServicios.push({ nombre: `Navegador Satelital GPS 4G (${numDias} días)`, costo });
    }
    if (state.serviciosAdicionales.sillaBebe) {
      const costo = state.tarifaSillaBebe;
      costoServiciosAdicionales += costo;
      desgloseServicios.push({ nombre: 'Asiento de Seguridad Infantil ISOFIX (único)', costo });
    }
    if (state.serviciosAdicionales.tanqueLleno) {
      const costo = state.tarifaTanqueLleno;
      costoServiciosAdicionales += costo;
      desgloseServicios.push({ nombre: 'Prepago de Tanque de Combustible Lleno', costo });
    }
    if (state.serviciosAdicionales.kilometrajeIlimitado) {
      const costo = state.tarifaKmIlimitadoPorDia * numDias;
      costoServiciosAdicionales += costo;
      desgloseServicios.push({ nombre: `Kilometraje Ilimitado (${numDias} días)`, costo });
    }

    const subtotal = precioBase + costoHorasExtra + costoServiciosAdicionales;
    const descuento = subtotal * state.descuentoAplicado;
    const total = subtotal - descuento;
    const depositoGarantia = vehicle ? vehicle.depositoGarantia : 3000;

    return {
      numDias,
      tipoTarifa: state.tipoTarifa,
      horasExtra,
      tarifa12Horas: tarifa12,
      tarifa24Horas: tarifa24,
      tarifaHoraExtra: tarifaHoraEx,
      precioBase,
      costoHorasExtra,
      costoServiciosAdicionales,
      desgloseServicios,
      subtotal,
      descuento,
      total,
      depositoGarantia
    };
  },

  resetBooking: () => set({
    step: 1,
    selectedVehicle: null,
    tipoTarifa: '24H',
    horasExtra: 0,
    fechaInicio: '',
    fechaFin: '',
    domicilioEntrega: { ...EMPTY_DOMICILIO },
    descuentoAplicado: 0,
    codigoCupon: '',
    notasCliente: ''
  })
}));

