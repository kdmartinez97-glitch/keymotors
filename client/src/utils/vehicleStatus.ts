import { VehicleStatus } from '../types';

export interface VehicleAvailabilityMeta {
  isAvailable: boolean;
  label: string;
  shortLabel: string;
  lightBadge: string;
  darkBadge: string;
  dot: string;
}

export const getVehicleAvailability = (estado?: VehicleStatus | string): VehicleAvailabilityMeta => {
  switch (estado) {
    case 'DISPONIBLE':
      return {
        isAvailable: true,
        label: 'Disponible',
        shortLabel: 'Disponible',
        lightBadge: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        darkBadge: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
        dot: 'bg-emerald-500',
      };
    case 'EN_USO':
      return {
        isAvailable: false,
        label: 'No disponible · En renta',
        shortLabel: 'En renta',
        lightBadge: 'bg-rose-50 border-rose-200 text-rose-700',
        darkBadge: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
        dot: 'bg-rose-500',
      };
    case 'RESERVADO':
      return {
        isAvailable: false,
        label: 'No disponible · Reservado',
        shortLabel: 'Reservado',
        lightBadge: 'bg-amber-50 border-amber-200 text-amber-700',
        darkBadge: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
        dot: 'bg-amber-500',
      };
    case 'MANTENIMIENTO':
      return {
        isAvailable: false,
        label: 'No disponible · Mantenimiento',
        shortLabel: 'Mantenimiento',
        lightBadge: 'bg-orange-50 border-orange-200 text-orange-700',
        darkBadge: 'bg-orange-500/15 border-orange-500/30 text-orange-300',
        dot: 'bg-orange-500',
      };
    default:
      return {
        isAvailable: false,
        label: 'No disponible',
        shortLabel: 'No disponible',
        lightBadge: 'bg-slate-100 border-slate-300 text-slate-600',
        darkBadge: 'bg-slate-500/15 border-slate-500/30 text-slate-300',
        dot: 'bg-slate-400',
      };
  }
};
