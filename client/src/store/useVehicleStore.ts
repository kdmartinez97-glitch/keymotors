import { create } from 'zustand';
import { Vehicle, VehicleCategory } from '../types';
import { api } from '../services/api';

// Flotilla oficial actualizada según unidades reales disponibles de KEYMOTORS
const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 1,
    marca: 'Nissan',
    modelo: 'Versa Sense / Advance (Rojo)',
    anio: 2015,
    placas: 'KM-15-VR',
    vin: '3N1CN7AP7FL882101',
    categoriaId: 1,
    kilometraje: 96400,
    transmision: 'MANUAL',
    combustible: 'GASOLINA',
    capacidadPasajeros: 5,
    capacidadMaletas: 3,
    precioPorDia: 1200,
    precio12Horas: 900,
    precioHoraExtra: 100,
    depositoGarantia: 3000,
    estado: 'DISPONIBLE',
    permiteConChofer: true,
    permiteSinChofer: true,
    imagenPrincipal: '/cars/versa-2015-rojo.jpg',
    imagenes: [
      '/cars/versa-2015-rojo.jpg',
      '/cars/versa-2015-rojo-trasera.jpg',
      '/cars/versa-2015-rojo-interior-estandar.jpg',
      '/cars/versa-2015-rojo-cajuela.jpg'
    ],
    caracteristicas: [
      'Color Rojo Metálico brillante',
      'Motor 1.6L 4 Cilindros de alto rendimiento (17 km/L)',
      'Excelente aire acondicionado enfriando al 100%',
      'Cajuela espaciosa de 460 litros'
    ],
    equipamiento: [
      'Transmisión Estándar (Manual de 5 velocidades)',
      'Conectividad Bluetooth & Manos Libres',
      'Frenos ABS con Asistencia Electrónica (EBD)',
      'Bolsas de aire frontales (Airbags)',
      'Vidrios y seguros eléctricos'
    ],
    seguroVigencia: '2027-08-15',
    polizaSeguro: 'AXA-99218-KM',
    observaciones: 'Versa 2015 Rojo estándar (manual 5 vel.) en impecable estado mecánico y estético. Sanitizado e inspeccionado.'
  },
  {
    id: 2,
    marca: 'Nissan',
    modelo: 'Sentra Custom (Rojo)',
    anio: 2009,
    placas: 'KM-09-SR',
    vin: '3N1AB61E89L542190',
    categoriaId: 1,
    kilometraje: 138000,
    transmision: 'AUTOMATICA',
    combustible: 'GASOLINA',
    capacidadPasajeros: 5,
    capacidadMaletas: 3,
    precioPorDia: 1200,
    precio12Horas: 900,
    precioHoraExtra: 100,
    depositoGarantia: 2800,
    estado: 'DISPONIBLE',
    permiteConChofer: true,
    permiteSinChofer: true,
    imagenPrincipal: '/cars/sentra-2009-rojo.jpg',
    imagenes: [
      '/cars/sentra-2009-rojo.jpg',
      '/cars/sentra-2009-rojo-trasera.jpg',
      '/cars/sentra-2009-rojo-interior.jpg',
      '/cars/sentra-2009-rojo-cajuela.jpg'
    ],
    caracteristicas: [
      'Color Rojo Cereza elegante',
      'Motor 2.0L 16V 140 HP con marcha suave y silenciosa',
      'Habitáculo muy amplio con gran espacio para piernas traseras',
      'Suspensión suave para viajes en ciudad o carretera'
    ],
    equipamiento: [
      'Transmisión Automática Xtronic CVT',
      'Estéreo con entrada auxiliar y audio nítido',
      'Control de crucero al volante',
      'Rines de aluminio originales'
    ],
    seguroVigencia: '2027-06-20',
    polizaSeguro: 'GNP-33821-KM',
    observaciones: 'Sentra 2009 Rojo con mantenimiento reciente, llantas nuevas y seguro vigente.'
  },
  {
    id: 3,
    marca: 'Nissan',
    modelo: 'V-Drive (Gris)',
    anio: 2025,
    placas: 'KM-25-VD',
    vin: '3N1CN8EP9PK119933',
    categoriaId: 1,
    kilometraje: 32500,
    transmision: 'MANUAL',
    combustible: 'GASOLINA',
    capacidadPasajeros: 5,
    capacidadMaletas: 3,
    precioPorDia: 1200,
    precio12Horas: 900,
    precioHoraExtra: 100,
    depositoGarantia: 3200,
    estado: 'DISPONIBLE',
    permiteConChofer: true,
    permiteSinChofer: true,
    imagenPrincipal: '/cars/vdrive-gris.jpg',
    imagenes: [
      '/cars/vdrive-gris.jpg',
      '/cars/vdrive-gris-trasera.jpg',
      '/cars/vdrive-gris-interior.jpg',
      '/cars/vdrive-gris-cabina-trasera.jpg'
    ],
    caracteristicas: [
      'Color Gris Oxford / Plata Metálico',
      'Modelo reciente con excelente eficiencia de combustible',
      'Motor 1.6L DOHC de 106 HP ágil y ligero',
      'Tanque de gasolina de 41L de máxima autonomía'
    ],
    equipamiento: [
      '6 Bolsas de aire (frontales, laterales y tipo cortina)',
      'Control Dinámico Vehicular (VDC) & Control de Tracción',
      'Asistente de Frenado (BA) y frenos ABS',
      'Aire acondicionado manual y computadora de viaje'
    ],
    seguroVigencia: '2027-11-10',
    polizaSeguro: 'QUAL-88291-KM',
    observaciones: 'V-Drive 2025 Gris en excelente estado, ideal para trabajo diario, traslados urbanos y viajes económicos.'
  },
  {
    id: 4,
    marca: 'Nissan',
    modelo: 'Versa Exclusive (Negro)',
    anio: 2019,
    placas: 'KM-19-VN',
    vin: '3N1CN8FP4NK665522',
    categoriaId: 1,
    kilometraje: 44100,
    transmision: 'AUTOMATICA',
    combustible: 'GASOLINA',
    capacidadPasajeros: 5,
    capacidadMaletas: 3,
    precioPorDia: 1200,
    precio12Horas: 900,
    precioHoraExtra: 100,
    depositoGarantia: 3500,
    estado: 'DISPONIBLE',
    permiteConChofer: true,
    permiteSinChofer: true,
    imagenPrincipal: '/cars/versa-negro.jpg',
    imagenes: [
      '/cars/versa-negro.jpg',
      '/cars/versa-negro-trasera.jpg',
      '/cars/versa-negro-interior.jpg',
      '/cars/versa-negro-cajuela.jpg'
    ],
    caracteristicas: [
      'Color Negro Profundo / Perlado Ejecutivo',
      'Diseño elegante con detalles cromados y faros de niebla',
      'Motor 1.6L de alto rendimiento con marcha suave y confiable',
      'Cámara de reversa y cajuela amplia de 460 litros'
    ],
    equipamiento: [
      'Pantalla táctil con conectividad Bluetooth & USB',
      'Encendido Push Start y llave inteligente iKey',
      'Bolsas de aire frontales y frenos ABS',
      'Aire acondicionado y rines de aluminio de 16"'
    ],
    seguroVigencia: '2027-09-01',
    polizaSeguro: 'CHUBB-11209-KM',
    observaciones: 'Versa 2019 Negro en versión equipada. Excelente presencia ejecutiva para traslados de negocio o particulares.'
  }
];

