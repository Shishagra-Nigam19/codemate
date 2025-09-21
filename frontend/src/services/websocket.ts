import { io, Socket } from 'socket.io-client';

interface WebSocketMessage {
  type: string;
  command?: string;
  result?: string;
  timestamp?: string;
  session_id?: string;
}

type EventCallback = (data: any) => void;

class WebSocketService {
  private socket: Socket | null = null;
  private eventListeners: Map<string, EventCallback[]> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const serverUrl = process.env.REACT_APP_WS_URL || 'ws://localhost:8000';
        
        this.socket = io(serverUrl, {
          transports: ['websocket'],
          timeout: 10000,
          forceNew: true,
        });

        this.socket.on('connect', () => {
          console.log('Connected to WebSocket server');
          this.reconnectAttempts = 0;
          this.emit('connect');
          resolve();
        });

        this.socket.on('disconnect', (reason) => {
          console.log('Disconnected from WebSocket server:', reason);
          this.emit('disconnect', reason);
          
          // Attempt to reconnect if not manually disconnected
          if (reason !== 'io client disconnect') {
            this.attemptReconnect();
          }
        });

        this.socket.on('connect_error', (error) => {
          console.error('WebSocket connection error:', error);
          this.emit('connect_error', error);
          reject(error);
        });

        // Handle terminal-specific events
        this.socket.on('terminal_output', (data) => {
          this.emit('terminal_output', data);
        });

        this.socket.on('terminal_error', (data) => {
          this.emit('terminal_error', data);
        });

        this.socket.on('directory_change', (data) => {
          this.emit('directoryChange', data.directory);
        });

        this.socket.on('command_history', (data) => {
          this.emit('commandHistory', data.history);
        });

        this.socket.on('ai_response', (data) => {
          this.emit('ai_response', data);
        });

        this.socket.on('system_update', (data) => {
          this.emit('system_update', data);
        });

        // Collaboration events
        this.socket.on('collaboration_update', (data) => {
          this.emit('collaboration_update', data);
        });

        this.socket.on('user_joined', (data) => {
          this.emit('user_joined', data);
        });

        this.socket.on('user_left', (data) => {
          this.emit('user_left', data);
        });

        this.socket.on('command_executed', (data) => {
          this.emit('command_executed', data);
        });

        // Generic message handler
        this.socket.on('message', (data: WebSocketMessage) => {
          this.emit('message', data);
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        if (this.socket && !this.socket.connected) {
          this.socket.connect();
        }
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
      this.emit('max_reconnect_attempts_reached');
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.eventListeners.clear();
  }

  sendCommand(command: string, sessionId?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.socket.connected) {
        reject(new Error('WebSocket not connected'));
        return;
      }

      const message: WebSocketMessage = {
        type: 'command',
        command,
        session_id: sessionId,
        timestamp: new Date().toISOString()
      };

      this.socket.emit('command', message);
      resolve();
    });
  }

  sendAIRequest(command: string, sessionId?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.socket || !this.socket.connected) {
        reject(new Error('WebSocket not connected'));
        return;
      }

      const message: WebSocketMessage = {
        type: 'ai_request',
        command,
        session_id: sessionId,
        timestamp: new Date().toISOString()
      };

      this.socket.emit('ai_request', message);
      resolve();
    });
  }

  joinSession(sessionId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('join_session', { session_id: sessionId });
    }
  }

  leaveSession(sessionId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('leave_session', { session_id: sessionId });
    }
  }

  sendCollaborationMessage(sessionId: string, message: any): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('collaboration_message', {
        session_id: sessionId,
        ...message
      });
    }
  }

  // Event handling
  on(event: string, callback: EventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  off(event: string, callback?: EventCallback): void {
    if (!this.eventListeners.has(event)) {
      return;
    }

    if (callback) {
      const listeners = this.eventListeners.get(event)!;
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    } else {
      this.eventListeners.delete(event);
    }
  }

  private emit(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Utility methods
  isConnected(): boolean {
    return this.socket ? this.socket.connected : false;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  // Ping/pong for connection health
  ping(): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('ping');
    }
  }
}

export const websocketService = new WebSocketService();
