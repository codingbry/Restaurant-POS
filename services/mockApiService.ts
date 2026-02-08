// services/mockApiService.ts
import {
  MenuItem,
  Order,
  OrderStatus,
  Table,
  TableStatus,
  UserRole,
  ModifierGroup,
  ModifierOption,
  Category,
  Recipe,
  Ingredient,
  OrderItem, // Added import for OrderItem
} from '../types';
import { CATEGORIES } from '../constants';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// --- Mock Data ---
const MOCK_MODIFIERS: ModifierGroup[] = [
  {
    id: 'size',
    name: 'Size',
    options: [
      { id: 'small', name: 'Small', price: 0 },
      { id: 'medium', name: 'Medium', price: 1.5 },
      { id: 'large', name: 'Large', price: 3 },
    ],
    minSelections: 1,
    maxSelections: 1,
    isRequired: true,
  },
  {
    id: 'cooking_pref',
    name: 'Cooking Preference',
    options: [
      { id: 'rare', name: 'Rare', price: 0 },
      { id: 'medium_rare', name: 'Medium Rare', price: 0 },
      { id: 'medium', name: 'Medium', price: 0 },
      { id: 'medium_well', name: 'Medium Well', price: 0 },
      { id: 'well_done', name: 'Well Done', price: 0 },
    ],
    minSelections: 0,
    maxSelections: 1,
    isRequired: false,
  },
  {
    id: 'add_ons',
    name: 'Add-ons',
    options: [
      { id: 'extra_cheese', name: 'Extra Cheese', price: 2 },
      { id: 'bacon', name: 'Bacon', price: 3 },
      { id: 'mushrooms', name: 'Mushrooms', price: 1 },
    ],
    minSelections: 0,
    maxSelections: 3,
    isRequired: false,
  },
];

let mockMenuItems: MenuItem[] = [
  {
    id: 'item-1',
    name: 'Classic Burger',
    description: 'A juicy beef patty with lettuce, tomato, and onion.',
    price: 12.99,
    imageUrl: 'https://picsum.photos/300/200?random=1',
    categoryId: '2',
    available: true,
    modifiers: MOCK_MODIFIERS.slice(0, 2), // Size, Cooking Pref
    allergens: ['gluten', 'dairy'],
  },
  {
    id: 'item-2',
    name: 'Caesar Salad',
    description: 'Crisp romaine, parmesan, croutons, and Caesar dressing.',
    price: 9.50,
    imageUrl: 'https://picsum.photos/300/200?random=2',
    categoryId: '1',
    available: true,
    allergens: ['gluten', 'dairy', 'fish'],
  },
  {
    id: 'item-3',
    name: 'French Fries',
    description: 'Crispy golden French fries.',
    price: 4.00,
    imageUrl: 'https://picsum.photos/300/200?random=3',
    categoryId: '5',
    available: true,
  },
  {
    id: 'item-4',
    name: 'Cola',
    description: 'Refreshing carbonated drink.',
    price: 2.50,
    imageUrl: 'https://picsum.photos/300/200?random=4',
    categoryId: '4',
    available: true,
    modifiers: MOCK_MODIFIERS.slice(0, 1), // Only size
  },
  {
    id: 'item-5',
    name: 'Chocolate Lava Cake',
    description: 'Warm chocolate cake with a molten center.',
    price: 7.99,
    imageUrl: 'https://picsum.photos/300/200?random=5',
    categoryId: '3',
    available: true,
    allergens: ['gluten', 'dairy', 'egg'],
  },
  {
    id: 'item-6',
    name: 'Grilled Chicken Sandwich',
    description: 'Marinated chicken breast, lettuce, tomato, and aioli on a bun.',
    price: 11.99,
    imageUrl: 'https://picsum.photos/300/200?random=6',
    categoryId: '2',
    available: true,
    modifiers: MOCK_MODIFIERS.slice(0, 2),
    allergens: ['gluten', 'egg'],
  },
  {
    id: 'item-7',
    name: 'Espresso',
    description: 'Strong, concentrated coffee.',
    price: 3.00,
    imageUrl: 'https://picsum.photos/300/200?random=7',
    categoryId: '4',
    available: true,
  },
  {
    id: 'item-8',
    name: 'Cheesecake',
    description: 'Classic New York style cheesecake with berry compote.',
    price: 6.50,
    imageUrl: 'https://picsum.photos/300/200?random=8',
    categoryId: '3',
    available: true,
    allergens: ['gluten', 'dairy'],
  },
  {
    id: 'item-9',
    name: 'Spaghetti Carbonara',
    description: 'Creamy pasta with pancetta, egg, and parmesan cheese.',
    price: 15.99,
    imageUrl: 'https://picsum.photos/300/200?random=9',
    categoryId: '2',
    available: true,
    allergens: ['gluten', 'dairy', 'egg'],
  },
  {
    id: 'item-10',
    name: 'Onion Rings',
    description: 'Crispy battered onion rings with a side of dipping sauce.',
    price: 5.50,
    imageUrl: 'https://picsum.photos/300/200?random=10',
    categoryId: '5',
    available: true,
    allergens: ['gluten'],
  },
];

