// components/MenuItemCard.tsx
import React from 'react';
import { MenuItem } from '../types';
import { DEFAULT_MENU_IMAGE } from '../constants';

interface MenuItemCardProps {
  item: MenuItem;
  onAddToCart?: (item: MenuItem) => void;
  onClick?: (item: MenuItem) => void; // For detail view or editing
}

const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, onAddToCart, onClick }) => {
  const handleClick = () => {
    if (onClick) {
      onClick(item);
    } else if (onAddToCart) {
      onAddToCart(item);
    }
  };

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden cursor-pointer
                  hover:shadow-lg transform hover:-translate-y-1 transition duration-200 ease-in-out
                  ${!item.available ? 'opacity-50 grayscale' : ''}`}
      onClick={handleClick}
    >
      <img
        src={item.imageUrl || DEFAULT_MENU_IMAGE}
        alt={item.name}
        className="w-full h-32 object-cover"
        onError={(e) => {
          e.currentTarget.src = DEFAULT_MENU_IMAGE;
          e.currentTarget.onerror = null;
        }}
      />
      <div className="p-4">
        <h3 className="font-semibold text-lg text-gray-900 dark:text-darktext truncate">
          {item.name}
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-2 h-10 overflow-hidden">
          {item.description}
        </p>
        <div className="flex justify-between items-center mt-3">
          <span className="text-xl font-bold text-primary dark:text-secondary">
            ${item.price.toFixed(2)}
          </span>
          {onAddToCart && (
            <button
              onClick={(e) => {
                e.stopPropagation(); // Prevent card onClick from firing
                if (item.available) onAddToCart(item);
              }}
              className={`bg-accent text-white px-3 py-1 rounded-full text-sm font-medium
                          ${item.available ? 'hover:bg-green-700' : 'opacity-70 cursor-not-allowed'}`}
              disabled={!item.available}
            >
              Add
            </button>
          )}
        </div>
        {!item.available && (
          <p className="text-red-500 text-xs mt-1">Out of Stock</p>
        )}
      </div>
    </div>
  );
};

export default MenuItemCard;