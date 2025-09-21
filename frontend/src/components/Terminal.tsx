import React, { useEffect, useRef, useState, useCallback } from 'react';
import styled from 'styled-components';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { SearchAddon } from 'xterm-addon-search';
import { Unicode11Addon } from 'xterm-addon-unicode11';
import 'xterm/css/xterm.css';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

import { useTerminal } from '../contexts/TerminalContext';
import { websocketService } from '../services/websocket';
import { apiService } from '../services/api';

const TerminalContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #0a0a0a;
  border-radius: 8px;
  margin: 16px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
`;

const TerminalHeader = styled.div`
  background: linear-gradient(90deg, #1f2937, #374151);
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #374151;
`;

const TerminalTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
`;

const TerminalDots = styled.div`
  display: flex;
  gap: 6px;
`;

const Dot = styled.div<{ color: string }>`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: ${props => props.color};
`;

const TerminalControls = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ControlButton = styled.button`
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  transition: all 0.2s;

  &:hover {
    background: rgba(75, 85, 99, 0.3);
    color: #e4e4e7;
  }
`;

const TerminalBody = styled.div`
  flex: 1;
  position: relative;
  overflow: hidden;
`;

const TerminalElement = styled.div`
  height: 100%;
  width: 100%;
`;

const StatusBar = styled.div`
  background: #1f2937;
  border-top: 1px solid #374151;
  padding: 8px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: #9ca3af;
`;

const StatusLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const StatusRight = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const StatusItem = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const AIAssistant = styled.div`
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(31, 41, 55, 0.95);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(75, 85, 99, 0.3);
  border-radius: 8px;
  padding: 12px;
  max-width: 300px;
  z-index: 10;
`;

const AIInput = styled.input`
  background: transparent;
  border: none;
  color: #f9fafb;
  font-size: 12px;
  width: 100%;
  outline: none;
  font-family: 'JetBrains Mono', monospace;

  &::placeholder {
    color: #6b7280;
  }
`;

const Terminal: React.FC = () => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const { currentDirectory, isConnected } = useTerminal();
  const [isAIInputVisible, setIsAIInputVisible] = useState(false);
  const [aiInput, setAIInput] = useState('');
  const [terminalReady, setTerminalReady] = useState(false);

  // Initialize XTerm
  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return;

    const terminal = new XTerm({
      theme: {
        background: '#0a0a0a',
        foreground: '#e4e4e7',
        cursor: '#3b82f6',
        selection: '#3b82f640',
        black: '#000000',
        red: '#ef4444',
        green: '#10b981',
        yellow: '#f59e0b',
        blue: '#3b82f6',
        magenta: '#8b5cf6',
        cyan: '#06b6d4',
        white: '#e4e4e7',
        brightBlack: '#374151',
        brightRed: '#f87171',
        brightGreen: '#34d399',
        brightYellow: '#fbbf24',
        brightBlue: '#60a5fa',
        brightMagenta: '#a78bfa',
        brightCyan: '#22d3ee',
        brightWhite: '#f9fafb',
      },
      fontSize: 14,
      fontFamily: 'JetBrains Mono, Monaco, Consolas, monospace',
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 1000,
      tabStopWidth: 4,
      bellStyle: 'none',
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddon = new SearchAddon();
    const unicode11Addon = new Unicode11Addon();

    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);
    terminal.loadAddon(searchAddon);
    terminal.loadAddon(unicode11Addon);

    terminal.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Welcome message
    terminal.writeln('\x1b[36m🚀 Welcome to CodeMate Terminal!\x1b[0m');
    terminal.writeln('\x1b[33mType "help" for available commands or use natural language with AI.\x1b[0m');
    terminal.writeln('');

    setTerminalReady(true);

    // Handle terminal input
    terminal.onData(handleTerminalInput);

    // Handle resize
    const handleResize = () => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      terminal.dispose();
    };
  }, []);

  // Handle terminal input
  const handleTerminalInput = useCallback(async (data: string) => {
    if (!xtermRef.current || !terminalReady) return;

    const terminal = xtermRef.current;
    
    // Handle special keys
    if (data === '\r') {
      // Enter key
      const command = terminal.buffer.active.getLine(terminal.buffer.active.cursorY)?.translateToString().trim();
      if (command) {
        await executeCommand(command);
      }
      terminal.writeln('');
      return;
    }

    if (data === '\u0003') {
      // Ctrl+C
      terminal.write('^C');
      terminal.writeln('');
      return;
    }

    if (data === '\u007f') {
      // Backspace
      terminal.write('\b \b');
      return;
    }

    // Regular input
    terminal.write(data);
  }, [terminalReady]);

  // Execute command
  const executeCommand = async (command: string) => {
    if (!command.trim()) return;

    try {
      // Check if it's an AI command (starts with common AI patterns)
      const isAICommand = /^(create|make|show|display|list|find|search|what|how|where)/i.test(command);
      
      if (isAICommand) {
        await handleAICommand(command);
      } else {
        await handleRegularCommand(command);
      }
    } catch (error) {
      console.error('Command execution error:', error);
      toast.error('Failed to execute command');
    }
  };

  // Handle regular terminal commands
  const handleRegularCommand = async (command: string) => {
    if (!xtermRef.current) return;

    try {
      // Send command via WebSocket
      await websocketService.sendCommand(command);
      
      // Show loading indicator
      xtermRef.current.write('\x1b[33m⏳ Executing...\x1b[0m\r\n');
      
    } catch (error) {
      xtermRef.current.write(`\x1b[31m❌ Error: ${error}\x1b[0m\r\n`);
    }
  };

  // Handle AI commands
  const handleAICommand = async (command: string) => {
    if (!xtermRef.current) return;

    try {
      xtermRef.current.write('\x1b[36m🤖 AI Processing...\x1b[0m\r\n');
      
      // Send AI request via WebSocket
      await websocketService.sendAIRequest(command);
      
    } catch (error) {
      xtermRef.current.write(`\x1b[31m❌ AI Error: ${error}\x1b[0m\r\n`);
    }
  };

  // WebSocket event handlers
  useEffect(() => {
    const handleTerminalOutput = (data: any) => {
      if (xtermRef.current) {
        // Clear loading indicator
        xtermRef.current.write('\x1b[2K\r'); // Clear current line
        xtermRef.current.write(data.result || '');
        xtermRef.current.writeln('');
      }
    };

    const handleTerminalError = (data: any) => {
      if (xtermRef.current) {
        xtermRef.current.write('\x1b[2K\r'); // Clear current line
        xtermRef.current.write(`\x1b[31m❌ ${data.error}\x1b[0m`);
        xtermRef.current.writeln('');
      }
    };

    const handleAIResponse = (data: any) => {
      if (xtermRef.current) {
        xtermRef.current.write('\x1b[2K\r'); // Clear current line
        xtermRef.current.write('\x1b[36m🤖 ');
        xtermRef.current.write(data.result || '');
        xtermRef.current.write('\x1b[0m');
        xtermRef.current.writeln('');
      }
    };

    websocketService.on('terminal_output', handleTerminalOutput);
    websocketService.on('terminal_error', handleTerminalError);
    websocketService.on('ai_response', handleAIResponse);

    return () => {
      websocketService.off('terminal_output', handleTerminalOutput);
      websocketService.off('terminal_error', handleTerminalError);
      websocketService.off('ai_response', handleAIResponse);
    };
  }, []);

  // AI input handler
  const handleAISubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;

    await handleAICommand(aiInput);
    setAIInput('');
    setIsAIInputVisible(false);
  };

  // Clear terminal
  const clearTerminal = () => {
    if (xtermRef.current) {
      xtermRef.current.clear();
      xtermRef.current.writeln('\x1b[36m🚀 CodeMate Terminal Cleared\x1b[0m');
      xtermRef.current.writeln('');
    }
  };

  return (
    <TerminalContainer>
      <TerminalHeader>
        <TerminalTitle>
          <TerminalDots>
            <Dot color="#ef4444" />
            <Dot color="#f59e0b" />
            <Dot color="#10b981" />
          </TerminalDots>
          <span>Terminal</span>
        </TerminalTitle>
        
        <TerminalControls>
          <ControlButton onClick={clearTerminal}>
            Clear
          </ControlButton>
          <ControlButton onClick={() => setIsAIInputVisible(!isAIInputVisible)}>
            AI
          </ControlButton>
        </TerminalControls>
      </TerminalHeader>

      <TerminalBody>
        <TerminalElement ref={terminalRef} />
        
        {isAIInputVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <AIAssistant>
              <form onSubmit={handleAISubmit}>
                <AIInput
                  type="text"
                  placeholder="Ask AI to help with terminal commands..."
                  value={aiInput}
                  onChange={(e) => setAIInput(e.target.value)}
                  autoFocus
                />
              </form>
            </AIAssistant>
          </motion.div>
        )}
      </TerminalBody>

      <StatusBar>
        <StatusLeft>
          <StatusItem>
            <span>📁 {currentDirectory}</span>
          </StatusItem>
          <StatusItem>
            <span>🔌 {isConnected ? 'Connected' : 'Disconnected'}</span>
          </StatusItem>
        </StatusLeft>
        
        <StatusRight>
          <StatusItem>
            <span>Press Ctrl+C to cancel</span>
          </StatusItem>
        </StatusRight>
      </StatusBar>
    </TerminalContainer>
  );
};

export default Terminal;
