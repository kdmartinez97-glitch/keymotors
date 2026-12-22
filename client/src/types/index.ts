export type Role = 'ADMIN' | 'CLIENTE';

export interface User {
  id: number;
  email: string;
  role: Role;
  status: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
  cliente?: ClientProfile;
}

export interface ClientProfile {
  id: number;
  usuarioId: number;
  nombre: string;
  apellidos: string;
  telefono: string;
  direccion?: string;
  ciudad?: string;
  documentoIdentidad?: string;
  licenciaConducir?: string;
  fotoCredencial?: string | null;
  fotoLicencia?: string | null;
  puntosFidelidad: number;
  nivelMembresia: 'CLASSIC' | 'GOLD' | 'PLATINUM' | 'BLACK';
  avatarUrl?: string;
  fechaRegistro: string;
}

export type VehicleStatus = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'MANTENIMIENTO' | 'FUERA_SERVICIO';

export interface VehicleCategory {
  id: number;
  nombre: string;
  descripcion: string;
  icono?: string;
  orden: number;
}

export interface Vehicle {
  id: number;
  marca: string;
  modelo: string;
  anio: number;
  placas: string;
  vin: string;
  categoriaId: number;
  categoria?: VehicleCategory;
  kilometraje: number;
  transmision: 'MANUAL' | 'AUTOMATICA';
  combustible: 'GASOLINA' | 'DIESEL' | 'HIBRIDO' | 'ELECTRICO';
  capacidadPasajeros: number;
  capacidadMaletas: number;
  precioPorDia: number;
  precio12Horas?: number;
  precioHoraExtra?: number;
  depositoGarantia: number;
  estado: VehicleStatus;
  permiteConChofer: boolean;
  permiteSinChofer: boolean;
  imagenPrincipal: string;
  imagenes: string[];
  caracteristicas: string[];
  equipamiento: string[];
  seguroVigencia?: string;
  polizaSeguro?: string;
  fechaAdquisicion?: string;
  costoAdquisicion?: number;
  observaciones?: string;
}

export type DriverStatus = 'DISPONIBLE' | 'ASIGNADO' | 'DESCANSO' | 'INACTIVO';

export interface Driver {
  id: number;
  nombre: string;
  apellidos: string;
  telefono: string;
  email: string;
  numeroLicencia: string;
  tipoLicencia: string;
  vigenciaLicencia: string;
  fechaContratacion: string;
  estado: DriverStatus;
  tarifaPorDia: number;
  comisionPorcentaje: number;
  fotografiaUrl?: string;
  observaciones?: string;
  totalServicios: number;
}

export type ReservationStatus = 
  | 'PENDIENTE'
  | 'EN_REVISION'
  | 'CONFIRMADA'
  | 'PREPARACION'
  | 'EN_CURSO'
  | 'FINALIZADA'
  | 'CANCELADA';

export interface Reservation {
  id: number;
  codigoReservacion: string;
  clienteId: number;
  cliente?: ClientProfile;
  vehiculoId: number;
  vehiculo?: Vehicle;
  choferId?: number | null;
  chofer?: Driver | null;
  fechaInicio: string;
  fechaFin: string;
  lugarRecogida: string;
  lugarDevolucion: string;
  conChofer: boolean;
  numDias: number;
  precioDia: number;
  costoChofer: number;
  serviciosAdicionales: {
    seguroPremium?: boolean;
    gps?: boolean;
    sillaBebe?: boolean;
    tanqueLleno?: boolean;
    kilometrajeIlimitado?: boolean;
  };
  subtotal: number;
  descuento: number;
  total: number;
  depositoRequerido: number;
  estado: ReservationStatus;
  notasCliente?: string;
  motivoCancelacion?: string;
  createdAt: string;
  updatedAt: string;
  pagos?: Payment[];
}

export interface Payment {
  id: number;
  reservacionId: number;
  monto: number;
  concepto: string;
  metodoPago: 'TARJETA' | 'TRANSFERENCIA' | 'EFECTIVO' | 'OTRO';
  referencia?: string;
  estado: 'PENDIENTE' | 'COMPLETADO' | 'RECHAZADO' | 'REEMBOLSADO';
  fechaPago: string;
  comprobanteUrl?: string;
}

export interface Expense {
  id: number;
  vehiculoId?: number | null;
  vehiculo?: Vehicle | null;
  categoria: 'GASOLINA' | 'MANTENIMIENTO' | 'REPARACION' | 'SEGURO' | 'SUELDO_CHOFER' | 'COMISION' | 'LAVADO' | 'VERIFICACION' | 'IMPUESTOS' | 'OTRO';
  importe: number;
  fecha: string;
  descripcion: string;
  metodoPago: string;
  comprobanteUrl?: string;
  proveedor?: string;
  registradoPor: string;
}

export interface Income {
  id: number;
  reservacionId?: number | null;
  vehiculoId?: number | null;
  categoria: 'RENTA' | 'SERVICIO_CHOFER' | 'ADICIONAL' | 'PENALIZACION' | 'OTRO';
  importe: number;
  fecha: string;
  descripcion: string;
  metodoPago: string;
  registradoPor: string;
}

export interface Maintenance {
  id: number;
  vehiculoId: number;
  vehiculo?: Vehicle;
  tipo: 'PREVENTIVO' | 'CORRECTIVO' | 'CAMBIO_ACEITE' | 'FRENOS' | 'NEUMATICOS' | 'REVISION_GENERAL';
  fecha: string;
  kilometraje: number;
  costo: number;
  taller: string;
  descripcion: string;
  comprobanteUrl?: string;
  proximoServicioKm?: number;
  proximoServicioFecha?: string;
  estado: 'PROGRAMADO' | 'EN_PROCESO' | 'REALIZADO';
}

export interface Inspection {
  id: number;
  reservacionId: number;
  vehiculoId: number;
  tipo: 'CHECK_IN' | 'CHECK_OUT';
  kilometraje: number;
  nivelCombustible: number; // 0 to 100
  estadoCarroceria: string;
  estadoInterior: string;
  danosObservados?: string;
  fotos: string[];
  firmaClienteUrl?: string;
  fechaHora: string;
  inspectorNombre: string;
}

export interface Promotion {
  id: number;
  titulo: string;
  descripcion: string;
  codigoCupon: string;
  porcentajeDescuento: number;
  montoDescuento?: number;
  fechaInicio: string;
  fechaFin: string;
  activo: boolean;
  condiciones: string;
  imagenUrl?: string;
}

export interface Testimonial {
  id: number;
  clienteId: number;
  clienteNombre: string;
  vehiculoRentado: string;
  calificacion: number;
  comentario: string;
  fechaExperiencia: string;
  verificado: boolean;
  publicado: boolean;
}

export interface ContactMessage {
  id: number;
  nombre: string;
  email: string;
  telefono: string;
  asunto: string;
  mensaje: string;
  respondido: boolean;
  fechaEnvio: string;
}

export interface AppNotification {
  id: number;
  usuarioId: number;
  titulo: string;
  mensaje: string;
  tipo: 'INFO' | 'ALERTA' | 'EXITO' | 'ADVERTENCIA';
  leido: boolean;
  enlace?: string;
  createdAt: string;
}

export interface SmartRecommendation {
  id: string;
  titulo: string;
  tipo: 'OPORTUNIDAD' | 'ALERTA' | 'MANTENIMIENTO' | 'OPTIMIZACION';
  descripcion: string;
  justificacion: string;
  impactoEstimado: string;
  accionSugerida: string;
}