const INITIAL_CATEGORIES: VehicleCategory[] = [
  { id: 1, nombre: 'Sedán Compacto Económico', descripcion: 'Autos eficientes, cómodos y confiables con excelente rendimiento de combustible.', orden: 1 },
  { id: 2, nombre: 'Sedán Mediano & Espacioso', descripcion: 'Gran espacio de cajuela y habitáculo ideal para familias y viajes.', orden: 2 }
];

const LOCAL_VEHICLES_KEY = 'keymotors_vehicles_local_fallback';

const getInitialVehicles = (): Vehicle[] => {
  try {
    const saved = localStorage.getItem(LOCAL_VEHICLES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_VEHICLES;
};

const fileToCompressedDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1280;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.readAsDataURL(file);
  });

interface VehicleState {
  vehicles: Vehicle[];
  categories: VehicleCategory[];
  isLoading: boolean;
  selectedVehicle: Vehicle | null;
  comparisonList: Vehicle[];
  filters: {
    categoriaId: number | null;
    marca: string;
    precioMax: number | null;
    transmision: string;
    capacidadMin: number | null;
  };

  fetchVehicles: () => Promise<void>;
  updateVehicle: (id: number, updates: Partial<Vehicle>) => Promise<{ success: boolean; message?: string }>;
  addVehicle: (vehicleData: Omit<Vehicle, 'id'>) => Promise<{ success: boolean; message?: string }>;
  uploadVehiclePhotos: (files: FileList | File[]) => Promise<string[]>;
  setSelectedVehicle: (vehicle: Vehicle | null) => void;
  addToComparison: (vehicle: Vehicle) => boolean;
  removeFromComparison: (vehicleId: number) => void;
  clearComparison: () => void;
  setFilter: (key: string, value: any) => void;
  resetFilters: () => void;
  getFilteredVehicles: () => Vehicle[];
}

