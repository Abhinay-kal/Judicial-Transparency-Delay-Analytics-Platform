'use client';

import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { GripHorizontal } from 'lucide-react';

interface DraggableDashboardProps {
  children: React.ReactNode[]; // Expecting an array of components
  id: string; // Unique ID for saving to localStorage
}

export function DraggableDashboard({ children, id }: DraggableDashboardProps) {
  // We need to manage the order of children
  const [items, setItems] = useState<{ id: string; content: React.ReactNode }[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    
    // Initialize items from children
    const initialItems = React.Children.toArray(children).map((child, index) => ({
      id: `widget-${index}`,
      content: child,
    }));

    // Try to load saved order from localStorage
    const savedOrder = localStorage.getItem(`dashboard-order-${id}`);
    if (savedOrder) {
      try {
        const orderIds = JSON.parse(savedOrder) as string[];
        // Reorder initialItems based on orderIds
        const reordered = orderIds
          .map(orderId => initialItems.find(item => item.id === orderId))
          .filter(Boolean) as { id: string; content: React.ReactNode }[];
        
        // Add any new items that weren't in the saved order
        const newItems = initialItems.filter(item => !orderIds.includes(item.id));
        
        setItems([...reordered, ...newItems]);
      } catch (e) {
        setItems(initialItems);
      }
    } else {
      setItems(initialItems);
    }
  }, [children, id]);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const newItems = Array.from(items);
    const [reorderedItem] = newItems.splice(result.source.index, 1);
    newItems.splice(result.destination.index, 0, reorderedItem);

    setItems(newItems);

    // Save new order to localStorage
    const newOrderIds = newItems.map(item => item.id);
    localStorage.setItem(`dashboard-order-${id}`, JSON.stringify(newOrderIds));
  };

  // Avoid hydration mismatch by not rendering the drag-and-drop until mounted
  if (!isMounted) {
    return <div className="grid gap-6 lg:grid-cols-2">{children}</div>;
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId={`dashboard-${id}`}>
        {(provided) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className="grid gap-6 lg:grid-cols-2"
          >
            {items.map((item, index) => (
              <Draggable key={item.id} draggableId={item.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={`relative group ${snapshot.isDragging ? 'z-50 shadow-2xl opacity-90' : ''}`}
                    style={provided.draggableProps.style}
                  >
                    <div
                      {...provided.dragHandleProps}
                      className="absolute top-2 right-2 p-2 bg-muted/80 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing z-10 border border-border"
                      title="Drag to reorder"
                    >
                      <GripHorizontal className="w-4 h-4 text-muted-foreground" />
                    </div>
                    {item.content}
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}
