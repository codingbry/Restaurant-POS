// services/websocketService.ts
import { WebSocketMessage, Order, Table } from '../types';

type MessageHandler = (message: WebSocketMessage) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private handlers: MessageHandler[] = [];
  private isConnected: boolean = false;
  private reconnectInterval: number | null = null;

  constructor(private url: string) {
    this.connect();
  }

  private connect = () => {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    console.log(`Attempting to connect to WebSocket at ${this.url}...`);
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      console.log('WebSocket connected');
      this.isConnected = true;
      if (this.reconnectInterval) {
        clearInterval(this.reconnectInterval);
        this.reconnectInterval = null;
      }
      // Simulate initial data sync
      this.simulateInitialData();
    };

    this.ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.handlers.forEach((handler) => handler(message));
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      this.isConnected = false;
      this.attemptReconnect();
    };

    this.ws.onclose = (event) => {
      console.warn('WebSocket disconnected:', event.code, event.reason);
      this.isConnected = false;
      this.attemptReconnect();
    };
  };

  private attemptReconnect = () => {
    if (!this.reconnectInterval) {
      console.log('Starting WebSocket reconnect attempts...');
      this.reconnectInterval = window.setInterval(this.connect, 5000); // Attempt every 5 seconds
    }
  };

  // Simulate sending messages from server (for testing UI updates)
  private simulateInitialData = () => {
    // In a real app, the server would send initial state or updates
    // For now, we'll just log it.
    console.log('WebSocket: Initial data sync simulated (no data sent)');
  };

  public subscribe = (handler: MessageHandler) => {
    this.handlers.push(handler);
    return () => {
      this.handlers = this.handlers.filter((h) => h !== handler);
    };
  };

  public sendMessage = (message: WebSocketMessage) => {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not connected, message not sent:', message);
      // Optionally queue messages for sending once connected
    }
  };

  public disconnect = () => {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    this.isConnected = false;
    this.handlers = []; // Clear handlers on disconnect
  };

  public getIsConnected = (): boolean => this.isConnected;
}

// Instantiate and export a singleton instance
// For local development, you might use 'ws://localhost:3001' if you have a local server
// For this client-side only example, it will just log connection attempts.
const websocketService = new WebSocketService('ws://localhost:8080/ws');

export default websocketService;

// Helper to simulate server updates
export const simulateOrderUpdate = (order: Order) => {
    websocketService.sendMessage({
        type: 'ORDER_UPDATE',
        payload: order,
    });
};

export const simulateTableUpdate = (table: Table) => {
    websocketService.sendMessage({
        type: 'TABLE_UPDATE',
        payload: table,
    });
};

export const simulateKDSUpdate = (order: Order) => {
    websocketService.sendMessage({
        type: 'KDS_UPDATE',
        payload: order,
    });
};
