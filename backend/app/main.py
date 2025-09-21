
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
import asyncio
import json
import os
import sys
import subprocess
import shutil
import psutil
import re
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime
import uuid
from sqlalchemy.orm import Session
from pydantic import BaseModel
import redis
from celery import Celery

# Import our modules
from .database import get_db, init_db
from .models import User, Session as UserSession, TerminalSession
from .terminal_core import TerminalCore
from .ai_service import AIService
from .collaboration import CollaborationManager
from .file_manager import FileManager
from .auth import AuthService

# Initialize FastAPI app
app = FastAPI(
    title="CodeMate Terminal API",
    description="Modern web-based terminal with AI integration and real-time collaboration",
    version="2.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Redis for real-time features
redis_client = redis.Redis(host='localhost', port=6379, db=0, decode_responses=True)

# Celery for background tasks
celery_app = Celery('codemate', broker='redis://localhost:6379/0')

# Initialize services
terminal_core = TerminalCore()
ai_service = AIService()
collaboration_manager = CollaborationManager(redis_client)
file_manager = FileManager()
auth_service = AuthService()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.terminal_sessions: Dict[str, TerminalCore] = {}
    
    async def connect(self, websocket: WebSocket, session_id: str):
        await websocket.accept()
        self.active_connections[session_id] = websocket
        if session_id not in self.terminal_sessions:
            self.terminal_sessions[session_id] = TerminalCore()
    
    def disconnect(self, session_id: str):
        if session_id in self.active_connections:
            del self.active_connections[session_id]
        if session_id in self.terminal_sessions:
            del self.terminal_sessions[session_id]
    
    async def send_personal_message(self, message: str, session_id: str):
        if session_id in self.active_connections:
            await self.active_connections[session_id].send_text(message)
    
    async def broadcast_to_session(self, message: str, session_id: str):
        """Broadcast message to all connections in a session"""
        # This would be used for collaboration features
        pass

manager = ConnectionManager()

# Pydantic models
class CommandRequest(BaseModel):
    command: str
    session_id: str
    user_id: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    password: str
    email: str

class FileOperationRequest(BaseModel):
    operation: str  # 'create', 'edit', 'delete', 'move', 'copy'
    path: str
    content: Optional[str] = None
    destination: Optional[str] = None

# Initialize database
@app.on_event("startup")
async def startup_event():
    init_db()

# WebSocket endpoint for real-time terminal
@app.websocket("/ws/terminal/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    await manager.connect(websocket, session_id)
    try:
        while True:
            # Receive command from client
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message["type"] == "command":
                # Execute command
                terminal = manager.terminal_sessions[session_id]
                result = await terminal.execute_command_async(message["command"])
                
                # Send result back
                response = {
                    "type": "output",
                    "command": message["command"],
                    "result": result,
                    "timestamp": datetime.now().isoformat()
                }
                await manager.send_personal_message(json.dumps(response), session_id)
            
            elif message["type"] == "ai_request":
                # Handle AI-powered commands
                ai_result = await ai_service.process_natural_language(message["command"])
                response = {
                    "type": "ai_output",
                    "command": message["command"],
                    "result": ai_result,
                    "timestamp": datetime.now().isoformat()
                }
                await manager.send_personal_message(json.dumps(response), session_id)
    
    except WebSocketDisconnect:
        manager.disconnect(session_id)

# Authentication endpoints
@app.post("/api/auth/register")
async def register_user(user_data: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new user"""
    return await auth_service.register_user(user_data, db)

@app.post("/api/auth/login")
async def login_user(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Login user and return JWT token"""
    return await auth_service.login_user(login_data, db)

@app.post("/api/auth/refresh")
async def refresh_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Refresh JWT token"""
    return await auth_service.refresh_token(credentials.credentials)

# Terminal API endpoints
@app.post("/api/terminal/execute")
async def execute_command(request: CommandRequest):
    """Execute a terminal command"""
    try:
        terminal = terminal_core
        result = await terminal.execute_command_async(request.command)
        return {
            "success": True,
            "result": result,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/terminal/sessions/{session_id}")
async def get_session_info(session_id: str):
    """Get terminal session information"""
    return {
        "session_id": session_id,
        "current_directory": terminal_core.current_dir,
        "is_active": True
    }

# File management endpoints
@app.post("/api/files/operation")
async def file_operation(request: FileOperationRequest):
    """Perform file operations"""
    try:
        result = await file_manager.handle_operation(
            request.operation,
            request.path,
            request.content,
            request.destination
        )
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/files/list/{path:path}")
async def list_files(path: str = ""):
    """List files in directory"""
    try:
        files = await file_manager.list_directory(path)
        return {"success": True, "files": files}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# AI endpoints
@app.post("/api/ai/process")
async def process_ai_command(request: CommandRequest):
    """Process natural language command with AI"""
    try:
        result = await ai_service.process_natural_language(request.command)
        return {
            "success": True,
            "result": result,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ai/suggest")
async def get_command_suggestions(request: CommandRequest):
    """Get AI-powered command suggestions"""
    try:
        suggestions = await ai_service.get_command_suggestions(request.command)
        return {
            "success": True,
            "suggestions": suggestions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# System monitoring endpoints
@app.get("/api/system/info")
async def get_system_info():
    """Get comprehensive system information"""
    try:
        info = terminal_core.get_system_info()
        return {"success": True, "info": info}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/system/monitor")
async def get_system_monitor():
    """Get real-time system monitoring data"""
    try:
        monitor_data = {
            "cpu_percent": psutil.cpu_percent(interval=1),
            "memory": psutil.virtual_memory()._asdict(),
            "disk": psutil.disk_usage('/')._asdict(),
            "timestamp": datetime.now().isoformat()
        }
        return {"success": True, "data": monitor_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Collaboration endpoints
@app.post("/api/collaboration/invite")
async def invite_user(session_id: str, user_id: str):
    """Invite user to collaborate on terminal session"""
    try:
        result = await collaboration_manager.invite_user(session_id, user_id)
        return {"success": True, "result": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/collaboration/sessions/{user_id}")
async def get_user_sessions(user_id: str):
    """Get all collaboration sessions for a user"""
    try:
        sessions = await collaboration_manager.get_user_sessions(user_id)
        return {"success": True, "sessions": sessions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Health check
@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "2.0.0"
    }

# Serve static files (for production)
if os.path.exists("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="static")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    """Serve the main application"""
    if os.path.exists("frontend/dist/index.html"):
        with open("frontend/dist/index.html", "r") as f:
            return HTMLResponse(content=f.read())
    return HTMLResponse(content="<h1>CodeMate Terminal API</h1><p>Frontend not built yet. Run 'npm run build' in the frontend directory.</p>")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
