import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import {
  FaTerminal,
  FaFolder,
  FaCode,
  FaChartLine,
  FaUsers,
  FaChevronLeft,
  FaChevronRight,
  FaCog,
  FaQuestionCircle,
  FaGithub,
  FaMoon,
  FaSun
} from 'react-icons/fa';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const SidebarContainer = styled(motion.div)<{ collapsed: boolean }>`
  width: ${props => props.collapsed ? '60px' : '280px'};
  background: rgba(31, 41, 55, 0.95);
  backdrop-filter: blur(10px);
  border-right: 1px solid rgba(75, 85, 99, 0.3);
  display: flex;
  flex-direction: column;
  transition: width 0.3s ease;
  z-index: 100;
`;

const SidebarHeader = styled.div`
  padding: 16px;
  border-bottom: 1px solid rgba(75, 85, 99, 0.3);
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Logo = styled.div<{ collapsed: boolean }>`
  font-family: 'JetBrains Mono', monospace;
  font-size: ${props => props.collapsed ? '16px' : '18px'};
  font-weight: 700;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6, #ec4899);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  white-space: nowrap;
  overflow: hidden;
`;

const ToggleButton = styled.button`
  background: none;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  padding: 8px;
  border-radius: 6px;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: rgba(75, 85, 99, 0.3);
    color: #e4e4e7;
  }
`;

const Navigation = styled.nav`
  flex: 1;
  padding: 16px 0;
  overflow-y: auto;
`;

const NavGroup = styled.div`
  margin-bottom: 24px;
`;

const GroupTitle = styled.div<{ collapsed: boolean }>`
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 0 16px 8px;
  display: ${props => props.collapsed ? 'none' : 'block'};
`;

const NavItem = styled(motion.button)<{ active: boolean; collapsed: boolean }>`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.1)' : 'transparent'};
  border: none;
  color: ${props => props.active ? '#3b82f6' : '#9ca3af'};
  cursor: pointer;
  transition: all 0.2s;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  position: relative;

  &:hover {
    background: ${props => props.active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(75, 85, 99, 0.2)'};
    color: ${props => props.active ? '#3b82f6' : '#e4e4e7'};
  }

  ${props => props.active && `
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 3px;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    }
  `}
`;

const NavIcon = styled.div`
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const NavText = styled.span<{ collapsed: boolean }>`
  display: ${props => props.collapsed ? 'none' : 'block'};
  white-space: nowrap;
  overflow: hidden;
`;

const SidebarFooter = styled.div`
  padding: 16px;
  border-top: 1px solid rgba(75, 85, 99, 0.3);
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const FooterItem = styled.button<{ collapsed: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: none;
  border: none;
  color: #6b7280;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 13px;

  &:hover {
    background: rgba(75, 85, 99, 0.2);
    color: #e4e4e7;
  }

  ${NavText} {
    display: ${props => props.collapsed ? 'none' : 'block'};
  }
`;

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle, activeTab, onTabChange }) => {
  const mainTabs = [
    { id: 'terminal', label: 'Terminal', icon: FaTerminal },
    { id: 'files', label: 'Files', icon: FaFolder },
    { id: 'editor', label: 'Editor', icon: FaCode },
    { id: 'monitor', label: 'Monitor', icon: FaChartLine },
    { id: 'collaboration', label: 'Collaborate', icon: FaUsers },
  ];

  const footerItems = [
    { id: 'settings', label: 'Settings', icon: FaCog },
    { id: 'help', label: 'Help', icon: FaQuestionCircle },
    { id: 'github', label: 'GitHub', icon: FaGithub },
    { id: 'theme', label: 'Theme', icon: FaSun },
  ];

  const handleTabClick = (tabId: string) => {
    onTabChange(tabId);
  };

  const handleFooterClick = (itemId: string) => {
    switch (itemId) {
      case 'github':
        window.open('https://github.com/yourusername/codemate-terminal', '_blank');
        break;
      case 'help':
        // Show help modal
        break;
      case 'settings':
        // Show settings modal
        break;
      case 'theme':
        // Toggle theme
        break;
      default:
        break;
    }
  };

  return (
    <SidebarContainer
      collapsed={collapsed}
      initial={false}
      animate={{ width: collapsed ? 60 : 280 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
    >
      <SidebarHeader>
        {!collapsed && (
          <Logo collapsed={collapsed}>
            CodeMate
          </Logo>
        )}
        <ToggleButton onClick={onToggle}>
          {collapsed ? <FaChevronRight /> : <FaChevronLeft />}
        </ToggleButton>
      </SidebarHeader>

      <Navigation>
        <NavGroup>
          <GroupTitle collapsed={collapsed}>Main</GroupTitle>
          {mainTabs.map((tab) => (
            <NavItem
              key={tab.id}
              active={activeTab === tab.id}
              collapsed={collapsed}
              onClick={() => handleTabClick(tab.id)}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
            >
              <NavIcon>
                <tab.icon />
              </NavIcon>
              <NavText collapsed={collapsed}>{tab.label}</NavText>
            </NavItem>
          ))}
        </NavGroup>
      </Navigation>

      <SidebarFooter>
        {footerItems.map((item) => (
          <FooterItem
            key={item.id}
            collapsed={collapsed}
            onClick={() => handleFooterClick(item.id)}
          >
            <NavIcon>
              <item.icon />
            </NavIcon>
            <NavText collapsed={collapsed}>{item.label}</NavText>
          </FooterItem>
        ))}
      </SidebarFooter>
    </SidebarContainer>
  );
};

export default Sidebar;
