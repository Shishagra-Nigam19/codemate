import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { websocketService } from '../services/websocket';

interface TerminalSession {
  id: string;
  currentDirectory: string;
  commandHistory: string[];
  isActive: boolean;
}

interface TerminalContextType {
  currentSession: TerminalSession | null;
  sessions: TerminalSession[];
  currentDirectory: string;
  commandHistory: string[];
  isConnected: boolean;
  executeCommand: (command: string) => Promise<void>;
  createSession: () => void;
  switchSession: (sessionId: string) => void;
  clearHistory: () => void;
}

const TerminalContext = createContext<TerminalContextType | undefined>(undefined);

export const useTerminal = () => {
  const context = useContext(TerminalContext);
  if (context === undefined) {
    throw new Error('useTerminal must be used within a TerminalProvider');
  }
  return context;
};

interface TerminalProviderProps {
  children: ReactNode;
}

export const TerminalProvider: React.FC<TerminalProviderProps> = ({ children }) => {
  const [sessions, setSessions] = useState<TerminalSession[]>([]);
  const [currentSession, setCurrentSession] = useState<TerminalSession | null>(null);
  const [currentDirectory, setCurrentDirectory] = useState('/');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize with default session
    createSession();
  }, []);

  useEffect(() => {
    // Listen for WebSocket events
    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    const handleDirectoryChange = (directory: string) => setCurrentDirectory(directory);
    const handleCommandHistory = (history: string[]) => setCommandHistory(history);

    websocketService.on('connect', handleConnect);
    websocketService.on('disconnect', handleDisconnect);
    websocketService.on('directoryChange', handleDirectoryChange);
    websocketService.on('commandHistory', handleCommandHistory);

    return () => {
      websocketService.off('connect', handleConnect);
      websocketService.off('disconnect', handleDisconnect);
      websocketService.off('directoryChange', handleDirectoryChange);
      websocketService.off('commandHistory', handleCommandHistory);
    };
  }, []);

  const createSession = () => {
    const newSession: TerminalSession = {
      id: `session_${Date.now()}`,
      currentDirectory: '/',
      commandHistory: [],
      isActive: true
    };

    setSessions(prev => [...prev, newSession]);
    setCurrentSession(newSession);
    setCurrentDirectory(newSession.currentDirectory);
    setCommandHistory(newSession.commandHistory);
  };

  const switchSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSession(session);
      setCurrentDirectory(session.currentDirectory);
      setCommandHistory(session.commandHistory);
    }
  };

  const executeCommand = async (command: string) => {
    if (!currentSession || !isConnected) {
      throw new Error('Not connected to terminal');
    }

    try {
      // Send command via WebSocket
      await websocketService.sendCommand(command);
      
      // Update local history
      const updatedHistory = [...commandHistory, command];
      setCommandHistory(updatedHistory);
      
      // Update session
      const updatedSession = {
        ...currentSession,
        commandHistory: updatedHistory
      };
      
      setCurrentSession(updatedSession);
      setSessions(prev => 
        prev.map(s => s.id === currentSession.id ? updatedSession : s)
      );
    } catch (error) {
      console.error('Failed to execute command:', error);
      throw error;
    }
  };

  const clearHistory = () => {
    setCommandHistory([]);
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        commandHistory: []
      };
      setCurrentSession(updatedSession);
      setSessions(prev => 
        prev.map(s => s.id === currentSession.id ? updatedSession : s)
      );
    }
  };

  const value: TerminalContextType = {
    currentSession,
    sessions,
    currentDirectory,
    commandHistory,
    isConnected,
    executeCommand,
    createSession,
    switchSession,
    clearHistory
  };

  return (
    <TerminalContext.Provider value={value}>
      {children}
    </TerminalContext.Provider>
  );
};
