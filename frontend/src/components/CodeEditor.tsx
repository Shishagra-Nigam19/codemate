import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import Editor from '@monaco-editor/react';
import {
  FaPlay,
  FaSave,
  FaFolderOpen,
  FaFile,
  FaCode,
  FaTerminal,
  FaChevronDown,
  FaChevronRight,
  FaPlus,
  FaTrash,
  FaEdit
} from 'react-icons/fa';
import toast from 'react-hot-toast';

import { apiService } from '../services/api';
import { websocketService } from '../services/websocket';

interface File {
  name: string;
  path: string;
  content: string;
  language: string;
  isOpen: boolean;
  isModified: boolean;
}

const CodeEditorContainer = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #1f2937;
  border-radius: 8px;
  margin: 16px;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
`;

const Header = styled.div`
  background: linear-gradient(90deg, #374151, #4b5563);
  padding: 12px 16px;
  border-bottom: 1px solid #4b5563;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h2`
  font-size: 16px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ToolButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  background: ${props => 
    props.variant === 'primary' ? 'linear-gradient(135deg, #10b981, #059669)' :
    'rgba(75, 85, 99, 0.3)'
  };
  border: 1px solid ${props => 
    props.variant === 'primary' ? '#10b981' : '#6b7280'
  };
  border-radius: 6px;
  padding: 8px 12px;
  color: #e4e4e7;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    background: ${props => 
      props.variant === 'primary' ? 'linear-gradient(135deg, #059669, #047857)' :
      'rgba(75, 85, 99, 0.5)'
    };
    border-color: ${props => 
      props.variant === 'primary' ? '#059669' : '#9ca3af'
    };
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  overflow: hidden;
`;

const Sidebar = styled.div`
  width: 280px;
  background: #1f2937;
  border-right: 1px solid #4b5563;
  display: flex;
  flex-direction: column;
`;

const SidebarHeader = styled.div`
  padding: 12px 16px;
  border-bottom: 1px solid #4b5563;
  background: #374151;
`;

const SidebarTitle = styled.h3`
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0;
`;

const FileTree = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
`;

