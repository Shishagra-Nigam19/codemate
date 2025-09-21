import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  FaCpu,
  FaMemory,
  FaHdd,
  FaNetworkWired,
  FaThermometerHalf,
  FaTachometerAlt,
  FaServer,
  FaRefresh,
  FaDownload,
  FaUpload
} from 'react-icons/fa';
import toast from 'react-hot-toast';

import { apiService } from '../services/api';

interface SystemData {
  timestamp: string;
  cpu_percent: number;
  memory_percent: number;
  disk_percent: number;
  network_sent: number;
  network_recv: number;
}

interface SystemInfo {
  cpu_usage: string;
  cpu_count: number;
  memory_total: string;
  memory_used: string;
  memory_percent: string;
  disk_total: string;
  disk_used: string;
  disk_percent: string;
  platform: string;
  python_version: string;
  boot_time: string;
  network_sent: string;
  network_recv: string;
}

const MonitorContainer = styled.div`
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
  display: flex;
  align-items: center;
  gap: 8px;
`;

const RefreshButton = styled.button`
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
`;

const Content = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
  padding: 16px;
`;

const StatCard = styled(motion.div)`
  background: #374151;
  border: 1px solid #4b5563;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const StatHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const StatIcon = styled.div<{ color: string }>`
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.color};
  background: rgba(75, 85, 99, 0.3);
  border-radius: 6px;
`;

const StatTitle = styled.h3`
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0;
`;

const StatValue = styled.div`
  font-size: 24px;
  font-weight: 700;
  color: #e4e4e7;
  font-family: 'JetBrains Mono', monospace;
`;

const StatSubtext = styled.div`
  font-size: 12px;
  color: #9ca3af;
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 6px;
  background: #1f2937;
  border-radius: 3px;
  overflow: hidden;
`;

const ProgressFill = styled.div<{ percentage: number; color: string }>`
  height: 100%;
  width: ${props => props.percentage}%;
  background: ${props => props.color};
  transition: width 0.3s ease;
`;

const ChartsSection = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 16px;
`;

const ChartContainer = styled.div`
  background: #374151;
  border: 1px solid #4b5563;
  border-radius: 8px;
  padding: 16px;
  height: 300px;
`;

const ChartTitle = styled.h3`
  font-size: 16px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0 0 16px;
`;

const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  padding: 16px;
`;

const InfoCard = styled.div`
  background: #374151;
  border: 1px solid #4b5563;
  border-radius: 8px;
  padding: 16px;
`;

const InfoTitle = styled.h4`
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0 0 8px;
`;

const InfoValue = styled.div`
  font-size: 12px;
  color: #9ca3af;
  font-family: 'JetBrains Mono', monospace;
