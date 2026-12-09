export interface DeliveryLocation {
  id: string;
  name: string;
  cost: number;
  description: string;
}

export const TAX_RATE = 0.025;

export const DELIVERY_LOCATIONS: DeliveryLocation[] = [
  {
    id: 'lagos',
    name: 'Lagos (All Areas)',
    cost: 5000,
    description: 'Delivery within Lagos State',
  },
  {
    id: 'magboro',
    name: 'Magboro',
    cost: 2500,
    description: 'Magboro and surrounding areas',
  },
  {
    id: 'ibafo',
    name: 'Ibafo',
    cost: 3000,
    description: 'Ibafo and surrounding areas',
  },
  {
    id: 'mowe',
    name: 'Mowe',
    cost: 3500,
    description: 'Mowe and surrounding areas',
  },
];

export function findDeliveryLocation(value: string) {
  const normalized = value.trim().toLowerCase();
  return DELIVERY_LOCATIONS.find(
    (location) =>
      location.id.toLowerCase() === normalized || location.name.toLowerCase() === normalized
  );
}

export function getDeliveryLocationName(value: string): string {
  return findDeliveryLocation(value)?.name ?? 'Unknown';
}

export function getDeliveryCost(value: string): number {
  return findDeliveryLocation(value)?.cost ?? 0;
}

export function calculateOrderTax(subtotal: number): number {
  return Math.round(subtotal * TAX_RATE);
}
