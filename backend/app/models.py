"""
Pydantic models for CodeMate Terminal API
"""

from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

# User models
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    last_login: Optional[datetime] = None
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    expires_in: int

# Terminal session models
class TerminalSessionBase(BaseModel):
    session_id: str
    current_directory: str = "/"

class TerminalSessionCreate(TerminalSessionBase):
    user_id: Optional[int] = None

class TerminalSession(TerminalSessionBase):
    id: int
    user_id: Optional[int] = None
    created_at: datetime
    last_activity: datetime
    is_active: bool
    
    class Config:
        from_attributes = True

# Command models
class CommandRequest(BaseModel):
    command: str
    session_id: str
    user_id: Optional[str] = None

class CommandResponse(BaseModel):
    success: bool
    result: str
    timestamp: datetime
    session_id: Optional[str] = None

class CommandHistory(BaseModel):
    id: int
    session_id: str
    command: str
    result: Optional[str] = None
    timestamp: datetime
    directory: Optional[str] = None

# File operation models
class FileOperationRequest(BaseModel):
    operation: str  # 'create', 'edit', 'delete', 'move', 'copy'
    path: str
    content: Optional[str] = None
    destination: Optional[str] = None

class FileOperationResponse(BaseModel):
    success: bool
    result: str
    file_path: Optional[str] = None

class FileInfo(BaseModel):
    name: str
    path: str
    is_directory: bool
    size: Optional[int] = None
    modified: Optional[datetime] = None

class DirectoryListing(BaseModel):
    success: bool
    files: List[FileInfo]
    current_path: str

# AI models
class AIRequest(BaseModel):
    command: str
    session_id: str
    user_id: Optional[str] = None

class AIResponse(BaseModel):
    success: bool
    result: str
    suggestions: Optional[List[str]] = None
    timestamp: datetime

class CommandSuggestion(BaseModel):
    command: str
    description: str
    category: str

# System monitoring models
class SystemInfo(BaseModel):
    cpu_usage: str
    cpu_count: int
    memory_total: str
    memory_used: str
    memory_percent: str
    disk_total: str
    disk_used: str
    disk_percent: str
    platform: str
    python_version: str
    boot_time: str
    network_sent: str
    network_recv: str

class SystemMonitor(BaseModel):
    success: bool
    data: Dict[str, Any]
    timestamp: datetime

# Collaboration models
class CollaborationInvite(BaseModel):
    session_id: str
    user_id: str
    permissions: str = "read"  # read, write, admin

class CollaborationSession(BaseModel):
    id: int
    session_id: str
    owner_id: int
    participant_id: int
    permissions: str
    joined_at: datetime
    is_active: bool

# WebSocket models
class WebSocketMessage(BaseModel):
    type: str  # command, ai_request, output, ai_output, error
    command: Optional[str] = None
    result: Optional[str] = None
    timestamp: Optional[str] = None
    session_id: Optional[str] = None

# Error models
class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    details: Optional[str] = None
    timestamp: datetime

# Health check model
class HealthCheck(BaseModel):
    status: str
    timestamp: datetime
    version: str
    services: Dict[str, str]  # service_name: status
