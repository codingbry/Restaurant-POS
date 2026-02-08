// views/KDSView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store';
import { Order, OrderStatus } from '../types';
import KDSOrderCard from '../components/KDSOrderCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/mockApiService';
// Corrected: websocketService is a default export
import websocketService, { simulateKDSUpdate, simulateOrderUpdate } from '../services/websocketService';

const KDSView: React.FC = () => {
  const { currentUser, orders, setOrders, updateOrderInStore } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedOrders = await api.getOrders();
      setOrders(fetchedOrders);
    } catch (error) {
      console.error('Failed to fetch orders for KDS:', error);
    } finally {
      setIsLoading(false);
    }
  }, [setOrders]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // --- WebSocket Listener ---
  useEffect(() => {
    const unsubscribe = websocketService.subscribe((message) => {
      if (message.type === 'ORDER_UPDATE' && message.payload) {
        // Update the specific order if it exists, or add it if new and relevant to KDS
        updateOrderInStore(message.payload as Order);
      } else if (message.type === 'KDS_UPDATE' && message.payload) {
        updateOrderInStore(message.payload as Order);
      }
    });
    return () => unsubscribe();
  }, [updateOrderInStore]);

  const handleUpdateOrderStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const updatedOrder = await api.updateOrder(orderId, { status: newStatus });
      if (updatedOrder) {
        updateOrderInStore(updatedOrder);
        simulateKDSUpdate(updatedOrder); // Notify other KDS instances
        simulateOrderUpdate(updatedOrder); // Notify POS/other views
      }
    } catch (error) {
      console.error(`Failed to update order ${orderId} status to ${newStatus}:`, error);
    }
  };

  // Filter orders relevant for KDS (New, Preparing, Ready)
  // Bartenders might only see orders with drinks, Kitchen Staff with food items.
  // For simplicity, showing all relevant statuses here.
  const relevantOrders = orders.filter(
    (order) =>
      order.status === OrderStatus.NEW ||
      order.status === OrderStatus.PREPARING ||
      order.status === OrderStatus.READY
  ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()); // Sort by oldest first

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-900 min-h-full">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-darktext mb-6">
        Kitchen Display System ({currentUser?.role === 'BARTENDER' ? 'Bar' : 'Kitchen'})
      </h2>

      {relevantOrders.length === 0 ? (
        <p className="text-center text-gray-500 dark:text-gray-400 text-xl mt-10">
          No active orders for {currentUser?.role === 'BARTENDER' ? 'the bar' : 'the kitchen'}.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {relevantOrders.map((order) => (
            <KDSOrderCard key={order.id} order={order} onUpdateStatus={handleUpdateOrderStatus} />
          ))}
        </div>
      )}
    </div>
  );
};

export default KDSView;