const FileTreeItem = styled.div<{ level: number; active?: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  margin-left: ${props => props.level * 16}px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.1)' : 'transparent'};
  border-left: ${props => props.active ? '2px solid #3b82f6' : '2px solid transparent'};

  &:hover {
    background: ${props => props.active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(75, 85, 99, 0.2)'};
  }
`;

const FileIcon = styled.div`
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
`;

const FileName = styled.span`
  color: #e4e4e7;
  font-size: 13px;
  font-family: 'JetBrains Mono', monospace;
`;

const ModifiedIndicator = styled.div`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f59e0b;
  margin-left: auto;
`;

const EditorArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #0d1117;
`;

const Tabs = styled.div`
  background: #1f2937;
  border-bottom: 1px solid #4b5563;
  display: flex;
  overflow-x: auto;
`;

const Tab = styled.div<{ active: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: ${props => props.active ? '#0d1117' : 'transparent'};
  border-right: 1px solid #4b5563;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  min-width: 120px;

  &:hover {
    background: ${props => props.active ? '#0d1117' : 'rgba(75, 85, 99, 0.2)'};
  }
`;

const TabName = styled.span`
  color: #e4e4e7;
  font-size: 13px;
  font-family: 'JetBrains Mono', monospace;
`;

const TabClose = styled.button`
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  padding: 2px;
  border-radius: 3px;
  transition: all 0.2s;
  margin-left: auto;

  &:hover {
    background: rgba(239, 68, 68, 0.2);
    color: #ef4444;
  }
`;

const EditorContainer = styled.div`
  flex: 1;
  position: relative;
`;

const StatusBar = styled.div`
  background: #1f2937;
  border-top: 1px solid #4b5563;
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

const WelcomeScreen = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  text-align: center;
`;

const WelcomeIcon = styled.div`
  font-size: 64px;
  margin-bottom: 24px;
  opacity: 0.5;
`;

const WelcomeTitle = styled.h3`
  font-size: 24px;
  font-weight: 600;
  color: #e4e4e7;
  margin: 0 0 12px;
`;

const WelcomeText = styled.p`
  font-size: 16px;
  margin: 0 0 24px;
  max-width: 400px;
`;

const CodeEditor: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getLanguageFromExtension = (filename: string): string => {
    const extension = filename.split('.').pop()?.toLowerCase();
    const languageMap: { [key: string]: string } = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'cs': 'csharp',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'html': 'html',
      'css': 'css',
      'scss': 'scss',
      'json': 'json',
      'xml': 'xml',
      'yaml': 'yaml',
      'yml': 'yaml',
      'md': 'markdown',
      'sql': 'sql',
      'sh': 'shell',
      'bash': 'shell',
      'dockerfile': 'dockerfile',
    };
    return languageMap[extension || ''] || 'plaintext';
  };

  const openFile = async (filePath: string) => {
    try {
      setLoading(true);
      
      // Check if file is already open
      const existingFile = files.find(f => f.path === filePath);
      if (existingFile) {
        setActiveFile(filePath);
        return;
      }

      // Read file content
      const response = await apiService.get(`/files/read/${encodeURIComponent(filePath)}`);
      const content = response.data.content || '';

      const newFile: File = {
        name: filePath.split('/').pop() || filePath,
        path: filePath,
        content,
        language: getLanguageFromExtension(filePath),
        isOpen: true,
        isModified: false
      };

      setFiles(prev => [...prev, newFile]);
      setActiveFile(filePath);
      
    } catch (error) {
      console.error('Failed to open file:', error);
      toast.error('Failed to open file');
    } finally {
      setLoading(false);
    }
  };

  const closeFile = (filePath: string) => {
    const file = files.find(f => f.path === filePath);
    if (file?.isModified) {
      if (!confirm('File has unsaved changes. Are you sure you want to close it?')) {
        return;
      }
    }

    setFiles(prev => prev.filter(f => f.path !== filePath));
    
    if (activeFile === filePath) {
      const remainingFiles = files.filter(f => f.path !== filePath);
      setActiveFile(remainingFiles.length > 0 ? remainingFiles[remainingFiles.length - 1].path : null);
    }
  };

  const saveFile = async (filePath: string) => {
    try {
      const file = files.find(f => f.path === filePath);
      if (!file) return;

      await apiService.fileOperation('edit', filePath, file.content);
      
      setFiles(prev => prev.map(f => 
        f.path === filePath ? { ...f, isModified: false } : f
      ));
      
      toast.success('File saved successfully');
    } catch (error) {
      console.error('Failed to save file:', error);
      toast.error('Failed to save file');
    }
  };

  const updateFileContent = (filePath: string, content: string) => {
    setFiles(prev => prev.map(f => 
      f.path === filePath ? { ...f, content, isModified: true } : f
    ));
  };

  const runCode = async () => {
    if (!activeFile) {
      toast.error('No file selected');
      return;
    }

    const file = files.find(f => f.path === activeFile);
    if (!file) return;

    try {
      // Save file first
      await saveFile(activeFile);

      // Execute code based on language
      let command = '';
      switch (file.language) {
        case 'python':
          command = `python ${file.path}`;
          break;
        case 'javascript':
          command = `node ${file.path}`;
          break;
        case 'shell':
          command = `bash ${file.path}`;
          break;
        default:
          toast.error(`Running ${file.language} files is not supported yet`);
          return;
      }

      await websocketService.sendCommand(command);
      toast.success('Code execution started');
    } catch (error) {
      console.error('Failed to run code:', error);
      toast.error('Failed to run code');
    }
  };

  const createNewFile = () => {
    const fileName = prompt('Enter file name:');
    if (!fileName) return;

    const newFile: File = {
      name: fileName,
      path: `./${fileName}`,
      content: '',
      language: getLanguageFromExtension(fileName),
      isOpen: true,
      isModified: true
    };

    setFiles(prev => [...prev, newFile]);
    setActiveFile(newFile.path);
  };

  const currentFile = files.find(f => f.path === activeFile);

  return (
    <CodeEditorContainer>
      <Header>
        <Title>
          <FaCode />
          Code Editor
        </Title>
        <Toolbar>
          <ToolButton onClick={createNewFile}>
            <FaPlus />
            New
          </ToolButton>
          <ToolButton onClick={() => openFile('./example.py')}>
            <FaFolderOpen />
            Open
          </ToolButton>
          <ToolButton 
            onClick={() => activeFile && saveFile(activeFile)}
            disabled={!currentFile?.isModified}
          >
            <FaSave />
            Save
          </ToolButton>
          <ToolButton 
            variant="primary"
            onClick={runCode}
            disabled={!activeFile}
          >
            <FaPlay />
            Run
          </ToolButton>
        </Toolbar>
      </Header>

      <MainContent>
        <Sidebar>
          <SidebarHeader>
            <SidebarTitle>Files</SidebarTitle>
          </SidebarHeader>
          <FileTree>
            {files.map((file) => (
              <FileTreeItem
                key={file.path}
                level={0}
                active={file.path === activeFile}
                onClick={() => setActiveFile(file.path)}
              >
                <FileIcon>
                  <FaFileCode />
                </FileIcon>
                <FileName>{file.name}</FileName>
                {file.isModified && <ModifiedIndicator />}
              </FileTreeItem>
            ))}
          </FileTree>
        </Sidebar>

        <EditorArea>
          {files.length > 0 && (
            <Tabs>
              {files.map((file) => (
                <Tab
                  key={file.path}
                  active={file.path === activeFile}
                  onClick={() => setActiveFile(file.path)}
                >
                  <FileIcon>
                    <FaFileCode />
                  </FileIcon>
                  <TabName>{file.name}</TabName>
                  {file.isModified && <ModifiedIndicator />}
                  <TabClose onClick={(e) => {
                    e.stopPropagation();
                    closeFile(file.path);
                  }}>
                    ×
                  </TabClose>
                </Tab>
              ))}
            </Tabs>
          )}

          <EditorContainer>
            {currentFile ? (
              <Editor
                height="100%"
                language={currentFile.language}
                value={currentFile.content}
                onChange={(value) => updateFileContent(currentFile.path, value || '')}
                theme="vs-dark"
                options={{
                  fontSize: 14,
                  fontFamily: 'JetBrains Mono, Monaco, Consolas, monospace',
                  minimap: { enabled: true },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  insertSpaces: true,
                  wordWrap: 'on',
                  lineNumbers: 'on',
                  folding: true,
                  bracketPairColorization: { enabled: true },
                  guides: {
                    bracketPairs: true,
                    indentation: true
                  }
                }}
              />
            ) : (
              <WelcomeScreen>
                <WelcomeIcon>
                  <FaCode />
                </WelcomeIcon>
                <WelcomeTitle>Welcome to Code Editor</WelcomeTitle>
                <WelcomeText>
                  Open a file to start coding, or create a new file to begin your project.
                </WelcomeText>
                <ToolButton onClick={createNewFile}>
                  <FaPlus />
                  Create New File
                </ToolButton>
              </WelcomeScreen>
            )}
          </EditorContainer>
        </EditorArea>
      </MainContent>

      <StatusBar>
        <StatusLeft>
          <span>
            {currentFile ? `${currentFile.language.toUpperCase()} • ${currentFile.name}` : 'No file selected'}
          </span>
          {currentFile?.isModified && (
            <span style={{ color: '#f59e0b' }}>• Modified</span>
          )}
        </StatusLeft>
        
        <StatusRight>
          <span>Ready</span>
        </StatusRight>
      </StatusBar>
    </CodeEditorContainer>
  );
};

export default CodeEditor;
