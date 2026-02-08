// views/KioskOrderView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
// Added ModifierOption to import list
import { MenuItem, Order, OrderItem, ModifierGroup, SelectedModifier, Category, OrderStatus, ModifierOption } from '../types';
import MenuItemCard from '../components/MenuItemCard';
import Button from '../components/Button';
import Input from '../components/Input';
import Modal from '../components/Modal';
import Select from '../components/Select';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/mockApiService';
import { simulateOrderUpdate } from '../services/websocketService';

const KioskOrderView: React.FC = () => {
  const {
    menuItems,
    categories,
    orders,
    setMenuItems,
    setCategories,
    setOrders,
    updateOrderInStore,
  } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [currentKioskOrder, setCurrentKioskOrder] = useState<Order | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
  const [selectedMenuItemForModifiers, setSelectedMenuItemForModifiers] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<SelectedModifier[]>([]);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<string | null>(null);
  const [itemQuantity, setItemQuantity] = useState<number>(1);


  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedMenuItems, fetchedCategories] = await Promise.all([
        api.getMenuItems(),
        api.getCategories(),
      ]);
      setMenuItems(fetchedMenuItems);
      setCategories(fetchedCategories);
    } catch (error) {
      console.error('Failed to fetch initial Kiosk data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setMenuItems, setCategories]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- Current Order Management (Kiosk specific) ---
  const calculateItemTotal = (item: OrderItem) => {
    const modifierPrice = item.selectedModifiers?.reduce((sum, mod) => sum + mod.price, 0) || 0;
    return (item.price + modifierPrice) * item.quantity;
  };

  const calculateOrderTotal = (order: Order | null) => {
    if (!order) return 0;
    return order.items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const handleClearOrder = () => {
    setCurrentKioskOrder(null);
    setOrderConfirmation(null);
  };

  const addOrUpdateItemInOrder = async (
    menuItem: MenuItem,
    modifiers: SelectedModifier[],
    quantity: number,
  ) => {
    let orderToUpdate: Order | null = currentKioskOrder;
    if (!orderToUpdate) {
      // If no active order, create one for kiosk (customer)
      orderToUpdate = await api.createOrder({
        customerName: 'Kiosk Customer', // Placeholder customer
        items: [],
        total: 0,
        status: OrderStatus.NEW,
        tableId: undefined, // Kiosk orders don't have tables by default
      });
      setOrders([...orders, orderToUpdate]); // Add to global orders
      setCurrentKioskOrder(orderToUpdate);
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
    const currentItems = orderToUpdate.items;

    // Logic to check if an identical item (menu item + modifiers) already exists
    const existingItemIndex = currentItems.findIndex(
      (orderItem) =>
        orderItem.menuItemId === menuItem.id &&
        JSON.stringify(orderItem.selectedModifiers) === JSON.stringify(modifiers)
    );

    if (existingItemIndex > -1) {
      // Update quantity of existing item
      const existingOrderItem = currentItems[existingItemIndex];
      updatedOrder = await api.updateOrderItemQuantity(orderToUpdate.id, existingOrderItem.id, existingOrderItem.quantity + quantity);
    } else {
      // Add new item
      updatedOrder = await api.addItemsToOrder(orderToUpdate.id, [newItem]);
    }

    if (updatedOrder) {
      updateOrderInStore(updatedOrder); // Update in global store
      setCurrentKioskOrder(updatedOrder);
      simulateOrderUpdate(updatedOrder);
    }
  };


  const handleAddToCart = (item: MenuItem) => {
    setItemQuantity(1); // Reset quantity for new item selection
    if (item.modifiers && item.modifiers.length > 0) {
      setSelectedMenuItemForModifiers(item);
      setSelectedModifiers([]);
      setIsModifierModalOpen(true);
    } else {
      addOrUpdateItemInOrder(item, [], 1);
    }
  };

  const handleApplyModifiers = () => {
    if (selectedMenuItemForModifiers) {
      addOrUpdateItemInOrder(selectedMenuItemForModifiers, selectedModifiers, itemQuantity);
      setIsModifierModalOpen(false);
      setSelectedMenuItemForModifiers(null);
      setSelectedModifiers([]);
      setItemQuantity(1);
    }
  };

  const handleModifierSelection = (groupId: string, option: ModifierOption) => {
    const group = selectedMenuItemForModifiers?.modifiers?.find((m) => m.id === groupId);
    if (!group) return;

    setSelectedModifiers((prev) => {
      const isSelected = prev.some((mod) => mod.groupId === groupId && mod.optionId === option.id);
      let newModifiers = prev.filter((mod) => mod.groupId === groupId && mod.optionId !== option.id); // Filter out other options in this group, but keep selected current one if multi-select

      if (group.maxSelections > 1) { // Multi-select
        if (!isSelected) { // If not selected, add it (if max selections not reached)
          if (newModifiers.length < group.maxSelections) {
            newModifiers.push({ groupId: groupId, optionId: option.id, name: option.name, price: option.price });
          } else {
            alert(`You can select a maximum of ${group.maxSelections} options for ${group.name}.`);
          }
        }
        // Combine modifiers from other groups with the updated modifiers for the current group
        return [...prev.filter(mod => mod.groupId !== groupId), ...newModifiers];
      } else { // Single-select
        if (!isSelected) { // If not selected, select it
          return [
            ...prev.filter((mod) => mod.groupId !== groupId), // Remove all existing from this group
            { groupId: groupId, optionId: option.id, name: option.name, price: option.price },
          ];
        } else { // If already selected, deselect it
          return prev.filter((mod) => mod.optionId !== option.id); // Remove only this specific option
        }
      }
    });
  };

  // --- Order Item Actions ---
  const handleUpdateOrderItemQuantity = async (orderItemId: string, newQuantity: number) => {
    if (!currentKioskOrder) return;
    if (newQuantity <= 0) {
      handleRemoveOrderItem(orderItemId);
      return;
    }
    const updatedOrder = await api.updateOrderItemQuantity(currentKioskOrder.id, orderItemId, newQuantity);
    if (updatedOrder) {
      updateOrderInStore(updatedOrder);
      setCurrentKioskOrder(updatedOrder);
      simulateOrderUpdate(updatedOrder);
    }
  };

  const handleRemoveOrderItem = async (orderItemId: string) => {
    if (!currentKioskOrder) return;
    const updatedOrder = await api.removeOrderItem(currentKioskOrder.id, orderItemId);
    if (updatedOrder) {
      updateOrderInStore(updatedOrder);
      setCurrentKioskOrder(updatedOrder);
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

  const handleKioskCheckout = () => {
    if (currentKioskOrder && currentKioskOrder.items.length > 0) {
      setIsCheckoutModalOpen(true);
    } else {
      alert('Your cart is empty!');
    }
  };

  const handlePlaceOrder = async () => {
    if (!currentKioskOrder) return;

    // Simulate payment (cash or card)
    alert(`Order ${currentKioskOrder.id} placed! Proceeding to payment.`);

    try {
      // In a real Kiosk, this would integrate with a payment terminal.
      // For now, we simulate a successful payment and update order status.
      const updatedOrder = await api.updateOrder(currentKioskOrder.id, {
        status: OrderStatus.PREPARING, // Send to kitchen
      });

      if (updatedOrder) {
        updateOrderInStore(updatedOrder);
        simulateOrderUpdate(updatedOrder);
        setOrderConfirmation(updatedOrder.id);
        setIsCheckoutModalOpen(false);
      } else {
        alert('Failed to place order after simulated payment.');
      }
    } catch (error) {
      console.error('Kiosk order placement error:', error);
      alert('An error occurred while placing your order.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      <div className="flex-1 overflow-y-auto p-4">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-darktext mb-6">
          Welcome! Place Your Order
        </h2>

        {orderConfirmation ? (
          <div className="flex flex-col items-center justify-center h-full">
            <h3 className="text-4xl font-bold text-green-600 mb-4">Order Placed!</h3>
            <p className="text-xl text-gray-800 dark:text-darktext mb-6">
              Your order ID is: <span className="font-mono text-primary">{orderConfirmation}</span>
            </p>
            <p className="text-lg text-gray-600 dark:text-gray-400 text-center max-w-lg">
              Please proceed to the cashier for payment or wait for your order number to be called.
            </p>
            <Button onClick={handleClearOrder} className="mt-8 px-8 py-3" size="lg">
              Start New Order
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row mb-4 gap-2">
              <Input
                id="kiosk-search-menu"
                placeholder="Search menu items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1"
              />
              <Select
                id="kiosk-category-filter"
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
          </>
        )}
      </div>

      {!orderConfirmation && (
        <div className="sticky bottom-0 bg-white dark:bg-gray-800 p-4 shadow-2xl border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-semibold text-gray-900 dark:text-darktext">
              Items: {currentKioskOrder?.items.reduce((sum, item) => sum + item.quantity, 0) || 0}
            </span>
            <span className="text-xl font-bold text-primary dark:text-secondary">
              Total: ${calculateOrderTotal(currentKioskOrder).toFixed(2)}
            </span>
          </div>
          <Button onClick={handleKioskCheckout} className="w-full py-3" size="lg" disabled={!currentKioskOrder || currentKioskOrder.items.length === 0}>
            Checkout
          </Button>
        </div>
      )}

      {/* Modifier Selection Modal */}
      <Modal
        isOpen={isModifierModalOpen}
        onClose={() => {
          setIsModifierModalOpen(false);
          setSelectedMenuItemForModifiers(null);
          setSelectedModifiers([]);
          setItemQuantity(1);
        }}
        title={`Customize ${selectedMenuItemForModifiers?.name || ''}`}
        footer={
          <>
            <div className="flex items-center space-x-2 mr-4">
              <Button variant="outline" onClick={() => setItemQuantity(Math.max(1, itemQuantity - 1))}>-</Button>
              <span className="font-semibold text-lg dark:text-darktext">{itemQuantity}</span>
              <Button variant="outline" onClick={() => setItemQuantity(itemQuantity + 1)}>+</Button>
            </div>
            <Button variant="outline" onClick={() => setIsModifierModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={handleApplyModifiers}>Add {itemQuantity > 1 ? `(${itemQuantity})` : ''} to Cart</Button>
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
                    size="md"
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

      {/* Checkout Modal */}
      <Modal
        isOpen={isCheckoutModalOpen}
        onClose={() => setIsCheckoutModalOpen(false)}
        title="Review Your Order"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsCheckoutModalOpen(false)} className="mr-2">
              Keep Shopping
            </Button>
            <Button onClick={handlePlaceOrder} className="py-2 px-6" size="lg">
              Place Order & Pay
            </Button>
          </>
        }
      >
        {currentKioskOrder && currentKioskOrder.items.length > 0 ? (
          <div className="max-h-96 overflow-y-auto pr-2">
            {currentKioskOrder.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                <div className="flex-1">
                  <p className="font-semibold text-lg text-gray-900 dark:text-darktext">
                    {item.quantity} x {item.name}
                  </p>
                  {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                    <ul className="text-sm text-gray-500 dark:text-gray-400 pl-4">
                      {item.selectedModifiers.map((mod) => (
                        <li key={mod.optionId}>
                          + {mod.name} {mod.price > 0 ? `($${mod.price.toFixed(2)})` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                  {item.notes && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 italic">
                      Note: {item.notes}
                    </p>
                  )}
                  <div className="flex space-x-2 mt-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-0 text-primary hover:text-orange-600"
                      onClick={() => handleUpdateOrderItemQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      -
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-0 text-primary hover:text-orange-600"
                      onClick={() => handleUpdateOrderItemQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="p-0 text-red-500 hover:text-red-600"
                      onClick={() => handleRemoveOrderItem(item.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
                <span className="font-bold text-lg text-gray-900 dark:text-darktext">
                  ${calculateItemTotal(item).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 dark:text-gray-400">Your cart is empty.</p>
        )}

        <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <span className="text-2xl font-semibold text-gray-900 dark:text-darktext">Total:</span>
          <span className="text-3xl font-bold text-primary dark:text-secondary">
            ${calculateOrderTotal(currentKioskOrder).toFixed(2)}
          </span>
        </div>
      </Modal>
    </div>
  );
};

export default KioskOrderView;