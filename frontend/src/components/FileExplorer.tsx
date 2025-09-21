import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaFolder,
  FaFolderOpen,
  FaFile,
  FaFileCode,
  FaFileImage,
  FaFilePdf,
  FaFileArchive,
  FaChevronRight,
  FaChevronDown,
  FaPlus,
  FaUpload,
  FaDownload,
  FaTrash,
  FaEdit,
  FaCopy,
  FaCut,
  FaPaste,
  FaSearch,
  FaRefresh
} from 'react-icons/fa';
import toast from 'react-hot-toast';

import { apiService } from '../services/api';

interface FileItem {
  name: string;
  path: string;
  is_directory: boolean;
  size?: number;
  modified?: string;
  type: string;
  extension: string;
}

const FileExplorerContainer = styled.div`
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
  padding: 16px;
  border-bottom: 1px solid #4b5563;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h2`
  font-size: 18px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ToolButton = styled.button`
  background: rgba(75, 85, 99, 0.3);
  border: 1px solid #6b7280;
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
    background: rgba(75, 85, 99, 0.5);
    border-color: #9ca3af;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SearchBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 6px;
  padding: 8px 12px;
  margin: 16px;
`;

const SearchInput = styled.input`
  background: none;
  border: none;
  color: #f9fafb;
  font-size: 14px;
  flex: 1;
  outline: none;

  &::placeholder {
    color: #6b7280;
  }
`;

const FileTree = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0 16px 16px;
`;

const FileItem = styled(motion.div)<{ level: number; selected?: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin-left: ${props => props.level * 16}px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.selected ? 'rgba(59, 130, 246, 0.1)' : 'transparent'};
  border: ${props => props.selected ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid transparent'};

  &:hover {
    background: ${props => props.selected ? 'rgba(59, 130, 246, 0.15)' : 'rgba(75, 85, 99, 0.2)'};
  }
`;

const ExpandIcon = styled.div<{ expanded: boolean }>`
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  transition: transform 0.2s;
  transform: ${props => props.expanded ? 'rotate(90deg)' : 'rotate(0deg)'};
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
  font-size: 14px;
  font-family: 'JetBrains Mono', monospace;
`;

const FileSize = styled.span`
  color: #6b7280;
  font-size: 12px;
  margin-left: auto;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6b7280;
  text-align: center;
`;

const EmptyIcon = styled.div`
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
`;

const EmptyText = styled.p`
  font-size: 16px;
  margin: 0;
`;

const ContextMenu = styled(motion.div)`
  position: fixed;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 8px;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  padding: 8px 0;
  z-index: 1000;
  min-width: 150px;
`;