let mockTables: Table[] = [
  { id: 'table-1', name: 'Table 1', capacity: 4, status: TableStatus.OCCUPIED, xPos: 50, yPos: 50, width: 80, height: 80, currentOrderId: 'order-1' },
  { id: 'table-2', name: 'Table 2', capacity: 2, status: TableStatus.AVAILABLE, xPos: 150, yPos: 50, width: 60, height: 60 },
  { id: 'table-3', name: 'Table 3', capacity: 6, status: TableStatus.RESERVED, xPos: 250, yPos: 50, width: 100, height: 80 },
  { id: 'table-4', name: 'Bar 1', capacity: 1, status: TableStatus.OCCUPIED, xPos: 50, yPos: 150, width: 50, height: 50, currentOrderId: 'order-2' },
  { id: 'table-5', name: 'Bar 2', capacity: 1, status: TableStatus.AVAILABLE, xPos: 120, yPos: 150, width: 50, height: 50 },
  { id: 'table-6', name: 'Patio 1', capacity: 4, status: TableStatus.CLEANING, xPos: 350, yPos: 150, width: 80, height: 80 },
];

let mockOrders: Order[] = [
  {
    id: 'order-1',
    tableId: 'table-1',
    serverName: 'Alice',
    items: [
      { id: 'orderitem-1-1', menuItemId: 'item-1', name: 'Classic Burger', price: 12.99, quantity: 1, selectedModifiers: [{ groupId: 'cooking_pref', optionId: 'medium', name: 'Medium', price: 0 }] },
      { id: 'orderitem-1-2', menuItemId: 'item-4', name: 'Cola', price: 2.50, quantity: 2, selectedModifiers: [{ groupId: 'size', optionId: 'medium', name: 'Medium', price: 1.5 }] },
    ],
    status: OrderStatus.PREPARING,
    total: 12.99 + (2.50 + 1.50) * 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'order-2',
    tableId: 'table-4',
    serverName: 'Bob',
    items: [
      { id: 'orderitem-2-1', menuItemId: 'item-7', name: 'Espresso', price: 3.00, quantity: 1 },
      { id: 'orderitem-2-2', menuItemId: 'item-8', name: 'Cheesecake', price: 6.50, quantity: 1 },
    ],
    status: OrderStatus.NEW,
    total: 3.00 + 6.50,
    createdAt: new Date(Date.now() - 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 60 * 1000).toISOString(),
  },
];

let mockIngredients: Ingredient[] = [
  { id: 'ing-1', name: 'Beef Patty', stock: 50, unit: 'units', lowStockThreshold: 10 },
  { id: 'ing-2', name: 'Lettuce', stock: 1000, unit: 'g', lowStockThreshold: 200 },
  { id: 'ing-3', name: 'Tomato', stock: 500, unit: 'g', lowStockThreshold: 100 },
  { id: 'ing-4', name: 'Bun', stock: 100, unit: 'units', lowStockThreshold: 20 },
  { id: 'ing-5', name: 'Romaine', stock: 1500, unit: 'g', lowStockThreshold: 300 },
  { id: 'ing-6', name: 'Parmesan', stock: 500, unit: 'g', lowStockThreshold: 100 },
  { id: 'ing-7', name: 'Croutons', stock: 700, unit: 'g', lowStockThreshold: 150 },
  { id: 'ing-8', name: 'Caesar Dressing', stock: 2000, unit: 'ml', lowStockThreshold: 400 },
  { id: 'ing-9', name: 'Potatoes', stock: 5000, unit: 'g', lowStockThreshold: 1000 },
];

