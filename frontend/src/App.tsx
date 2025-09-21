import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

// Components
import Sidebar from './components/Sidebar';
import Terminal from './components/Terminal';
import FileExplorer from './components/FileExplorer';
import CodeEditor from './components/CodeEditor';
import SystemMonitor from './components/SystemMonitor';
import CollaborationPanel from './components/CollaborationPanel';
import Login from './components/Login';
import Register from './components/Register';

// Contexts
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { TerminalProvider } from './contexts/TerminalContext';
import { ThemeProvider } from './contexts/ThemeContext';

// Services
import { apiService } from './services/api';
import { websocketService } from './services/websocket';

// Styled Components
const AppContainer = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 100%);
  color: #e4e4e7;
  overflow: hidden;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const TopBar = styled.div`
  height: 48px;
  background: rgba(31, 41, 55, 0.8);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(75, 85, 99, 0.3);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  z-index: 100;
`;

const TopBarLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const TopBarRight = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Logo = styled.div`
  font-family: 'JetBrains Mono', monospace;
  font-size: 18px;
  font-weight: 700;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const StatusIndicator = styled.div<{ status: 'online' | 'offline' | 'connecting' }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => 
    props.status === 'online' ? '#10b981' :
    props.status === 'connecting' ? '#f59e0b' : '#ef4444'
  };
  animation: ${props => props.status === 'connecting' ? 'pulse 2s infinite' : 'none'};
`;

const Workspace = styled.div`
  flex: 1;
  display: flex;
  overflow: hidden;
`;

const ContentArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div className="loading-spinner"></div>
        <div>Loading...</div>
      </div>
    );
  }
  
  return user ? <>{children}</> : <Navigate to="/login" replace />;
};

// Main App Component
const AppContent: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('terminal');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'connecting'>('connecting');
  const [currentDirectory, setCurrentDirectory] = useState('/');

  useEffect(() => {
    // Initialize WebSocket connection
    const initWebSocket = async () => {
      try {
        setConnectionStatus('connecting');
        await websocketService.connect();
        setConnectionStatus('online');
        toast.success('Connected to terminal server');
      } catch (error) {
        setConnectionStatus('offline');
        toast.error('Failed to connect to terminal server');
      }
    };

    initWebSocket();

    // Cleanup on unmount
    return () => {
      websocketService.disconnect();
    };
  }, []);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  const handleSidebarToggle = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'terminal':
        return <Terminal />;
      case 'files':
        return <FileExplorer />;
      case 'editor':
        return <CodeEditor />;
      case 'monitor':
        return <SystemMonitor />;
      case 'collaboration':
        return <CollaborationPanel />;
      default:
        return <Terminal />;
    }
  };

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <AppContainer>
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={handleSidebarToggle}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      
      <MainContent>
        <TopBar>
          <TopBarLeft>
            <Logo>CodeMate Terminal</Logo>
            <StatusIndicator status={connectionStatus} />
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>
              {connectionStatus === 'online' ? 'Connected' : 
               connectionStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
            </span>
          </TopBarLeft>
          
          <TopBarRight>
            <span style={{ fontSize: '12px', color: '#9ca3af' }}>
              {currentDirectory}
            </span>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              borderRadius: '50%', 
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: '600'
            }}>
              {user.username.charAt(0).toUpperCase()}
            </div>
          </TopBarRight>
        </TopBar>

        <Workspace>
          <ContentArea>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                style={{ flex: 1, overflow: 'hidden' }}
              >
                {renderActiveTab()}
              </motion.div>
            </AnimatePresence>
          </ContentArea>
        </Workspace>
      </MainContent>
    </AppContainer>
  );
};

// Main App Component with Providers
const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TerminalProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/*" element={
              <ProtectedRoute>
                <AppContent />
              </ProtectedRoute>
            } />
          </Routes>
        </TerminalProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