const ContextMenuItem = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  background: none;
  border: none;
  color: #e4e4e7;
  cursor: pointer;
  font-size: 14px;
  text-align: left;
  transition: background-color 0.2s;

  &:hover {
    background: rgba(75, 85, 99, 0.3);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const FileExplorer: React.FC = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [currentPath, setCurrentPath] = useState('/');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    file?: FileItem;
  }>({ visible: false, x: 0, y: 0 });

  useEffect(() => {
    loadFiles(currentPath);
  }, [currentPath]);

  const loadFiles = async (path: string) => {
    setLoading(true);
    try {
      const response = await apiService.listFiles(path);
      setFiles(response.data.files || []);
    } catch (error) {
      console.error('Failed to load files:', error);
      toast.error('Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const getFileIcon = (file: FileItem) => {
    if (file.is_directory) {
      return expandedFolders.has(file.path) ? <FaFolderOpen /> : <FaFolder />;
    }

    switch (file.extension) {
      case '.js':
      case '.ts':
      case '.jsx':
      case '.tsx':
      case '.py':
      case '.java':
      case '.cpp':
      case '.c':
      case '.cs':
      case '.php':
      case '.rb':
      case '.go':
      case '.rs':
        return <FaFileCode />;
      case '.jpg':
      case '.jpeg':
      case '.png':
      case '.gif':
      case '.bmp':
      case '.svg':
      case '.webp':
        return <FaFileImage />;
      case '.pdf':
        return <FaFilePdf />;
      case '.zip':
      case '.rar':
      case '.7z':
      case '.tar':
      case '.gz':
        return <FaFileArchive />;
      default:
        return <FaFile />;
    }
  };

  const formatFileSize = (size?: number) => {
    if (!size) return '';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let fileSize = size;

    while (fileSize >= 1024 && unitIndex < units.length - 1) {
      fileSize /= 1024;
      unitIndex++;
    }

    return `${fileSize.toFixed(1)} ${units[unitIndex]}`;
  };

  const toggleFolder = (file: FileItem) => {
    if (!file.is_directory) return;

    const newExpanded = new Set(expandedFolders);
    if (expandedFolders.has(file.path)) {
      newExpanded.delete(file.path);
    } else {
      newExpanded.add(file.path);
    }
    setExpandedFolders(newExpanded);
  };

  const handleFileClick = (file: FileItem) => {
    if (file.is_directory) {
      toggleFolder(file);
    } else {
      setSelectedFile(file.path);
    }
  };

  const handleContextMenu = (e: React.MouseEvent, file: FileItem) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      file
    });
  };

  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0 });
  };

  useEffect(() => {
    const handleClickOutside = () => closeContextMenu();
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleContextAction = async (action: string, file?: FileItem) => {
    if (!file) return;

    try {
      switch (action) {
        case 'delete':
          await apiService.fileOperation('delete', file.path);
          toast.success('File deleted successfully');
          loadFiles(currentPath);
          break;
        case 'copy':
          // TODO: Implement copy to clipboard
          toast.info('Copy functionality coming soon');
          break;
        case 'rename':
          // TODO: Implement rename
          toast.info('Rename functionality coming soon');
          break;
        case 'download':
          // TODO: Implement download
          toast.info('Download functionality coming soon');
          break;
      }
    } catch (error) {
      toast.error(`Failed to ${action} file`);
    }

    closeContextMenu();
  };

  const filteredFiles = files.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderFileTree = (items: FileItem[], level: number = 0) => {
    return items.map((file) => (
      <React.Fragment key={file.path}>
        <FileItem
          level={level}
          selected={selectedFile === file.path}
          onClick={() => handleFileClick(file)}
          onContextMenu={(e) => handleContextMenu(e, file)}
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
        >
          {file.is_directory && (
            <ExpandIcon expanded={expandedFolders.has(file.path)}>
              <FaChevronRight />
            </ExpandIcon>
          )}
          {!file.is_directory && <div style={{ width: '16px' }} />}
          
          <FileIcon>
            {getFileIcon(file)}
          </FileIcon>
          
          <FileName>{file.name}</FileName>
          
          {!file.is_directory && file.size && (
            <FileSize>{formatFileSize(file.size)}</FileSize>
          )}
        </FileItem>

        <AnimatePresence>
          {file.is_directory && expandedFolders.has(file.path) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              {/* TODO: Load subdirectory contents */}
            </motion.div>
          )}
        </AnimatePresence>
      </React.Fragment>
    ));
  };

  return (
    <FileExplorerContainer>
      <Header>
        <Title>File Explorer</Title>
        <Toolbar>
          <ToolButton onClick={() => loadFiles(currentPath)}>
            <FaRefresh />
            Refresh
          </ToolButton>
          <ToolButton>
            <FaUpload />
            Upload
          </ToolButton>
          <ToolButton>
            <FaPlus />
            New
          </ToolButton>
        </Toolbar>
      </Header>

      <SearchBar>
        <FaSearch color="#6b7280" />
        <SearchInput
          type="text"
          placeholder="Search files..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </SearchBar>

      <FileTree>
        {loading ? (
          <EmptyState>
            <EmptyText>Loading files...</EmptyText>
          </EmptyState>
        ) : filteredFiles.length === 0 ? (
          <EmptyState>
            <EmptyIcon>
              <FaFolder />
            </EmptyIcon>
            <EmptyText>
              {searchQuery ? 'No files found matching your search' : 'No files in this directory'}
            </EmptyText>
          </EmptyState>
        ) : (
          renderFileTree(filteredFiles)
        )}
      </FileTree>

      <AnimatePresence>
        {contextMenu.visible && (
          <ContextMenu
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <ContextMenuItem onClick={() => handleContextAction('copy', contextMenu.file)}>
              <FaCopy />
              Copy
            </ContextMenuItem>
            <ContextMenuItem onClick={() => handleContextAction('rename', contextMenu.file)}>
              <FaEdit />
              Rename
            </ContextMenuItem>
            <ContextMenuItem onClick={() => handleContextAction('download', contextMenu.file)}>
              <FaDownload />
              Download
            </ContextMenuItem>
            <ContextMenuItem onClick={() => handleContextAction('delete', contextMenu.file)}>
              <FaTrash />
              Delete
            </ContextMenuItem>
          </ContextMenu>
        )}
      </AnimatePresence>
    </FileExplorerContainer>
  );
};

export default FileExplorer;