export const useVehicleStore = create<VehicleState>((set, get) => ({
  vehicles: getInitialVehicles(),
  categories: INITIAL_CATEGORIES,
  isLoading: false,
  selectedVehicle: null,
  comparisonList: [],
  filters: {
    categoriaId: null,
    marca: '',
    precioMax: null,
    transmision: '',
    capacidadMin: null,
  },

  fetchVehicles: async () => {
    set({ isLoading: true });
    try {
      const res: any = await api.get('/vehiculos');
      if (res && res.success && res.data && res.data.length > 0) {
        localStorage.removeItem(LOCAL_VEHICLES_KEY);
        set({ vehicles: res.data, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  uploadVehiclePhotos: async (files) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return [];

    try {
      const authRaw = localStorage.getItem('keymotors_auth');
      const token = authRaw ? JSON.parse(authRaw)?.token : null;
      const formData = new FormData();
      fileArray.forEach((f) => formData.append('images', f));

      const baseUrl = import.meta.env.VITE_API_URL || '/api';
      const response = await fetch(`${baseUrl}/vehiculos/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (response.ok) {
        const json = await response.json();
        if (json?.success && Array.isArray(json.urls) && json.urls.length > 0) {
          return json.urls;
        }
      }
    } catch {
      // Fallback a base64 comprimido si el servidor no responde o usa sesión local
    }

    return Promise.all(fileArray.map(fileToCompressedDataUrl));
  },

  updateVehicle: async (id, updates) => {
    const currentVehicles = get().vehicles;
    const updatedList = currentVehicles.map((v) => (v.id === id ? { ...v, ...updates } : v));
    set({ vehicles: updatedList });

    try {
      const res: any = await api.put(`/vehiculos/${id}`, updates);
      if (res && res.success && res.data) {
        set({
          vehicles: get().vehicles.map((v) => (v.id === id ? res.data : v)),
        });
        localStorage.removeItem(LOCAL_VEHICLES_KEY);
        return { success: true, message: res.message || 'Vehículo actualizado correctamente' };
      }
    } catch {
      // Persistir en fallback local si el servidor no está disponible o usa token demo
    }

    try {
      localStorage.setItem(LOCAL_VEHICLES_KEY, JSON.stringify(updatedList));
    } catch {
      // ignore quota error
    }
    return { success: true, message: 'Cambios guardados en la flotilla' };
  },

  addVehicle: async (vehicleData) => {
    try {
      const res: any = await api.post('/vehiculos', vehicleData);
      if (res && res.success && res.data) {
        set({ vehicles: [...get().vehicles, res.data] });
        localStorage.removeItem(LOCAL_VEHICLES_KEY);
        return { success: true, message: res.message || 'Vehículo registrado correctamente' };
      }
    } catch {
      // Fallback local
    }

    const nextId = Math.max(0, ...get().vehicles.map((v) => v.id)) + 1;
    const created: Vehicle = { ...vehicleData, id: nextId };
    const updatedList = [...get().vehicles, created];
    set({ vehicles: updatedList });
    try {
      localStorage.setItem(LOCAL_VEHICLES_KEY, JSON.stringify(updatedList));
    } catch {
      // ignore quota error
    }
    return { success: true, message: 'Vehículo agregado a la flotilla' };
  },

  setSelectedVehicle: (vehicle) => set({ selectedVehicle: vehicle }),

  addToComparison: (vehicle) => {
    const list = get().comparisonList;
    if (list.length >= 3) return false;
    if (list.some(v => v.id === vehicle.id)) return false;
    set({ comparisonList: [...list, vehicle] });
    return true;
  },

  removeFromComparison: (vehicleId) => {
    set({ comparisonList: get().comparisonList.filter(v => v.id !== vehicleId) });
  },

  clearComparison: () => set({ comparisonList: [] }),

  setFilter: (key, value) => {
    set(state => ({
      filters: { ...state.filters, [key]: value }
    }));
  },

  resetFilters: () => {
    set({
      filters: {
        categoriaId: null,
        marca: '',
        precioMax: null,
        transmision: '',
        capacidadMin: null,
      }
    });
  },

  getFilteredVehicles: () => {
    const { vehicles, filters } = get();
    return vehicles.filter(v => {
      if (filters.categoriaId && v.categoriaId !== filters.categoriaId) return false;
      if (filters.marca && !`${v.marca} ${v.modelo}`.toLowerCase().includes(filters.marca.toLowerCase())) return false;
      if (filters.precioMax && v.precioPorDia > filters.precioMax) return false;
      if (filters.transmision && v.transmision !== filters.transmision) return false;
      if (filters.capacidadMin && v.capacidadPasajeros < filters.capacidadMin) return false;
      return true;
    });
  }
}));
