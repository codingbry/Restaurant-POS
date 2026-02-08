// components/OrderSummary.tsx
import React, { useState } from 'react';
import { Order, OrderItem, ModifierOption, SelectedModifier, TableStatus, OrderStatus } from '../types'; // Added TableStatus and OrderStatus
import Button from './Button';
import Input from './Input';
import Modal from './Modal';
import api from '../services/mockApiService';
import { useAppStore } from '../store';
import { simulateOrderUpdate, simulateTableUpdate } from '../services/websocketService'; // Corrected import for simulateTableUpdate

interface OrderSummaryProps {
  currentOrder: Order | null;
  onCheckout: (order: Order) => void;
  onClearOrder: () => void;
  onUpdateOrderItem: (orderItemId: string, quantity: number) => void;
  onRemoveOrderItem: (orderItemId: string) => void;
}

const OrderSummary: React.FC<OrderSummaryProps> = ({
  currentOrder,
  onCheckout,
  onClearOrder,
  onUpdateOrderItem,
  onRemoveOrderItem,
}) => {
  const updateOrderInStore = useAppStore((state) => state.updateOrderInStore);
  const updateTableInStore = useAppStore((state) => state.updateTableInStore);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [selectedItemForNotes, setSelectedItemForNotes] = useState<OrderItem | null>(null);
  const [itemNotes, setItemNotes] = useState('');

  const calculateItemTotal = (item: OrderItem) => {
    const modifierPrice = item.selectedModifiers?.reduce((sum, mod) => sum + mod.price, 0) || 0;
    return (item.price + modifierPrice) * item.quantity;
  };

  const handleApplyNotes = async () => {
    if (currentOrder && selectedItemForNotes) {
      const updatedItems = currentOrder.items.map(item =>
        item.id === selectedItemForNotes.id ? { ...item, notes: itemNotes } : item
      );
      const updatedOrder = { ...currentOrder, items: updatedItems };
      // In a real app, this would be an API call to update the order
      // For mock, we just update the local order object
      const apiUpdatedOrder = await api.updateOrder(currentOrder.id, { items: updatedItems });
      if (apiUpdatedOrder) {
        updateOrderInStore(apiUpdatedOrder);
        simulateOrderUpdate(apiUpdatedOrder);
      }
    }
    setIsNotesModalOpen(false);
    setSelectedItemForNotes(null);
    setItemNotes('');
  };

  const handleTransferTable = async (newTableId: string) => {
    if (!currentOrder || !currentOrder.tableId) return;

    // Simulate API call to transfer order
    const oldTableId = currentOrder.tableId;
    // Corrected: Use TableStatus enum member
    const oldTable = await api.updateTableStatus(oldTableId, TableStatus.AVAILABLE, undefined);
    // Corrected: Use TableStatus enum member
    const newTable = await api.updateTableStatus(newTableId, TableStatus.OCCUPIED, currentOrder.id);
    const updatedOrder = await api.updateOrder(currentOrder.id, { tableId: newTableId });

    if (oldTable && newTable && updatedOrder) {
      updateTableInStore(oldTable);
      updateTableInStore(newTable);
      updateOrderInStore(updatedOrder);
      simulateOrderUpdate(updatedOrder);
      // Corrected: Call simulateTableUpdate
      simulateTableUpdate(oldTable);
      // Corrected: Call simulateTableUpdate
      simulateTableUpdate(newTable);
      alert(`Order ${currentOrder.id} transferred from ${oldTable.name} to ${newTable.name}`);
    } else {
      alert('Failed to transfer table.');
    }
  };

  const handleSplitOrder = () => {
    if (!currentOrder || currentOrder.items.length === 0) return;
    alert('Split Order functionality: This would typically open a modal to select items for a new split order.');
  };

  const handlePaymentClick = () => {
    if (currentOrder) {
      onCheckout(currentOrder);
    }
  }

  const handleCancelOrder = async () => {
    if (currentOrder && confirm(`Are you sure you want to cancel order ${currentOrder.id}?`)) {
      // Corrected: Use OrderStatus enum member
      const updatedOrder = await api.updateOrder(currentOrder.id, { status: OrderStatus.CANCELLED });
      if (updatedOrder) {
        updateOrderInStore(updatedOrder);
        simulateOrderUpdate(updatedOrder);
        if (currentOrder.tableId) {
          // Corrected: Use TableStatus enum member
          const table = await api.updateTableStatus(currentOrder.tableId, TableStatus.CLEANING, undefined);
          if (table) {
            updateTableInStore(table);
            // Corrected: Call simulateTableUpdate
            simulateTableUpdate(table);
          }
        }
        onClearOrder();
        alert(`Order ${currentOrder.id} cancelled.`);
      } else {
        alert('Failed to cancel order.');
      }
    }
  };


  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg flex flex-col h-full">
      <h2 className="text-xl font-bold text-gray-900 dark:text-darktext mb-4">
        Current Order {currentOrder?.tableId ? `(Table: ${currentOrder.tableId})` : ''}
      </h2>

      {currentOrder && currentOrder.items.length > 0 ? (
        <div className="flex-1 overflow-y-auto mb-4 -mx-4 px-4"> {/* Added negative margin and padding */}
          {currentOrder.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-darktext">
                  {item.quantity} x {item.name}
                </p>
                {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                  <ul className="text-xs text-gray-500 dark:text-gray-400 pl-2">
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
                    onClick={() => onUpdateOrderItem(item.id, item.quantity - 1)}
                    disabled={item.quantity <= 1}
                  >
                    -
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-0 text-primary hover:text-orange-600"
                    onClick={() => onUpdateOrderItem(item.id, item.quantity + 1)}
                  >
                    +
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-0 text-blue-500 hover:text-blue-600"
                    onClick={() => { setSelectedItemForNotes(item); setItemNotes(item.notes || ''); setIsNotesModalOpen(true); }}
                  >
                    Notes
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-0 text-red-500 hover:text-red-600"
                    onClick={() => onRemoveOrderItem(item.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              <span className="font-semibold text-gray-900 dark:text-darktext">
                ${calculateItemTotal(item).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="flex-1 text-gray-500 dark:text-gray-400 text-center flex items-center justify-center">
          No items in the current order.
        </p>
      )}

      {currentOrder && currentOrder.items.length > 0 && (
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700 sticky bottom-0 bg-white dark:bg-gray-800">
          <div className="flex justify-between items-center text-lg font-bold mb-4">
            <span className="text-gray-900 dark:text-darktext">Total:</span>
            <span className="text-primary dark:text-secondary">${currentOrder.total.toFixed(2)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <Button variant="secondary" onClick={handleSplitOrder}>Split Order</Button>
            <Button variant="outline" onClick={() => handleTransferTable(prompt('Enter new table ID:') || '')}>Transfer Table</Button>
            <Button variant="danger" onClick={handleCancelOrder}>Cancel Order</Button>
            <Button variant="ghost" onClick={onClearOrder}>Clear Order</Button>
          </div>
          <Button onClick={handlePaymentClick} className="w-full py-3" size="lg">
            Take Payment
          </Button>
        </div>
      )}

      <Modal
        isOpen={isNotesModalOpen}
        onClose={() => setIsNotesModalOpen(false)}
        title={`Add Notes for ${selectedItemForNotes?.name || ''}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsNotesModalOpen(false)} className="mr-2">
              Cancel
            </Button>
            <Button onClick={handleApplyNotes}>Apply Notes</Button>
          </>
        }
      >
        <Input
          id="item-notes"
          label="Notes"
          value={itemNotes}
          onChange={(e) => setItemNotes(e.target.value)}
          placeholder="e.g., No onions, extra crispy"
        />
      </Modal>
    </div>
  );
};

export default OrderSummary;