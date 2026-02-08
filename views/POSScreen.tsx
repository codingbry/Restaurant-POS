// views/POSScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
// Added Table, ModifierOption, TableStatus imports
import { MenuItem, Order, OrderItem, ModifierGroup, SelectedModifier, Category, OrderStatus, Table, ModifierOption, TableStatus } from '../types';
import MenuItemCard from '../components/MenuItemCard';
import OrderSummary from '../components/OrderSummary';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/mockApiService';
// Corrected: websocketService is a default export
import websocketService, { simulateOrderUpdate, simulateTableUpdate } from '../services/websocketService';

const POSScreen: React.FC = () => {
  const {
    currentUser,
    activeOrderId,
    menuItems,
    categories,
    tables,
    orders,
    setActiveOrderId,
    setMenuItems,
    setCategories,
    setTables,
    setOrders,
    updateOrderInStore,
    updateTableInStore,
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
  const [selectedMenuItemForModifiers, setSelectedMenuItemForModifiers] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<SelectedModifier[]>([]);
  const [isTableSelectModalOpen, setIsTableSelectModalOpen] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD' | 'GCASH'>('CASH');

  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedMenuItems, fetchedCategories, fetchedTables, fetchedOrders] = await Promise.all([
        api.getMenuItems(),
        api.getCategories(),
        api.getTables(),
        api.getOrders(),
      ]);
      setMenuItems(fetchedMenuItems);
      setCategories(fetchedCategories);
      setTables(fetchedTables);
      setOrders(fetchedOrders);
    } catch (error) {
      console.error('Failed to fetch initial POS data:', error);
      // Handle error gracefully, e.g., show an error message
    } finally {
      setIsLoading(false);
    }
  }, [setMenuItems, setCategories, setTables, setOrders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- WebSocket Listener ---
  useEffect(() => {
    const unsubscribe = websocketService.subscribe((message) => {
      if (message.type === 'ORDER_UPDATE' && message.payload) {
        updateOrderInStore(message.payload as Order);
        if (activeOrderId === message.payload.id) {
          setCurrentOrder(message.payload as Order);
        }
      } else if (message.type === 'TABLE_UPDATE' && message.payload) {
        // Corrected: Type assertion for payload
        updateTableInStore(message.payload as Table);
      }
    });
    return () => unsubscribe();
  }, [activeOrderId, updateOrderInStore, updateTableInStore]);

  // --- Current Order Management ---
  useEffect(() => {
    if (activeOrderId) {
      const order = orders.find((o) => o.id === activeOrderId);
      setCurrentOrder(order || null);
    } else {
      setCurrentOrder(null);
    }
  }, [activeOrderId, orders]);

  const createNewOrder = async (tableId?: string) => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const newOrder = await api.createOrder({
        serverName: currentUser.name,
        items: [],
        total: 0,
        status: OrderStatus.NEW,
        tableId: tableId,
      });
      setOrders([...orders, newOrder]);
      setActiveOrderId(newOrder.id);
      setCurrentOrder(newOrder);
      if (tableId) {
        const table = tables.find(t => t.id === tableId);
        if (table) {
          // Corrected: Use TableStatus enum member
          const updatedTable = await api.updateTableStatus(tableId, TableStatus.OCCUPIED, newOrder.id);
          if (updatedTable) updateTableInStore(updatedTable);
          simulateTableUpdate(updatedTable || table);
        }
      }
      simulateOrderUpdate(newOrder);
    } catch (error) {
      console.error('Failed to create new order:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearOrder = () => {
    setActiveOrderId(null);
    setCurrentOrder(null);
  };

  // --- Add to Order Flow ---
  const handleAddToCart = (item: MenuItem) => {
    if (item.modifiers && item.modifiers.length > 0) {
      setSelectedMenuItemForModifiers(item);
      setSelectedModifiers([]);
      setIsModifierModalOpen(true);
    } else {
      addOrUpdateItemInOrder(item, [], 1);
    }
  };

  const addOrUpdateItemInOrder = async (
    menuItem: MenuItem,
    modifiers: SelectedModifier[],
    quantity: number,
  ) => {
    if (!currentUser) return;

    if (!currentOrder) {
      // If no active order, create one (without a table initially)
      const newOrder = await api.createOrder({
        serverName: currentUser.name,
        items: [],
        total: 0,
        status: OrderStatus.NEW,
      });
      setOrders([...orders, newOrder]);
      setActiveOrderId(newOrder.id);
      setCurrentOrder(newOrder);
      simulateOrderUpdate(newOrder);
    }

    const orderToUpdate = currentOrder || orders.find(o => o.id === activeOrderId);
    if (!orderToUpdate) {
      console.error('No order to add item to.');
      return;
    }

    const itemPrice = menuItem.price + (modifiers?.reduce((sum, mod) => sum + mod.price, 0) || 0);

    const newItem: Omit<OrderItem, 'id'> = {
      menuItemId: menuItem.id,
      name: menuItem.name,
      price: itemPrice,
      quantity: quantity,
      selectedModifiers: modifiers,
    };

    let updatedOrder: Order | undefined;
    if (currentOrder && activeOrderId) {
      // Logic to check if an identical item (menu item + modifiers) already exists
      const existingItemIndex = currentOrder.items.findIndex(
        (orderItem) =>
          orderItem.menuItemId === menuItem.id &&
          JSON.stringify(orderItem.selectedModifiers) === JSON.stringify(modifiers)
      );

      if (existingItemIndex > -1) {
        // Update quantity of existing item
        const existingOrderItem = currentOrder.items[existingItemIndex];
        updatedOrder = await api.updateOrderItemQuantity(activeOrderId, existingOrderItem.id, existingOrderItem.quantity + quantity);
      } else {
        // Add new item
        updatedOrder = await api.addItemsToOrder(activeOrderId, [newItem]);
      }
    } else {
      // Case where currentOrder was just created (handled above)
      updatedOrder = await api.addItemsToOrder(orderToUpdate.id, [newItem]);
    }

    if (updatedOrder) {
      updateOrderInStore(updatedOrder);
      setCurrentOrder(updatedOrder);
      simulateOrderUpdate(updatedOrder);
    }
  };

  const handleApplyModifiers = () => {
    if (selectedMenuItemForModifiers) {
      addOrUpdateItemInOrder(selectedMenuItemForModifiers, selectedModifiers, 1);
      setIsModifierModalOpen(false);
      setSelectedMenuItemForModifiers(null);
      setSelectedModifiers([]);
    }
  };

  const handleModifierSelection = (groupId: string, option: ModifierOption) => {
    const group = selectedMenuItemForModifiers?.modifiers?.find((m) => m.id === groupId);
    if (!group) return;

    setSelectedModifiers((prev) => {
      const newModifiers = prev.filter((mod) => mod.groupId !== groupId); // Remove existing selections for this group

      // If option is already selected for this group and it's not multi-select, deselect
      const isAlreadySelected = prev.some(mod => mod.groupId === groupId && mod.optionId === option.id);
      if (group.maxSelections === 1 && isAlreadySelected) {
        return newModifiers; // Deselect
      }

      // Add new selection
      return [
        ...newModifiers,
        { groupId: groupId, optionId: option.id, name: option.name, price: option.price },
      ];
    });
  };

  // --- Order Item Actions ---
  const handleUpdateOrderItem = async (orderItemId: string, quantity: number) => {
    if (!activeOrderId || !currentOrder) return;
    if (quantity <= 0) {
      handleRemoveOrderItem(orderItemId); // Remove if quantity is 0 or less
      return;
    }
    const updatedOrder = await api.updateOrderItemQuantity(activeOrderId, orderItemId, quantity);
    if (updatedOrder) {
      updateOrderInStore(updatedOrder);
      setCurrentOrder(updatedOrder);
      simulateOrderUpdate(updatedOrder);
    }
  };

  const handleRemoveOrderItem = async (orderItemId: string) => {
    if (!activeOrderId || !currentOrder) return;
    const updatedOrder = await api.removeOrderItem(activeOrderId, orderItemId);
    if (updatedOrder) {
      updateOrderInStore(updatedOrder);
      setCurrentOrder(updatedOrder);
      simulateOrderUpdate(updatedOrder);
    }
  };

  // --- Filtered Menu Items ---
  const filteredMenuItems = menuItems
    .filter((item) => !selectedCategory || item.categoryId === selectedCategory)
    .filter((item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // --- Payment Flow ---
  const handleCheckout = (order: Order) => {
    setCurrentOrder(order); // Ensure currentOrder is the one being checked out
    setPaymentAmount(order.total);
    setIsPaymentModalOpen(true);
  };

  const handleProcessPayment = async () => {
    if (!currentOrder) return;

    // Simulate payment processing (GCash, Card, Cash)
    alert(`Processing $${paymentAmount.toFixed(2)} payment for order ${currentOrder.id} via ${paymentMethod}...`);

    try {
      // In a real app, this would involve a secure payment gateway integration
      // GCash API integration would happen on the backend, this is just a frontend simulation
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate payment delay

      const paymentResult = {
        success: true,
        transactionId: `txn-${Date.now()}`,
      };

      if (paymentResult.success) {
        // Update order status to closed
        const updatedOrder = await api.updateOrder(currentOrder.id, {
          status: OrderStatus.CLOSED,
        });

        if (updatedOrder) {
          updateOrderInStore(updatedOrder);
          simulateOrderUpdate(updatedOrder);

          // If order was assigned to a table, update table status
          if (currentOrder.tableId) {
            const table = tables.find(t => t.id === currentOrder.tableId);
            if (table) {
              // Corrected: Use TableStatus enum member
              const updatedTable = await api.updateTableStatus(currentOrder.tableId, TableStatus.CLEANING, undefined);
              if (updatedTable) updateTableInStore(updatedTable);
              simulateTableUpdate(updatedTable || table);
            }
          }
          alert(`Payment successful! Order ${currentOrder.id} closed.`);
          setIsPaymentModalOpen(false);
          handleClearOrder(); // Clear the current order from the POS screen
        } else {
          alert('Payment processed, but failed to update order status.');
        }
      } else {
        alert('Payment failed. Please try again.');
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      alert('An error occurred during payment processing.');
    }
  };


  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* Menu & Filters (Left/Top Section) */}
      <div className="flex-1 p-4 bg-gray-50 dark:bg-gray-900 overflow-y-auto md:w-2/3 lg:w-3/4">
        <div className="flex flex-col sm:flex-row mb-4 gap-2">
          <Input
            id="search-menu"
            placeholder="Search menu items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Select
            id="category-filter"
            options={[{ value: '', label: 'All Categories' }, ...categories.map(c => ({ value: c.id, label: c.name }))]}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredMenuItems.map((item) => (
            <MenuItemCard key={item.id} item={item} onAddToCart={handleAddToCart} />
          ))}
          {filteredMenuItems.length === 0 && (
            <p className="text-gray-500 dark:text-gray-400 col-span-full text-center">No menu items found.</p>
          )}
        </div>
      </div>

      {/* Order Summary (Right/Bottom Section) */}
      <div className="md:w-1/3 lg:w-1/4 bg-white dark:bg-gray-800 p-4 shadow-xl flex flex-col h-full md:h-auto md:max-h-full">
        <div className="mb-4">
          {!activeOrderId && (
            <div className="flex flex-col space-y-2">
              <Button onClick={() => createNewOrder()} variant="primary" className="w-full">
                New Order (Walk-in)
              </Button>
              <Button onClick={() => setIsTableSelectModalOpen(true)} variant="secondary" className="w-full">
                New Order (Table)
              </Button>
              {orders.filter(o => o.status !== OrderStatus.CLOSED && o.status !== OrderStatus.CANCELLED).length > 0 && (
                <Button variant="outline" onClick={() => setActiveOrderId(prompt('Enter existing order ID:') || null)}>
                  Load Existing Order
                </Button>
              )}
            </div>
          )}
        </div>

        <OrderSummary
          currentOrder={currentOrder}
          onCheckout={handleCheckout}
          onClearOrder={handleClearOrder}
          onUpdateOrderItem={handleUpdateOrderItem}
          onRemoveOrderItem={handleRemoveOrderItem}
        />
      </div>

      {/* Modifier Selection Modal */}
      <Modal
        isOpen={isModifierModalOpen}
        onClose={() => {
          setIsModifierModalOpen(false);
          setSelectedMenuItemForModifiers(null);
          setSelectedModifiers([]);
        }}
        title={`Customize ${selectedMenuItemForModifiers?.name || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsModifierModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={handleApplyModifiers}>Add to Order</Button>
          </>
        }
      >
        {selectedMenuItemForModifiers?.modifiers?.map((group) => (
          <div key={group.id} className="mb-4 p-3 border rounded-lg dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <h4 className="font-semibold text-lg text-gray-900 dark:text-darktext mb-2">
              {group.name} {group.isRequired && <span className="text-red-500 text-sm">*</span>}
            </h4>
            <div className="flex flex-wrap gap-2">
              {group.options.map((option) => {
                const isSelected = selectedModifiers.some(
                  (mod) => mod.groupId === group.id && mod.optionId === option.id
                );
                return (
                  <Button
                    key={option.id}
                    variant={isSelected ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => handleModifierSelection(group.id, option)}
                  >
                    {option.name} {option.price > 0 ? `($${option.price.toFixed(2)})` : ''}
                  </Button>
                );
              })}
            </div>
          </div>
        ))}
      </Modal>

      {/* Table Selection Modal */}
      <Modal
        isOpen={isTableSelectModalOpen}
        onClose={() => setIsTableSelectModalOpen(false)}
        title="Select Table for New Order"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsTableSelectModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={() => { createNewOrder(selectedTableId); setIsTableSelectModalOpen(false); }} disabled={!selectedTableId}>
              Create Order
            </Button>
          </>
        }
      >
        <Select
          id="select-table"
          label="Available Tables"
          options={tables
            .filter(t => t.status === TableStatus.AVAILABLE) // Corrected: Use TableStatus enum member
            .map(t => ({ value: t.id, label: `${t.name} (Capacity: ${t.capacity})` }))}
          value={selectedTableId}
          onChange={(e) => setSelectedTableId(e.target.value)}
        />
        {tables.filter(t => t.status === TableStatus.AVAILABLE).length === 0 && ( // Corrected: Use TableStatus enum member
          <p className="text-red-500 dark:text-red-400">No tables currently available.</p>
        )}
      </Modal>

      {/* Payment Modal */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Process Payment"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={handleProcessPayment}>
              Pay Now (${currentOrder?.total.toFixed(2) || '0.00'})
            </Button>
          </>
        }
      >
        <p className="text-lg font-bold mb-4 text-gray-900 dark:text-darktext">
          Order Total: ${currentOrder?.total.toFixed(2) || '0.00'}
        </p>
        <Input
          id="payment-amount"
          label="Amount Received"
          type="number"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(parseFloat(e.target.value))}
          step="0.01"
          className="mb-4"
        />
        <Select
          id="payment-method"
          label="Payment Method"
          options={[
            { value: 'CASH', label: 'Cash' },
            { value: 'CARD', label: 'Card (EMV/NFC)' },
            { value: 'GCASH', label: 'GCash' },
          ]}
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value as 'CASH' | 'CARD' | 'GCASH')}
          className="mb-4"
        />
        {paymentMethod === 'CASH' && (
          <p className="text-gray-700 dark:text-gray-300">
            Change Due: ${(paymentAmount - (currentOrder?.total || 0)).toFixed(2)}
          </p>
        )}
        {paymentMethod === 'GCASH' && (
          <div className="bg-blue-50 dark:bg-blue-900 p-3 rounded-md border border-blue-200 dark:border-blue-700">
            <p className="font-semibold text-blue-800 dark:text-blue-200 mb-2">GCash Integration:</p>
            <p className="text-sm text-blue-700 dark:text-blue-300">
              In a real application, scanning a QR code or entering a mobile number would initiate a GCash API payment request. This would typically involve a server-side call and a callback for payment confirmation.
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
              (Mocking GCash payment flow here)
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default POSScreen;