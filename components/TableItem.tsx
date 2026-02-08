// components/TableItem.tsx
import React, { useRef, useState } from 'react';
import { Table, TableStatus } from '../types';
import { TABLE_STATUS_MAP } from '../constants';
import api from '../services/mockApiService';
import { useAppStore } from '../store';
import { simulateTableUpdate } from '../services/websocketService';

interface TableItemProps {
  table: Table;
  onSelectTable?: (table: Table) => void;
  isDraggable?: boolean;
}

const TableItem: React.FC<TableItemProps> = ({ table, onSelectTable, isDraggable = false }) => {
  const tableRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const updateTableInStore = useAppStore((state) => state.updateTableInStore);

  const getStatusColor = (status: TableStatus) => {
    switch (status) {
      case TableStatus.AVAILABLE:
        return 'bg-green-500';
      case TableStatus.OCCUPIED:
        return 'bg-red-500';
      case TableStatus.RESERVED:
        return 'bg-blue-500';
      case TableStatus.CLEANING:
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!isDraggable || !tableRef.current) return;
    setIsDragging(true);
    setOffset({
      x: e.clientX - tableRef.current.getBoundingClientRect().left,
      y: e.clientY - tableRef.current.getBoundingClientRect().top,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !tableRef.current) return;
    const newX = e.clientX - offset.x;
    const newY = e.clientY - offset.y;

    tableRef.current.style.left = `${newX}px`;
    tableRef.current.style.top = `${newY}px`;
  };

  const handleMouseUp = async () => {
    if (!isDragging || !tableRef.current) return;
    setIsDragging(false);

    // Update table position in mock API and store
    const parentRect = tableRef.current.parentElement?.getBoundingClientRect();
    if (parentRect) {
      const newX = tableRef.current.offsetLeft;
      const newY = tableRef.current.offsetTop;
      const updatedTable = await api.updateTablePosition(table.id, newX, newY);
      if (updatedTable) {
        updateTableInStore(updatedTable);
        simulateTableUpdate(updatedTable);
      }
    }
  };

  return (
    <div
      ref={tableRef}
      className={`absolute flex flex-col items-center justify-center p-2 rounded-lg text-white font-bold text-center cursor-pointer shadow-md transition-shadow duration-200 ease-in-out
                  ${getStatusColor(table.status)} ${isDraggable ? 'hover:shadow-lg active:shadow-xl' : ''}`}
      style={{
        left: table.xPos,
        top: table.yPos,
        width: table.width,
        height: table.height,
        zIndex: isDragging ? 10 : 1, // Bring to front when dragging
      }}
      onClick={(e) => {
        if (!isDragging && onSelectTable) {
          onSelectTable(table);
        }
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp} // Stop dragging if mouse leaves the element
    >
      <span className="text-sm sm:text-base">{table.name}</span>
      <span className="text-xs sm:text-sm font-normal">Cap: {table.capacity}</span>
      <span className="text-xs sm:text-sm font-normal">{TABLE_STATUS_MAP[table.status]}</span>
    </div>
  );
};

export default TableItem;