let mockRecipes: Recipe[] = [
  {
    id: 'recipe-burger',
    name: 'Classic Burger Recipe',
    ingredients: [
      { ingredientId: 'ing-1', quantity: 1 }, // 1 beef patty
      { ingredientId: 'ing-2', quantity: 50 }, // 50g lettuce
      { ingredientId: 'ing-3', quantity: 30 }, // 30g tomato
      { ingredientId: 'ing-4', quantity: 1 }, // 1 bun
    ],
  },
  {
    id: 'recipe-fries',
    name: 'French Fries Recipe',
    ingredients: [
      { ingredientId: 'ing-9', quantity: 200 }, // 200g potatoes
    ],
  },
];

// --- API Functions ---
const api = {
  // Menu Items
  getMenuItems: async (): Promise<MenuItem[]> => {
    await sleep(500);
    return mockMenuItems;
  },
  getMenuItemById: async (id: string): Promise<MenuItem | undefined> => {
    await sleep(200);
    return mockMenuItems.find((item) => item.id === id);
  },
  createMenuItem: async (item: Omit<MenuItem, 'id'>): Promise<MenuItem> => {
    await sleep(300);
    const newItem = { ...item, id: `item-${Date.now()}`, imageUrl: item.imageUrl || `https://picsum.photos/300/200?random=${Date.now()}` };
    mockMenuItems.push(newItem);
    return newItem;
  },
  updateMenuItem: async (id: string, updates: Partial<MenuItem>): Promise<MenuItem | undefined> => {
    await sleep(300);
    const index = mockMenuItems.findIndex((item) => item.id === id);
    if (index > -1) {
      mockMenuItems[index] = { ...mockMenuItems[index], ...updates };
      return mockMenuItems[index];
    }
    return undefined;
  },
  deleteMenuItem: async (id: string): Promise<boolean> => {
    await sleep(300);
    const initialLength = mockMenuItems.length;
    mockMenuItems = mockMenuItems.filter((item) => item.id !== id);
    return mockMenuItems.length < initialLength;
  },

  // Orders
  getOrders: async (): Promise<Order[]> => {
    await sleep(500);
    return mockOrders;
  },
  getOrderById: async (id: string): Promise<Order | undefined> => {
    await sleep(200);
    return mockOrders.find((order) => order.id === id);
  },
  createOrder: async (order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>): Promise<Order> => {
    await sleep(300);
    const newOrder = {
      ...order,
      id: `order-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: OrderStatus.NEW,
    };
    mockOrders.push(newOrder);
    // If tableId is provided, update table status
    if (newOrder.tableId) {
        const table = mockTables.find(t => t.id === newOrder.tableId);
        if (table) {
            table.status = TableStatus.OCCUPIED;
            table.currentOrderId = newOrder.id;
        }
    }
    return newOrder;
  },
  updateOrder: async (id: string, updates: Partial<Order>): Promise<Order | undefined> => {
    await sleep(300);
    const index = mockOrders.findIndex((order) => order.id === id);
    if (index > -1) {
      const updatedOrder = { ...mockOrders[index], ...updates, updatedAt: new Date().toISOString() };
      mockOrders[index] = updatedOrder;

      // Handle table status updates if order is closed/cancelled
      if (updatedOrder.tableId && (updates.status === OrderStatus.CLOSED || updates.status === OrderStatus.CANCELLED)) {
        const table = mockTables.find(t => t.id === updatedOrder.tableId);
        if (table && table.currentOrderId === updatedOrder.id) {
          table.status = TableStatus.CLEANING; // Or AVAILABLE directly
          table.currentOrderId = undefined;
        }
      }

      return updatedOrder;
    }
    return undefined;
  },
  // Ensure the newItems map correctly creates OrderItem objects
  addItemsToOrder: async (orderId: string, newItems: Omit<OrderItem, 'id'>[]): Promise<Order | undefined> => {
    await sleep(300);
    const order = mockOrders.find((o) => o.id === orderId);
    if (order) {
      // Corrected: Ensure each new item is correctly typed as OrderItem after adding an ID
      const updatedItems: OrderItem[] = newItems.map(item => ({...item, id: `orderitem-${orderId}-${Date.now()}-${Math.random().toString(36).substring(7)}`}));
      order.items = [...order.items, ...updatedItems];
      order.total = order.items.reduce((sum, item) => sum + (item.price + (item.selectedModifiers?.reduce((modSum, mod) => modSum + mod.price, 0) || 0)) * item.quantity, 0);
      order.updatedAt = new Date().toISOString();
      return order;
    }
    return undefined;
  },
  updateOrderItemQuantity: async (orderId: string, orderItemId: string, quantity: number): Promise<Order | undefined> => {
    await sleep(300);
    const order = mockOrders.find((o) => o.id === orderId);
    if (order) {
      const item = order.items.find(i => i.id === orderItemId);
      if (item) {
        item.quantity = quantity;
        order.total = order.items.reduce((sum, i) => sum + (i.price + (i.selectedModifiers?.reduce((modSum, mod) => modSum + mod.price, 0) || 0)) * i.quantity, 0);
        order.updatedAt = new Date().toISOString();
        return order;
      }
    }
    return undefined;
  },
  removeOrderItem: async (orderId: string, orderItemId: string): Promise<Order | undefined> => {
    await sleep(300);
    const order = mockOrders.find((o) => o.id === orderId);
    if (order) {
      order.items = order.items.filter(i => i.id !== orderItemId);
      order.total = order.items.reduce((sum, i) => sum + (i.price + (i.selectedModifiers?.reduce((modSum, mod) => modSum + mod.price, 0) || 0)) * i.quantity, 0);
      order.updatedAt = new Date().toISOString();
      return order;
    }
    return undefined;
  },


  // Tables
  getTables: async (): Promise<Table[]> => {
    await sleep(500);
    return mockTables;
  },
  updateTableStatus: async (id: string, status: TableStatus, currentOrderId?: string): Promise<Table | undefined> => {
    await sleep(300);
    const index = mockTables.findIndex((table) => table.id === id);
    if (index > -1) {
      mockTables[index] = { ...mockTables[index], status, currentOrderId };
      return mockTables[index];
    }
    return undefined;
  },
  updateTablePosition: async (id: string, xPos: number, yPos: number): Promise<Table | undefined> => {
    await sleep(100);
    const index = mockTables.findIndex((table) => table.id === id);
    if (index > -1) {
      mockTables[index] = { ...mockTables[index], xPos, yPos };
      return mockTables[index];
    }
    return undefined;
  },

  // Categories
  getCategories: async (): Promise<Category[]> => {
    await sleep(200);
    return CATEGORIES;
  },

  // Ingredients
  getIngredients: async (): Promise<Ingredient[]> => {
    await sleep(500);
    return mockIngredients;
  },
  updateIngredientStock: async (id: string, newStock: number): Promise<Ingredient | undefined> => {
    await sleep(300);
    const index = mockIngredients.findIndex((ing) => ing.id === id);
    if (index > -1) {
      mockIngredients[index] = { ...mockIngredients[index], stock: newStock };
      return mockIngredients[index];
    }
    return undefined;
  },
  getLowStockIngredients: async (): Promise<Ingredient[]> => {
    await sleep(300);
    return mockIngredients.filter(ing => ing.stock <= ing.lowStockThreshold);
  },

  // Recipes
  getRecipes: async (): Promise<Recipe[]> => {
    await sleep(500);
    return mockRecipes;
  },
  getRecipeById: async (id: string): Promise<Recipe | undefined> => {
    await sleep(200);
    return mockRecipes.find(recipe => recipe.id === id);
  },
};

export default api;