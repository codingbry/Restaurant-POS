// constants.ts
import { UserRole, OrderStatus, TableStatus } from './types';

export const APP_NAME = 'Restaurant POS';

export const USER_ROLES: { value: UserRole; label: string }[] = [
  { value: UserRole.ADMIN, label: 'Admin / Owner' },
  { value: UserRole.MANAGER, label: 'Manager' },
  { value: UserRole.SERVER, label: 'Server / Waitstaff' },
  { value: UserRole.KITCHEN, label: 'Kitchen Staff' },
  { value: UserRole.BARTENDER, label: 'Bartender' },
  { value: UserRole.CASHIER, label: 'Cashier' },
  { value: UserRole.CUSTOMER, label: 'Customer (Kiosk)' },
];

export const ORDER_STATUS_MAP: Record<OrderStatus, string> = {
  [OrderStatus.NEW]: 'New',
  [OrderStatus.PREPARING]: 'Preparing',
  [OrderStatus.READY]: 'Ready for Pickup',
  [OrderStatus.SERVED]: 'Served',
  [OrderStatus.CLOSED]: 'Closed',
  [OrderStatus.CANCELLED]: 'Cancelled',
};

export const TABLE_STATUS_MAP: Record<TableStatus, string> = {
  [TableStatus.AVAILABLE]: 'Available',
  [TableStatus.OCCUPIED]: 'Occupied',
  [TableStatus.RESERVED]: 'Reserved',
  [TableStatus.CLEANING]: 'Cleaning',
};

export const DEFAULT_MENU_IMAGE = 'https://picsum.photos/300/200?random=1';

export const CATEGORIES = [
  { id: '1', name: 'Appetizers' },
  { id: '2', name: 'Main Courses' },
  { id: '3', name: 'Desserts' },
  { id: '4', name: 'Drinks' },
  { id: '5', name: 'Sides' },
];
