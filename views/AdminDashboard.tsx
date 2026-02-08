// views/AdminDashboard.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
// Added TableStatus to import list
import { Category, Ingredient, MenuItem, Order, OrderStatus, Table, TableStatus } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import api from '../services/mockApiService';
import { DEFAULT_MENU_IMAGE, ORDER_STATUS_MAP } from '../constants';
// Corrected: websocketService is a default export
import websocketService, { simulateOrderUpdate, simulateTableUpdate } from '../services/websocketService';

const AdminDashboard: React.FC = () => {
  const {
    currentUser,
    menuItems,
    categories,
    tables,
    orders,
    ingredients,
    navigateTo,
    setMenuItems,
    setCategories,
    setTables,
    setOrders,
    setIngredients,
    // Corrected: Destructure updateOrderInStore and updateTableInStore
    updateOrderInStore,
    updateTableInStore,
    updateMenuItemInStore,
    updateIngredientInStore,
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'menu', 'inventory', 'orders'

  // Menu Management State
  const [isMenuItemModalOpen, setIsMenuItemModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [menuItemForm, setMenuItemForm] = useState<Partial<MenuItem>>({});

  // Inventory Management State
  const [isIngredientModalOpen, setIsIngredientModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [ingredientForm, setIngredientForm] = useState<Partial<Ingredient>>({});

  // Order List filter
  const [filterOrderStatus, setFilterOrderStatus] = useState<OrderStatus | ''>('');


  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedMenuItems, fetchedCategories, fetchedTables, fetchedOrders, fetchedIngredients] = await Promise.all([
        api.getMenuItems(),
        api.getCategories(),
        api.getTables(),
        api.getOrders(),
        api.getIngredients(),
      ]);
      setMenuItems(fetchedMenuItems);
      setCategories(fetchedCategories);
      setTables(fetchedTables);
      setOrders(fetchedOrders);
      setIngredients(fetchedIngredients);
    } catch (error) {
      console.error('Failed to fetch admin dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setMenuItems, setCategories, setTables, setOrders, setIngredients]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- WebSocket Listener ---
  useEffect(() => {
    const unsubscribe = websocketService.subscribe((message) => {
      if (message.type === 'ORDER_UPDATE' && message.payload) {
        // Corrected: `updateOrderInStore` is now destructured and available
        updateOrderInStore(message.payload as Order);
      } else if (message.type === 'TABLE_UPDATE' && message.payload) {
        // Corrected: `updateTableInStore` is now destructured and available
        updateTableInStore(message.payload as Table);
      }
      // Assuming menu/ingredient updates are less frequent and might be pulled on tab change for simplicity
    });
    return () => unsubscribe();
  }, [updateOrderInStore, updateTableInStore]);


  // --- Menu Item Management ---
  const handleOpenMenuItemModal = (item?: MenuItem) => {
    if (item) {
      setEditingMenuItem(item);
      setMenuItemForm(item);
    } else {
      setEditingMenuItem(null);
      setMenuItemForm({
        name: '', description: '', price: 0, imageUrl: DEFAULT_MENU_IMAGE,
        categoryId: categories[0]?.id || '', available: true
      });
    }
    setIsMenuItemModalOpen(true);
  };

  const handleMenuItemFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { id, value, type } = e.target;
    setMenuItemForm(prev => ({
      ...prev,
      [id]: type === 'number' ? parseFloat(value) : value,
    }));
  };

  const handleToggleMenuItemAvailability = () => {
    setMenuItemForm(prev => ({
      ...prev,
      available: !prev.available,
    }));
  };

  const handleSaveMenuItem = async () => {
    setIsLoading(true);
    try {
      if (editingMenuItem) {
        const updatedItem = await api.updateMenuItem(editingMenuItem.id, menuItemForm);
        if (updatedItem) {
          updateMenuItemInStore(updatedItem); // Update global store
          // Corrected: Explicitly type prev to MenuItem[]
          setMenuItems((prev: MenuItem[]) => prev.map((item: MenuItem) => item.id === updatedItem.id ? updatedItem : item));
        }
      } else {
        const newItem = await api.createMenuItem(menuItemForm as Omit<MenuItem, 'id'>);
        // Corrected: Explicitly type prev to MenuItem[]
        setMenuItems((prev: MenuItem[]) => [...prev, newItem]);
      }
      setIsMenuItemModalOpen(false);
      fetchData(); // Re-fetch to ensure all data is consistent
    } catch (error) {
      console.error('Failed to save menu item:', error);
      alert('Failed to save menu item. Check console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMenuItem = async (id: string) => {
    if (confirm('Are you sure you want to delete this menu item?')) {
      setIsLoading(true);
      try {
        const success = await api.deleteMenuItem(id);
        if (success) {
          // Corrected: Explicitly type prev to MenuItem[]
          setMenuItems((prev: MenuItem[]) => prev.filter((item: MenuItem) => item.id !== id));
          setIsMenuItemModalOpen(false);
        } else {
          alert('Failed to delete menu item.');
        }
      } catch (error) {
        console.error('Failed to delete menu item:', error);
        alert('Failed to delete menu item. Check console for details.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  // --- Inventory Item Management ---
  const handleOpenIngredientModal = (ingredient?: Ingredient) => {
    if (ingredient) {
      setEditingIngredient(ingredient);
      setIngredientForm(ingredient);
    } else {
      setEditingIngredient(null);
      setIngredientForm({
        name: '', stock: 0, unit: 'units', lowStockThreshold: 10
      });
    }
    setIsIngredientModalOpen(true);
  };

  const handleIngredientFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setIngredientForm(prev => ({
      ...prev,
      [id]: type === 'number' ? parseFloat(value) : value,
    }));
  };

  const handleSaveIngredient = async () => {
    if (!ingredientForm.id && !ingredientForm.name) {
      alert('Ingredient name is required.');
      return;
    }
    setIsLoading(true);
    try {
      if (editingIngredient) {
        const updatedIngredient = await api.updateIngredientStock(editingIngredient.id, ingredientForm.stock || 0);
        if (updatedIngredient) {
          updateIngredientInStore(updatedIngredient); // Update global store
          // Corrected: Explicitly type prev to Ingredient[]
          setIngredients((prev: Ingredient[]) => prev.map((ing: Ingredient) => ing.id === updatedIngredient.id ? updatedIngredient : ing));
        }
      } else {
        // Mocking creation for now - actual API would generate ID
        const newIngredient: Ingredient = {
          id: `ing-${Date.now()}`,
          name: ingredientForm.name!,
          stock: ingredientForm.stock || 0,
          unit: ingredientForm.unit || 'units',
          lowStockThreshold: ingredientForm.lowStockThreshold || 0,
        };
        // Corrected: Explicitly type prev to Ingredient[]
        setIngredients((prev: Ingredient[]) => [...prev, newIngredient]);
      }
      setIsIngredientModalOpen(false);
      fetchData(); // Re-fetch to ensure consistency
    } catch (error) {
      console.error('Failed to save ingredient:', error);
      alert('Failed to save ingredient. Check console for details.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredOrders = orders.filter(order =>
    !filterOrderStatus || order.status === filterOrderStatus
  ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()); // Newest first


  if (isLoading) {
    return <LoadingSpinner />;
  }

  // Basic KPI calculations for summary tab
  const totalSales = orders
    .filter(order => order.status === OrderStatus.CLOSED)
    .reduce((sum, order) => sum + order.total, 0);
  const activeOrdersCount = orders.filter(order => order.status !== OrderStatus.CLOSED && order.status !== OrderStatus.CANCELLED).length;
  // Corrected: Use TableStatus enum member
  const availableTablesCount = tables.filter(table => table.status === TableStatus.AVAILABLE).length;
  const lowStockItemsCount = ingredients.filter(ing => ing.stock <= ing.lowStockThreshold).length;

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-full">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-darktext mb-6">
        {currentUser?.role === 'ADMIN' ? 'Admin Dashboard' : 'Manager Dashboard'}
      </h2>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 sticky top-0 bg-gray-50 dark:bg-gray-900 z-10">
        <Button variant={activeTab === 'summary' ? 'primary' : 'ghost'} onClick={() => setActiveTab('summary')} className="rounded-b-none px-6 py-3">Summary</Button>
        <Button variant={activeTab === 'menu' ? 'primary' : 'ghost'} onClick={() => setActiveTab('menu')} className="rounded-b-none px-6 py-3">Menu</Button>
        <Button variant={activeTab === 'inventory' ? 'primary' : 'ghost'} onClick={() => setActiveTab('inventory')} className="rounded-b-none px-6 py-3">Inventory</Button>
        <Button variant={activeTab === 'orders' ? 'primary' : 'ghost'} onClick={() => setActiveTab('orders')} className="rounded-b-none px-6 py-3">Orders</Button>
        <Button variant="ghost" onClick={() => navigateTo('table-management')} className="rounded-b-none px-6 py-3 text-blue-500 hover:text-blue-700">Floor Map</Button>
      </div>

      {/* Tab Content */}
      <div className="mt-4">
        {activeTab === 'summary' && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <p className="text-gray-600 dark:text-gray-400">Total Sales (mock)</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">${totalSales.toFixed(2)}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <p className="text-gray-600 dark:text-gray-400">Active Orders</p>
                <p className="text-3xl font-bold text-primary dark:text-secondary">{activeOrdersCount}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <p className="text-gray-600 dark:text-gray-400">Available Tables</p>
                <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{availableTablesCount}</p>
              </div>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <p className="text-gray-600 dark:text-gray-400">Low Stock Items</p>
                <p className={`text-3xl font-bold ${lowStockItemsCount > 0 ? 'text-red-600' : 'text-green-600'}`}>{lowStockItemsCount}</p>
              </div>
            </div>

            <h3 className="text-2xl font-bold text-gray-900 dark:text-darktext mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Button onClick={() => navigateTo('pos')} variant="primary" size="lg">Go to POS</Button>
              <Button onClick={() => navigateTo('kds')} variant="secondary" size="lg">Go to KDS</Button>
              <Button onClick={() => navigateTo('table-management')} variant="outline" size="lg">Manage Tables</Button>
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-darktext">Menu Management</h3>
              <Button onClick={() => handleOpenMenuItemModal()} variant="primary">Add New Item</Button>
            </div>
            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Available</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {menuItems.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-darktext">{item.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{categories.find(c => c.id === item.categoryId)?.name || 'N/A'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">${item.price.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${item.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {item.available ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button variant="outline" size="sm" onClick={() => handleOpenMenuItemModal(item)} className="mr-2">Edit</Button>
                        <Button variant="danger" size="sm" onClick={() => handleDeleteMenuItem(item.id)}>Delete</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-darktext">Inventory Tracking</h3>
              <Button onClick={() => handleOpenIngredientModal()} variant="primary">Add New Ingredient</Button>
            </div>
            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Unit</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Low Threshold</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {ingredients.map((ing) => (
                    <tr key={ing.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-darktext">{ing.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{ing.stock}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{ing.unit}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{ing.lowStockThreshold}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${ing.stock <= ing.lowStockThreshold ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                          {ing.stock <= ing.lowStockThreshold ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button variant="outline" size="sm" onClick={() => handleOpenIngredientModal(ing)}>Edit Stock</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-darktext">Order History</h3>
              <Select
                id="order-status-filter"
                label="Filter by Status"
                options={[{ value: '', label: 'All Statuses' }, ...Object.values(OrderStatus).map(s => ({ value: s, label: ORDER_STATUS_MAP[s] }))]}
                value={filterOrderStatus}
                onChange={(e) => setFilterOrderStatus(e.target.value as OrderStatus | '')}
                className="w-48"
              />
            </div>
            <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Order ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Table/Customer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-darktext">#{order.id.split('-')[1]}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{order.tableId ? `Table ${order.tableId.split('-')[1]}` : order.customerName || 'Walk-in'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">${order.total.toFixed(2)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                          ${order.status === OrderStatus.CLOSED ? 'bg-green-100 text-green-800' : ''}
                          ${order.status === OrderStatus.CANCELLED ? 'bg-red-100 text-red-800' : ''}
                          ${order.status === OrderStatus.NEW ? 'bg-blue-100 text-blue-800' : ''}
                          ${order.status === OrderStatus.PREPARING || order.status === OrderStatus.READY || order.status === OrderStatus.SERVED ? 'bg-yellow-100 text-yellow-800' : ''}
                          dark:bg-opacity-20 dark:text-opacity-90
                        `}>
                          {ORDER_STATUS_MAP[order.status]}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{new Date(order.createdAt).toLocaleString()}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Button variant="outline" size="sm" onClick={() => { /* View Order Details */ alert(`Viewing order ${order.id}`); }}>View</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Menu Item Edit/Add Modal */}
      <Modal
        isOpen={isMenuItemModalOpen}
        onClose={() => setIsMenuItemModalOpen(false)}
        title={editingMenuItem ? `Edit ${editingMenuItem.name}` : 'Add New Menu Item'}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsMenuItemModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            {editingMenuItem && (
              <Button variant="danger" onClick={() => handleDeleteMenuItem(editingMenuItem.id)} className="mr-2">
                Delete
              </Button>
            )}
            <Button onClick={handleSaveMenuItem}>
              {editingMenuItem ? 'Save Changes' : 'Add Item'}
            </Button>
          </>
        }
      >
        <Input id="name" label="Item Name" value={menuItemForm.name || ''} onChange={handleMenuItemFormChange} className="mb-3" />
        <Input id="description" label="Description" value={menuItemForm.description || ''} onChange={handleMenuItemFormChange} className="mb-3" />
        <Input id="price" label="Price" type="number" value={menuItemForm.price || 0} onChange={handleMenuItemFormChange} className="mb-3" step="0.01" />
        <Input id="imageUrl" label="Image URL" value={menuItemForm.imageUrl || ''} onChange={handleMenuItemFormChange} className="mb-3" />
        <Select
          id="categoryId"
          label="Category"
          options={categories.map(c => ({ value: c.id, label: c.name }))}
          value={menuItemForm.categoryId || categories[0]?.id || ''}
          onChange={handleMenuItemFormChange}
          className="mb-3"
        />
        <div className="flex items-center mb-4">
          <input
            type="checkbox"
            id="available"
            checked={menuItemForm.available || false}
            onChange={handleToggleMenuItemAvailability}
            className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
          />
          <label htmlFor="available" className="ml-2 block text-sm text-gray-900 dark:text-darktext">
            Available for Sale
          </label>
        </div>
      </Modal>

      {/* Ingredient Edit/Add Modal */}
      <Modal
        isOpen={isIngredientModalOpen}
        onClose={() => setIsIngredientModalOpen(false)}
        title={editingIngredient ? `Edit Stock for ${editingIngredient.name}` : 'Add New Ingredient'}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsIngredientModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={handleSaveIngredient}>
              {editingIngredient ? 'Update Stock' : 'Add Ingredient'}
            </Button>
          </>
        }
      >
        {!editingIngredient && (
          <Input id="name" label="Ingredient Name" value={ingredientForm.name || ''} onChange={handleIngredientFormChange} className="mb-3" />
        )}
        <Input id="stock" label="Current Stock" type="number" value={ingredientForm.stock || 0} onChange={handleIngredientFormChange} className="mb-3" />
        <Input id="unit" label="Unit (e.g., g, ml, units)" value={ingredientForm.unit || 'units'} onChange={handleIngredientFormChange} className="mb-3" />
        <Input id="lowStockThreshold" label="Low Stock Threshold" type="number" value={ingredientForm.lowStockThreshold || 0} onChange={handleIngredientFormChange} className="mb-3" />
      </Modal>
    </div>
  );
};

export default AdminDashboard;