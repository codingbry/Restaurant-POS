// components/KDSOrderCard.tsx
import React, { useEffect, useState } from 'react';
import { Order, OrderStatus } from '../types';
import Button from './Button';
import { ORDER_STATUS_MAP } from '../constants';

interface KDSOrderCardProps {
  order: Order;
  onUpdateStatus: (orderId: string, newStatus: OrderStatus) => void;
}

const KDSOrderCard: React.FC<KDSOrderCardProps> = ({ order, onUpdateStatus }) => {
  const [timeElapsed, setTimeElapsed] = useState('');
  const [urgencyColor, setUrgencyColor] = useState('bg-gray-100 dark:bg-gray-700');

  useEffect(() => {
    const calculateTimeElapsed = () => {
      const created = new Date(order.createdAt).getTime();
      const now = Date.now();
      const diffSeconds = Math.floor((now - created) / 1000);
      const minutes = Math.floor(diffSeconds / 60);
      const seconds = diffSeconds % 60;
      setTimeElapsed(`${minutes}m ${seconds}s`);

      // Urgency logic
      if (minutes >= 10 && order.status === OrderStatus.PREPARING) {
        setUrgencyColor('bg-red-100 dark:bg-red-800 border-l-4 border-red-500'); // High urgency
      } else if (minutes >= 5 && order.status === OrderStatus.PREPARING) {
        setUrgencyColor('bg-yellow-100 dark:bg-yellow-800 border-l-4 border-yellow-500'); // Medium urgency
      } else {
        setUrgencyColor('bg-white dark:bg-gray-800'); // Normal
      }
    };

    const interval = setInterval(calculateTimeElapsed, 1000);
    calculateTimeElapsed(); // Initial calculation
    return () => clearInterval(interval);
  }, [order.createdAt, order.status]);

  const getStatusButton = (currentStatus: OrderStatus) => {
    switch (currentStatus) {
      case OrderStatus.NEW:
        return (
          <Button
            variant="primary"
            size="sm"
            onClick={() => onUpdateStatus(order.id, OrderStatus.PREPARING)}
          >
            Start Preparing
          </Button>
        );
      case OrderStatus.PREPARING:
        return (
          <Button
            variant="success"
            size="sm"
            onClick={() => onUpdateStatus(order.id, OrderStatus.READY)}
          >
            Mark Ready
          </Button>
        );
      case OrderStatus.READY:
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onUpdateStatus(order.id, OrderStatus.SERVED)} // Assume served from KDS for simplicity
          >
            Served (Bump)
          </Button>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`border rounded-lg shadow-md p-4 mb-4 transform transition-all duration-300 ease-in-out ${urgencyColor} dark:border-gray-700`}>
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-bold text-gray-900 dark:text-darktext">
          Order #{order.id.split('-')[1]} {order.tableId && `(Table ${order.tableId.split('-')[1]})`}
        </h3>
        <span className={`text-sm font-semibold px-2 py-1 rounded-full
          ${order.status === OrderStatus.NEW ? 'bg-blue-200 text-blue-800' : ''}
          ${order.status === OrderStatus.PREPARING ? 'bg-yellow-200 text-yellow-800' : ''}
          ${order.status === OrderStatus.READY ? 'bg-green-200 text-green-800' : ''}
          ${order.status === OrderStatus.SERVED ? 'bg-gray-200 text-gray-800' : ''}
          dark:bg-opacity-20 dark:text-opacity-90
        `}>
          {ORDER_STATUS_MAP[order.status]}
        </span>
      </div>

      <div className="text-gray-600 dark:text-gray-400 text-sm mb-3">
        <p>Server: {order.serverName || 'N/A'}</p>
        <p>Time Elapsed: {timeElapsed}</p>
      </div>

      <ul className="list-disc pl-5 mb-4 text-gray-800 dark:text-darktext">
        {order.items.map((item) => (
          <li key={item.id} className="text-base mb-1">
            <span className="font-semibold">{item.quantity}x {item.name}</span>
            {item.selectedModifiers && item.selectedModifiers.length > 0 && (
              <span className="text-sm text-gray-600 dark:text-gray-400 ml-2">
                ({item.selectedModifiers.map(mod => mod.name).join(', ')})
              </span>
            )}
            {item.notes && (
              <p className="text-xs italic text-red-500 dark:text-red-400">
                Note: {item.notes}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="flex justify-end space-x-2">
        {getStatusButton(order.status)}
      </div>
    </div>
  );
};

export default KDSOrderCard;