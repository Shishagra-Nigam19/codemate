import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaUsers,
  FaPlus,
  FaUserPlus,
  FaShare,
  FaCopy,
  FaVideo,
  FaComments,
  FaUser,
  FaUserCheck,
  FaUserTimes,
  FaCrown,
  FaEye,
  FaEdit,
  FaTrash,
  FaBell,
  FaBellSlash
} from 'react-icons/fa';
import toast from 'react-hot-toast';

import { apiService } from '../services/api';
import { websocketService } from '../services/websocket';

interface CollaborationSession {
  id: string;
  name: string;
  owner_id: string;
  participants: Array<{
    user_id: string;
    username: string;
    permissions: 'read' | 'write' | 'admin';
    joined_at: string;
    is_active: boolean;
  }>;
  created_at: string;
  is_active: boolean;
}

interface ActiveUser {
  user_id: string;
  username: string;
  joined_at: string;
  last_activity: string;
}

const CollaborationContainer = styled.div`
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

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  background: ${props => 
    props.variant === 'primary' ? 'linear-gradient(135deg, #3b82f6, #2563eb)' :
    'rgba(75, 85, 99, 0.3)'
  };
  border: 1px solid ${props => 
    props.variant === 'primary' ? '#3b82f6' : '#6b7280'
  };
  border-radius: 6px;
  padding: 8px 16px;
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
      props.variant === 'primary' ? 'linear-gradient(135deg, #2563eb, #1d4ed8)' :
      'rgba(75, 85, 99, 0.5)'
    };
    border-color: ${props => 
      props.variant === 'primary' ? '#2563eb' : '#9ca3af'
    };
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Content = styled.div`
  flex: 1;
  display: flex;
  overflow: hidden;
`;

const Sidebar = styled.div`
  width: 300px;
  background: #374151;
  border-right: 1px solid #4b5563;
  display: flex;
  flex-direction: column;
`;

const SidebarSection = styled.div`
  padding: 16px;
  border-bottom: 1px solid #4b5563;
`;

const SectionTitle = styled.h3`
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0 0 12px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const SessionList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const SessionItem = styled.div<{ active?: boolean }>`
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.1)' : 'transparent'};
  border: 1px solid ${props => props.active ? 'rgba(59, 130, 246, 0.3)' : 'transparent'};
  border-radius: 6px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: ${props => props.active ? 'rgba(59, 130, 246, 0.15)' : 'rgba(75, 85, 99, 0.2)'};
  }
`;

const SessionName = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: #e4e4e7;
  margin-bottom: 4px;
`;

const SessionInfo = styled.div`
  font-size: 12px;
  color: #9ca3af;
`;

const ActiveUsersList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const UserItem = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  background: rgba(75, 85, 99, 0.2);
  border-radius: 6px;
`;

const UserAvatar = styled.div<{ color: string }>`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${props => props.color};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 12px;
  font-weight: 600;
`;

const UserInfo = styled.div`
  flex: 1;
`;

const UserName = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: #e4e4e7;
`;

const UserStatus = styled.div`
  font-size: 12px;
  color: #9ca3af;
`;

const UserActions = styled.div`
  display: flex;
  gap: 4px;