`;

const SystemMonitor: React.FC = () => {
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [systemData, setSystemData] = useState<SystemData[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSystemInfo = async () => {
    try {
      const response = await apiService.getSystemInfo();
      setSystemInfo(response.data.info);
    } catch (error) {
      console.error('Failed to fetch system info:', error);
      toast.error('Failed to fetch system information');
    }
  };

  const fetchSystemData = async () => {
    try {
      const response = await apiService.getSystemMonitor();
      const data = response.data.data;
      
      const newDataPoint: SystemData = {
        timestamp: new Date().toLocaleTimeString(),
        cpu_percent: data.cpu_percent,
        memory_percent: data.memory.percent,
        disk_percent: (data.disk.used / data.disk.total) * 100,
        network_sent: data.network_sent || 0,
        network_recv: data.network_recv || 0
      };

      setSystemData(prev => {
        const updated = [...prev, newDataPoint];
        return updated.slice(-20); // Keep last 20 data points
      });
    } catch (error) {
      console.error('Failed to fetch system data:', error);
    }
  };

  useEffect(() => {
    fetchSystemInfo();
    fetchSystemData();

    // Set up polling for real-time data
    const interval = setInterval(fetchSystemData, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    Promise.all([fetchSystemInfo(), fetchSystemData()])
      .finally(() => setLoading(false));
  };

  const getStatusColor = (percentage: number) => {
    if (percentage < 50) return '#10b981';
    if (percentage < 80) return '#f59e0b';
    return '#ef4444';
  };

  const formatBytes = (bytes: number) => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const latestData = systemData[systemData.length - 1];

  const pieData = latestData ? [
    { name: 'Used', value: latestData.cpu_percent, color: getStatusColor(latestData.cpu_percent) },
    { name: 'Free', value: 100 - latestData.cpu_percent, color: '#374151' }
  ] : [];

  return (
    <MonitorContainer>
      <Header>
        <Title>
          <FaServer />
          System Monitor
        </Title>
        <RefreshButton onClick={handleRefresh} disabled={loading}>
          <FaRefresh className={loading ? 'spin' : ''} />
          Refresh
        </RefreshButton>
      </Header>

      <Content>
        <StatsGrid>
          <StatCard
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <StatHeader>
              <StatIcon color="#3b82f6">
                <FaCpu />
              </StatIcon>
              <StatTitle>CPU Usage</StatTitle>
            </StatHeader>
            <StatValue>
              {latestData ? `${latestData.cpu_percent.toFixed(1)}%` : '0%'}
            </StatValue>
            <ProgressBar>
              <ProgressFill
                percentage={latestData?.cpu_percent || 0}
                color={getStatusColor(latestData?.cpu_percent || 0)}
              />
            </ProgressBar>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <StatHeader>
              <StatIcon color="#10b981">
                <FaMemory />
              </StatIcon>
              <StatTitle>Memory Usage</StatTitle>
            </StatHeader>
            <StatValue>
              {latestData ? `${latestData.memory_percent.toFixed(1)}%` : '0%'}
            </StatValue>
            <ProgressBar>
              <ProgressFill
                percentage={latestData?.memory_percent || 0}
                color={getStatusColor(latestData?.memory_percent || 0)}
              />
            </ProgressBar>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <StatHeader>
              <StatIcon color="#f59e0b">
                <FaHdd />
              </StatIcon>
              <StatTitle>Disk Usage</StatTitle>
            </StatHeader>
            <StatValue>
              {latestData ? `${latestData.disk_percent.toFixed(1)}%` : '0%'}
            </StatValue>
            <ProgressBar>
              <ProgressFill
                percentage={latestData?.disk_percent || 0}
                color={getStatusColor(latestData?.disk_percent || 0)}
              />
            </ProgressBar>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <StatHeader>
              <StatIcon color="#8b5cf6">
                <FaNetworkWired />
              </StatIcon>
              <StatTitle>Network</StatTitle>
            </StatHeader>
            <StatValue>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaDownload color="#ef4444" />
                <span>{latestData ? formatBytes(latestData.network_sent) : '0 B'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaUpload color="#10b981" />
                <span>{latestData ? formatBytes(latestData.network_recv) : '0 B'}</span>
              </div>
            </StatValue>
          </StatCard>
        </StatsGrid>

        <ChartsSection>
          <ChartContainer>
            <ChartTitle>CPU & Memory Usage Over Time</ChartTitle>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={systemData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" />
                <XAxis 
                  dataKey="timestamp" 
                  stroke="#9ca3af"
                  fontSize={12}
                />
                <YAxis 
                  stroke="#9ca3af"
                  fontSize={12}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    border: '1px solid #4b5563',
                    borderRadius: '6px',
                    color: '#e4e4e7'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cpu_percent"
                  stroke="#3b82f6"
                  fill="rgba(59, 130, 246, 0.2)"
                  name="CPU %"
                />
                <Area
                  type="monotone"
                  dataKey="memory_percent"
                  stroke="#10b981"
                  fill="rgba(16, 185, 129, 0.2)"
                  name="Memory %"
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>
        </ChartsSection>

        {systemInfo && (
          <InfoGrid>
            <InfoCard>
              <InfoTitle>System Information</InfoTitle>
              <InfoValue>Platform: {systemInfo.platform}</InfoValue>
              <InfoValue>Python: {systemInfo.python_version}</InfoValue>
              <InfoValue>CPU Cores: {systemInfo.cpu_count}</InfoValue>
            </InfoCard>

            <InfoCard>
              <InfoTitle>Memory Details</InfoTitle>
              <InfoValue>Total: {systemInfo.memory_total}</InfoValue>
              <InfoValue>Used: {systemInfo.memory_used}</InfoValue>
              <InfoValue>Available: {systemInfo.memory_percent}</InfoValue>
            </InfoCard>

            <InfoCard>
              <InfoTitle>Storage Details</InfoTitle>
              <InfoValue>Total: {systemInfo.disk_total}</InfoValue>
              <InfoValue>Used: {systemInfo.disk_used}</InfoValue>
              <InfoValue>Free: {systemInfo.disk_percent}</InfoValue>
            </InfoCard>

            <InfoCard>
              <InfoTitle>Network Statistics</InfoTitle>
              <InfoValue>Sent: {systemInfo.network_sent}</InfoValue>
              <InfoValue>Received: {systemInfo.network_recv}</InfoValue>
              <InfoValue>Boot Time: {new Date(systemInfo.boot_time).toLocaleString()}</InfoValue>
            </InfoCard>
          </InfoGrid>
        )}
      </Content>
    </MonitorContainer>
  );
};

export default SystemMonitor;
