// types.ts

export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  SERVER = 'SERVER',
  KITCHEN = 'KITCHEN',
  BARTENDER = 'BARTENDER',
  CASHIER = 'CASHIER',
  CUSTOMER = 'CUSTOMER',
}

export enum OrderStatus {
  NEW = 'NEW',
  PREPARING = 'PREPARING',
  READY = 'READY',
  SERVED = 'SERVED',
  CLOSED = 'CLOSED',
  CANCELLED = 'CANCELLED',
}

export enum TableStatus {
  AVAILABLE = 'AVAILABLE',
  OCCUPIED = 'OCCUPIED',
  RESERVED = 'RESERVED',
  CLEANING = 'CLEANING',
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export interface Ingredient {
  id: string;
  name: string;
  stock: number; // in base units, e.g., grams, ml
  unit: string;
  lowStockThreshold: number;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number; // in base units of the ingredient
}

export interface Recipe {
  id: string;
  name: string;
  ingredients: RecipeIngredient[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  categoryId: string;
  recipeId?: string; // Optional: Link to a recipe for inventory
  allergens?: string[];
  available: boolean;
  modifiers?: ModifierGroup[];
}

export interface ModifierOption {
  id: string;
  name: string;
  price: number;
  ingredientCost?: number; // Cost impact of this modifier
}

export interface ModifierGroup {
  id: string;
  name: string;
  options: ModifierOption[];
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
}

export interface SelectedModifier {
  groupId: string;
  optionId: string;
  name: string;
  price: number;
}

export interface OrderItem {
  id: string; // Unique ID for this specific item in the order
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  selectedModifiers?: SelectedModifier[];
}

export interface Table {
  id: string;
  name: string;
  capacity: number;
  status: TableStatus;
  xPos: number; // For floor map
  yPos: number; // For floor map
  width: number;
  height: number;
  currentOrderId?: string; // The ID of the order currently assigned to this table
}

export interface Order {
  id: string;
  tableId?: string;
  customerId?: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
  updatedAt: string;
  serverName?: string;
  customerName?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: 'CASH' | 'CARD' | 'GCASH' | 'GIFT_CARD';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  transactionId?: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  loyaltyPoints: number;
  orderHistory: string[]; // Array of order IDs
}

export interface Category {
  id: string;
  name: string;
}

export interface WebSocketMessage {
  type: 'ORDER_UPDATE' | 'TABLE_UPDATE' | 'KDS_UPDATE';
  payload: any;
}
