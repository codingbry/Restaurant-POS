// views/TableManagementView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
// Added TableStatus and OrderStatus to import list
import { Table, TableStatus, Order, OrderStatus } from '../types';
import TableItem from '../components/TableItem';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Input from '../components/Input';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/mockApiService';
// Corrected: websocketService is a default export
import websocketService, { simulateTableUpdate, simulateOrderUpdate } from '../services/websocketService';
import { TABLE_STATUS_MAP, ORDER_STATUS_MAP } from '../constants';

const TableManagementView: React.FC = () => {
  const {
    currentUser,
    tables,
    orders,
    setTables,
    setOrders,
    updateTableInStore,
    updateOrderInStore,
    navigateTo,
    setActiveOrderId,
  } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isTableDetailModalOpen, setIsTableDetailModalOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  // Corrected: Initial state uses enum member
  const [newTableStatus, setNewTableStatus] = useState<TableStatus>(TableStatus.AVAILABLE);

  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [fetchedTables, fetchedOrders] = await Promise.all([
        api.getTables(),
        api.getOrders(),
      ]);
      setTables(fetchedTables);
      setOrders(fetchedOrders);
    } catch (error) {
      console.error('Failed to fetch table management data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setTables, setOrders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- WebSocket Listener ---
  useEffect(() => {
    const unsubscribe = websocketService.subscribe((message) => {
      if (message.type === 'TABLE_UPDATE' && message.payload) {
        updateTableInStore(message.payload as Table);
        if (selectedTable?.id === (message.payload as Table).id) {
          setSelectedTable(message.payload as Table);
        }
      } else if (message.type === 'ORDER_UPDATE' && message.payload) {
        updateOrderInStore(message.payload as Order);
      }
    });
    return () => unsubscribe();
  }, [selectedTable, updateTableInStore, updateOrderInStore]);

  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
    setNewTableStatus(table.status);
    setIsTableDetailModalOpen(true);
  };

  const handleUpdateTableStatus = async () => {
    if (!selectedTable) return;
    try {
      let updatedOrder: Order | undefined;
      let newOrderId = selectedTable.currentOrderId;

      if (newTableStatus === TableStatus.AVAILABLE || newTableStatus === TableStatus.CLEANING) {
        // If table is becoming available/cleaning, associated order should be handled
        if (selectedTable.currentOrderId) {
          const currentOrder = orders.find(o => o.id === selectedTable.currentOrderId);
          // Corrected: Use OrderStatus enum members
          if (currentOrder && currentOrder.status !== OrderStatus.CLOSED && currentOrder.status !== OrderStatus.CANCELLED) {
            // Assume the order is considered served if table becomes available
            updatedOrder = await api.updateOrder(selectedTable.currentOrderId, { status: OrderStatus.SERVED });
            if (updatedOrder) {
              updateOrderInStore(updatedOrder);
              simulateOrderUpdate(updatedOrder);
            }
          }
          newOrderId = undefined; // Clear order from table
        }
      } else if (newTableStatus === TableStatus.OCCUPIED && !selectedTable.currentOrderId) {
          // If making occupied but no order, prompt to create new
          const confirmCreate = confirm('This table is becoming occupied but has no active order. Do you want to create a new order?');
          if (confirmCreate) {
              const newOrder = await api.createOrder({
                  serverName: currentUser?.name || 'N/A',
                  tableId: selectedTable.id,
                  items: [],
                  total: 0,
                  // Corrected: Use OrderStatus enum member
                  status: OrderStatus.NEW,
              });
              if (newOrder) {
                  updateOrderInStore(newOrder);
                  newOrderId = newOrder.id;
                  simulateOrderUpdate(newOrder);
              }
          }
      }


      const updatedTable = await api.updateTableStatus(selectedTable.id, newTableStatus, newOrderId);
      if (updatedTable) {
        updateTableInStore(updatedTable);
        simulateTableUpdate(updatedTable);
        setSelectedTable(updatedTable); // Update selected table in modal
      }
    } catch (error) {
      console.error('Failed to update table status:', error);
      alert('Failed to update table status. Please try again.');
    } finally {
      setIsTableDetailModalOpen(false);
    }
  };

  const handleGoToOrder = () => {
    if (selectedTable?.currentOrderId) {
      setActiveOrderId(selectedTable.currentOrderId);
      navigateTo('pos');
      setIsTableDetailModalOpen(false);
    }
  };

  const currentOrderForSelectedTable = selectedTable?.currentOrderId
    ? orders.find(o => o.id === selectedTable.currentOrderId)
    : null;

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
      <div className="p-4 flex justify-between items-center bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-darktext">Floor Management</h2>
        {currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER' ? (
          <Button onClick={() => setIsEditMode(!isEditMode)} variant={isEditMode ? 'danger' : 'primary'}>
            {isEditMode ? 'Exit Edit Mode' : 'Enter Edit Mode'}
          </Button>
        ) : (
          <span className="text-sm text-gray-600 dark:text-gray-400">View Only</span>
        )}
      </div>

      <div
        className="flex-1 relative border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700 m-4 rounded-lg overflow-hidden"
        style={{ minHeight: 'calc(100vh - 180px)' }} // Adjust based on header/footer height
      >
        {tables.map((table) => (
          <TableItem
            key={table.id}
            table={table}
            onSelectTable={handleTableClick}
            isDraggable={isEditMode}
          />
        ))}
      </div>

      {/* Table Detail/Edit Modal */}
      <Modal
        isOpen={isTableDetailModalOpen}
        onClose={() => setIsTableDetailModalOpen(false)}
        title={selectedTable ? `Table: ${selectedTable.name}` : 'Table Details'}
        footer={
          <>
            <Button variant="outline" onClick={() => setIsTableDetailModalOpen(false)} className="mr-2">
              Close
            </Button>
            {selectedTable && (currentUser?.role === 'ADMIN' || currentUser?.role === 'MANAGER' || currentUser?.role === 'SERVER') && (
              <Button onClick={handleUpdateTableStatus} variant="primary">
                Update Status
              </Button>
            )}
          </>
        }
      >
        {selectedTable && (
          <div>
            <p className="mb-2 text-gray-700 dark:text-gray-300">
              <span className="font-semibold">Capacity:</span> {selectedTable.capacity}
            </p>
            <p className="mb-4 text-gray-700 dark:text-gray-300">
              <span className="font-semibold">Current Status:</span> {TABLE_STATUS_MAP[selectedTable.status]}
            </p>

            <Select
              id="table-status"
              label="Change Status To:"
              options={Object.values(TableStatus).map((status) => ({
                value: status,
                label: TABLE_STATUS_MAP[status],
              }))}
              value={newTableStatus}
              onChange={(e) => setNewTableStatus(e.target.value as TableStatus)}
              className="mb-4"
            />

            {selectedTable.currentOrderId && (
              <div className="mt-4 p-3 border rounded-lg bg-blue-50 dark:bg-blue-900 border-blue-200 dark:border-blue-700">
                <p className="font-semibold text-blue-800 dark:text-blue-200 mb-2">Active Order:</p>
                <p className="text-blue-700 dark:text-blue-300">Order ID: {selectedTable.currentOrderId}</p>
                {currentOrderForSelectedTable && (
                    <p className="text-blue-700 dark:text-blue-300">
                        Status: {ORDER_STATUS_MAP[currentOrderForSelectedTable.status]}
                        <br/>
                        Total: ${currentOrderForSelectedTable.total.toFixed(2)}
                    </p>
                )}
                <Button variant="secondary" size="sm" onClick={handleGoToOrder} className="mt-3">
                  Go to Order
                </Button>
              </div>
            )}
            {!selectedTable.currentOrderId && selectedTable.status === TableStatus.OCCUPIED && (
              <div className="mt-4 p-3 border rounded-lg bg-yellow-50 dark:bg-yellow-900 border-yellow-200 dark:border-yellow-700">
                <p className="font-semibold text-yellow-800 dark:text-yellow-200">
                  Table is Occupied but has no active order.
                </p>
                <Button variant="primary" size="sm" onClick={() => {
                    if (!selectedTable) return;
                    setIsTableDetailModalOpen(false);
                    setActiveOrderId(null); // Ensure no old order is active
                    navigateTo('pos'); // Go to POS to create new order for this table
                }} className="mt-3">
                  Start New Order
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TableManagementView;