`;

const UserActionButton = styled.button<{ variant?: 'danger' }>`
  background: ${props => props.variant === 'danger' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(75, 85, 99, 0.3)'};
  border: 1px solid ${props => props.variant === 'danger' ? 'rgba(239, 68, 68, 0.3)' : '#6b7280'};
  border-radius: 4px;
  padding: 4px 8px;
  color: ${props => props.variant === 'danger' ? '#fca5a5' : '#e4e4e7'};
  cursor: pointer;
  font-size: 10px;
  transition: all 0.2s;

  &:hover {
    background: ${props => props.variant === 'danger' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(75, 85, 99, 0.5)'};
  }
`;

const MainArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
`;

const ChatArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #374151;
  border: 1px solid #4b5563;
  border-radius: 8px;
  overflow: hidden;
`;

const ChatHeader = styled.div`
  background: #4b5563;
  padding: 12px 16px;
  border-bottom: 1px solid #6b7280;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const ChatTitle = styled.h3`
  font-size: 14px;
  font-weight: 600;
  color: #f9fafb;
  margin: 0;
`;

const ChatMessages = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Message = styled.div<{ isOwn?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: ${props => props.isOwn ? 'flex-end' : 'flex-start'};
  max-width: 70%;
`;

const MessageHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
`;

const MessageAvatar = styled.div<{ color: string }>`
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: ${props => props.color};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 10px;
  font-weight: 600;
`;

const MessageSender = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: #e4e4e7;
`;

const MessageTime = styled.span`
  font-size: 10px;
  color: #9ca3af;
`;

const MessageContent = styled.div<{ isOwn?: boolean }>`
  background: ${props => props.isOwn ? '#3b82f6' : '#4b5563'};
  color: #f9fafb;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 14px;
  word-wrap: break-word;
`;

const ChatInput = styled.div`
  padding: 12px 16px;
  border-top: 1px solid #6b7280;
  display: flex;
  gap: 8px;
`;

const MessageInput = styled.input`
  flex: 1;
  background: #1f2937;
  border: 1px solid #4b5563;
  border-radius: 6px;
  padding: 8px 12px;
  color: #f9fafb;
  font-size: 14px;

  &:focus {
    outline: none;
    border-color: #3b82f6;
  }

  &::placeholder {
    color: #6b7280;
  }
`;

const SendButton = styled.button`
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border: none;
  border-radius: 6px;
  padding: 8px 16px;
  color: white;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s;

  &:hover {
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
  }
`;

const EmptyState = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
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

const CollaborationPanel: React.FC = () => {
  const [sessions, setSessions] = useState<CollaborationSession[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [messages, setMessages] = useState<Array<{
    id: string;
    user_id: string;
    username: string;
    content: string;
    timestamp: string;
  }>>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      loadActiveUsers(selectedSession);
      loadMessages(selectedSession);
    }
  }, [selectedSession]);

  const loadSessions = async () => {
    try {
      // Mock data for now - replace with actual API call
      const mockSessions: CollaborationSession[] = [
        {
          id: 'session1',
          name: 'Main Terminal Session',
          owner_id: 'user1',
          participants: [
            { user_id: 'user1', username: 'john_doe', permissions: 'admin', joined_at: new Date().toISOString(), is_active: true },
            { user_id: 'user2', username: 'jane_smith', permissions: 'write', joined_at: new Date().toISOString(), is_active: true }
          ],
          created_at: new Date().toISOString(),
          is_active: true
        }
      ];
      setSessions(mockSessions);
      if (mockSessions.length > 0) {
        setSelectedSession(mockSessions[0].id);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      toast.error('Failed to load collaboration sessions');
    }
  };

  const loadActiveUsers = async (sessionId: string) => {
    try {
      // Mock data for now
      const mockUsers: ActiveUser[] = [
        { user_id: 'user1', username: 'john_doe', joined_at: new Date().toISOString(), last_activity: new Date().toISOString() },
        { user_id: 'user2', username: 'jane_smith', joined_at: new Date().toISOString(), last_activity: new Date().toISOString() }
      ];
      setActiveUsers(mockUsers);
    } catch (error) {
      console.error('Failed to load active users:', error);
    }
  };

  const loadMessages = async (sessionId: string) => {
    try {
      // Mock data for now
      const mockMessages = [
        {
          id: '1',
          user_id: 'user1',
          username: 'john_doe',
          content: 'Welcome to the collaboration session!',
          timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString()
        },
        {
          id: '2',
          user_id: 'user2',
          username: 'jane_smith',
          content: 'Thanks for inviting me!',
          timestamp: new Date(Date.now() - 1000 * 60 * 3).toISOString()
        }
      ];
      setMessages(mockMessages);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const createSession = async () => {
    const sessionName = prompt('Enter session name:');
    if (!sessionName) return;

    try {
      setLoading(true);
      // TODO: Implement actual session creation
      toast.success('Session created successfully');
      loadSessions();
    } catch (error) {
      toast.error('Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  const inviteUser = async () => {
    const username = prompt('Enter username to invite:');
    if (!username || !selectedSession) return;

    try {
      setLoading(true);
      // TODO: Implement actual user invitation
      toast.success(`Invitation sent to ${username}`);
    } catch (error) {
      toast.error('Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedSession) return;

    try {
      const message = {
        id: Date.now().toString(),
        user_id: 'current_user', // Replace with actual user ID
        username: 'You', // Replace with actual username
        content: newMessage,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, message]);
      setNewMessage('');
      
      // TODO: Send message via WebSocket
      websocketService.sendCollaborationMessage(selectedSession, {
        type: 'chat_message',
        message: newMessage
      });
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const getUserColor = (userId: string) => {
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
    const index = userId.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const currentSession = sessions.find(s => s.id === selectedSession);

  return (
    <CollaborationContainer>
      <Header>
        <Title>
          <FaUsers />
          Collaboration
        </Title>
        <div style={{ display: 'flex', gap: '8px' }}>
          <ActionButton onClick={inviteUser} disabled={!selectedSession}>
            <FaUserPlus />
            Invite
          </ActionButton>
          <ActionButton variant="primary" onClick={createSession} disabled={loading}>
            <FaPlus />
            New Session
          </ActionButton>
        </div>
      </Header>

      <Content>
        <Sidebar>
          <SidebarSection>
            <SectionTitle>
              <FaShare />
              Sessions
            </SectionTitle>
            <SessionList>
              {sessions.map((session) => (
                <SessionItem
                  key={session.id}
                  active={session.id === selectedSession}
                  onClick={() => setSelectedSession(session.id)}
                >
                  <SessionName>{session.name}</SessionName>
                  <SessionInfo>
                    {session.participants.length} participants • {session.is_active ? 'Active' : 'Inactive'}
                  </SessionInfo>
                </SessionItem>
              ))}
            </SessionList>
          </SidebarSection>

          <SidebarSection>
            <SectionTitle>
              <FaUsers />
              Active Users
            </SectionTitle>
            <ActiveUsersList>
              {activeUsers.map((user) => (
                <UserItem key={user.user_id}>
                  <UserAvatar color={getUserColor(user.user_id)}>
                    {user.username.charAt(0).toUpperCase()}
                  </UserAvatar>
                  <UserInfo>
                    <UserName>{user.username}</UserName>
                    <UserStatus>Online</UserStatus>
                  </UserInfo>
                  <UserActions>
                    <UserActionButton title="Kick user">
                      <FaUserTimes />
                    </UserActionButton>
                  </UserActions>
                </UserItem>
              ))}
            </ActiveUsersList>
          </SidebarSection>
        </Sidebar>

        <MainArea>
          {currentSession ? (
            <ChatArea>
              <ChatHeader>
                <ChatTitle>
                  {currentSession.name}
                </ChatTitle>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <ActionButton>
                    <FaVideo />
                    Video
                  </ActionButton>
                  <ActionButton>
                    <FaCopy />
                    Copy Link
                  </ActionButton>
                </div>
              </ChatHeader>

              <ChatMessages>
                {messages.map((message) => (
                  <Message key={message.id} isOwn={message.user_id === 'current_user'}>
                    <MessageHeader>
                      <MessageAvatar color={getUserColor(message.user_id)}>
                        {message.username.charAt(0).toUpperCase()}
                      </MessageAvatar>
                      <MessageSender>{message.username}</MessageSender>
                      <MessageTime>{formatTime(message.timestamp)}</MessageTime>
                    </MessageHeader>
                    <MessageContent isOwn={message.user_id === 'current_user'}>
                      {message.content}
                    </MessageContent>
                  </Message>
                ))}
              </ChatMessages>

              <ChatInput>
                <MessageInput
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                />
                <SendButton onClick={sendMessage}>
                  Send
                </SendButton>
              </ChatInput>
            </ChatArea>
          ) : (
            <EmptyState>
              <EmptyIcon>
                <FaComments />
              </EmptyIcon>
              <EmptyText>
                Select a collaboration session to start chatting
              </EmptyText>
            </EmptyState>
          )}
        </MainArea>
      </Content>
    </CollaborationContainer>
  );
};

export default CollaborationPanel;
