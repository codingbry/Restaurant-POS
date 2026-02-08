// store.ts
import { create } from 'zustand';
import { User, UserRole, Order, Table, MenuItem, Category, Ingredient } from './types';

interface AppState {
  currentUser: User | null;
  currentView: string; // e.g., 'pos', 'kds', 'tables', 'kiosk', 'admin'
  activeOrderId: string | null;
  menuItems: MenuItem[];
  categories: Category[];
  tables: Table[];
  orders: Order[];
  ingredients: Ingredient[];
  setOrders: (orders: Order[]) => void;
  setTables: (tables: Table[]) => void;
  setMenuItems: (items: MenuItem[]) => void;
  setCategories: (categories: Category[]) => void;
  setIngredients: (ingredients: Ingredient[]) => void;
  login: (user: User) => void;
  logout: () => void;
  navigateTo: (view: string) => void;
  setActiveOrderId: (orderId: string | null) => void;
  updateOrderInStore: (updatedOrder: Order) => void;
  updateTableInStore: (updatedTable: Table) => void;
  updateMenuItemInStore: (updatedItem: MenuItem) => void;
  updateIngredientInStore: (updatedIngredient: Ingredient) => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: null,
  currentView: 'auth', // Default to auth screen
  activeOrderId: null,
  menuItems: [],
  categories: [],
  tables: [],
  orders: [],
  ingredients: [],

  setOrders: (orders) => set({ orders }),
  setTables: (tables) => set({ tables }),
  setMenuItems: (items) => set({ menuItems: items }),
  setCategories: (categories) => set({ categories }),
  setIngredients: (ingredients) => set({ ingredients }),

  login: (user) => {
    let initialView = 'pos';
    switch (user.role) {
      case UserRole.ADMIN:
      case UserRole.MANAGER:
        initialView = 'admin';
        break;
      case UserRole.KITCHEN:
        initialView = 'kds';
        break;
      case UserRole.BARTENDER:
        initialView = 'kds'; // Bartenders also use KDS
        break;
      case UserRole.CUSTOMER:
        initialView = 'kiosk';
        break;
      case UserRole.SERVER:
      case UserRole.CASHIER:
      default:
        initialView = 'pos';
        break;
    }
    set({ currentUser: user, currentView: initialView });
  },
  logout: () => set({ currentUser: null, currentView: 'auth', activeOrderId: null }),
  navigateTo: (view) => set({ currentView: view }),
  setActiveOrderId: (orderId) => set({ activeOrderId: orderId }),
  updateOrderInStore: (updatedOrder) =>
    set((state) => ({
      orders: state.orders.map((order) =>
        order.id === updatedOrder.id ? updatedOrder : order
      ),
    })),
  updateTableInStore: (updatedTable) =>
    set((state) => ({
      tables: state.tables.map((table) =>
        table.id === updatedTable.id ? updatedTable : table
      ),
    })),
  updateMenuItemInStore: (updatedItem) =>
    set((state) => ({
      menuItems: state.menuItems.map((item) =>
        item.id === updatedItem.id ? updatedItem : item
      ),
    })),
  updateIngredientInStore: (updatedIngredient) =>
    set((state) => ({
      ingredients: state.ingredients.map((ing) =>
        ing.id === updatedIngredient.id ? updatedIngredient : ing
      ),
    })),
}));
