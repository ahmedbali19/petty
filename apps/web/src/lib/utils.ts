import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number): string {
  return `${amount.toFixed(0)} TND`;
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('fr-TN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('fr-TN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function getServiceLabel(type: string): string {
  const labels: Record<string, string> = {
    BOARDING: 'Pension',
    HOME_VISIT: 'Visite à domicile',
    DOG_WALKING: 'Promenade',
    DAYCARE: 'Garderie',
    OVERNIGHT: 'Nuit sur place',
  };
  return labels[type] || type;
}

export function getServiceIcon(type: string): string {
  const icons: Record<string, string> = {
    BOARDING: '🏠',
    HOME_VISIT: '🚪',
    DOG_WALKING: '🦮',
    DAYCARE: '☀️',
    OVERNIGHT: '🌙',
  };
  return icons[type] || '🐾';
}

export function getBookingStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    DRAFT: 'Brouillon',
    PENDING: 'En attente',
    CONFIRMED: 'Confirmé',
    IN_PROGRESS: 'En cours',
    COMPLETED: 'Terminé',
    CANCELLED: 'Annulé',
    DISPUTED: 'En litige',
    REFUNDED: 'Remboursé',
  };
  return labels[status] || status;
}

export function getBookingStatusColor(status: string): string {
  const colors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-600',
    PENDING: 'bg-yellow-100 text-yellow-800',
    CONFIRMED: 'bg-blue-100 text-blue-800',
    IN_PROGRESS: 'bg-purple-100 text-purple-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-gray-100 text-gray-600',
    DISPUTED: 'bg-red-100 text-red-800',
    REFUNDED: 'bg-orange-100 text-orange-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}

export function getPetSpeciesLabel(species: string): string {
  const labels: Record<string, string> = {
    DOG: 'Chien',
    CAT: 'Chat',
    RABBIT: 'Lapin',
    BIRD: 'Oiseau',
    OTHER: 'Autre',
  };
  return labels[species] || species;
}

export function getPetSpeciesEmoji(species: string): string {
  const emojis: Record<string, string> = {
    DOG: '🐕',
    CAT: '🐈',
    RABBIT: '🐇',
    BIRD: '🦜',
    OTHER: '🐾',
  };
  return emojis[species] || '🐾';
}

export function calculateNights(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

export function getPaymentMethodLabel(method: string): string {
  const labels: Record<string, string> = {
    CARD: 'Carte bancaire',
    D17: 'D17',
    FLOUCI: 'Flouci',
    BANK_TRANSFER: 'Virement bancaire',
    CASH: 'Espèces',
  };
  return labels[method] || method;
}

export function getVerificationLabel(status: string): string {
  const labels: Record<string, string> = {
    UNVERIFIED: 'Non vérifié',
    PENDING: 'En attente',
    VERIFIED: 'Vérifié',
    REJECTED: 'Refusé',
  };
  return labels[status] || status;
}
