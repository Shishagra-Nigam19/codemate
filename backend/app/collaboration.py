"""
Collaboration service for CodeMate Terminal
Real-time collaboration features for terminal sessions
"""

import json
import redis
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import uuid

class CollaborationManager:
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
        self.session_prefix = "collab_session:"
        self.user_sessions_prefix = "user_sessions:"
        self.active_users_prefix = "active_users:"
    
    async def create_session(self, owner_id: str, session_name: str = None) -> str:
        """Create a new collaboration session"""
        session_id = str(uuid.uuid4())
        
        session_data = {
            "id": session_id,
            "owner_id": owner_id,
            "name": session_name or f"Terminal Session {datetime.now().strftime('%H:%M')}",
            "created_at": datetime.now().isoformat(),
            "participants": [owner_id],
            "permissions": {owner_id: "admin"},
            "is_active": True
        }
        
        # Store session in Redis
        self.redis.setex(
            f"{self.session_prefix}{session_id}",
            timedelta(hours=24),  # Session expires in 24 hours
            json.dumps(session_data)
        )
        
        # Add to user's session list
        self.redis.sadd(f"{self.user_sessions_prefix}{owner_id}", session_id)
        
        # Set owner as active
        self.redis.setex(
            f"{self.active_users_prefix}{session_id}:{owner_id}",
            timedelta(minutes=30),  # Active for 30 minutes
            json.dumps({
                "joined_at": datetime.now().isoformat(),
                "last_activity": datetime.now().isoformat()
            })
        )
        
        return session_id
    
    async def invite_user(self, session_id: str, user_id: str, permissions: str = "read") -> bool:
        """Invite a user to a collaboration session"""
        session_key = f"{self.session_prefix}{session_id}"
        session_data = self.redis.get(session_key)
        
        if not session_data:
            return False
        
        session_info = json.loads(session_data)
        
        # Add user to participants
        if user_id not in session_info["participants"]:
            session_info["participants"].append(user_id)
        
        # Set permissions
        session_info["permissions"][user_id] = permissions
        
        # Update session in Redis
        self.redis.setex(
            session_key,
            timedelta(hours=24),
            json.dumps(session_info)
        )
        
        # Add to user's session list
        self.redis.sadd(f"{self.user_sessions_prefix}{user_id}", session_id)
        
        return True
    
    async def join_session(self, session_id: str, user_id: str) -> Optional[Dict[str, Any]]:
        """Join a collaboration session"""
        session_key = f"{self.session_prefix}{session_id}"
        session_data = self.redis.get(session_key)
        
        if not session_data:
            return None
        
        session_info = json.loads(session_data)
        
        # Check if user is invited
        if user_id not in session_info["participants"]:
            return None
        
        # Mark user as active
        self.redis.setex(
            f"{self.active_users_prefix}{session_id}:{user_id}",
            timedelta(minutes=30),
            json.dumps({
                "joined_at": datetime.now().isoformat(),
                "last_activity": datetime.now().isoformat()
            })
        )
        
        return session_info
    
    async def leave_session(self, session_id: str, user_id: str) -> bool:
        """Leave a collaboration session"""
        # Remove from active users
        self.redis.delete(f"{self.active_users_prefix}{session_id}:{user_id}")
        
        # Update last activity
        await self.update_user_activity(session_id, user_id)
        
        return True
    
    async def update_user_activity(self, session_id: str, user_id: str) -> None:
        """Update user's last activity in a session"""
        activity_key = f"{self.active_users_prefix}{session_id}:{user_id}"
        activity_data = self.redis.get(activity_key)
        
        if activity_data:
            activity_info = json.loads(activity_data)
            activity_info["last_activity"] = datetime.now().isoformat()
            
            self.redis.setex(
                activity_key,
                timedelta(minutes=30),
                json.dumps(activity_info)
            )
    
    async def get_active_users(self, session_id: str) -> List[Dict[str, Any]]:
        """Get list of active users in a session"""
        pattern = f"{self.active_users_prefix}{session_id}:*"
        keys = self.redis.keys(pattern)
        
        active_users = []
        for key in keys:
            user_id = key.split(":")[-1]
            activity_data = self.redis.get(key)
            
            if activity_data:
                activity_info = json.loads(activity_data)
                active_users.append({
                    "user_id": user_id,
                    "joined_at": activity_info["joined_at"],
                    "last_activity": activity_info["last_activity"]
                })
        
        return active_users
    
    async def get_user_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all collaboration sessions for a user"""
        session_ids = self.redis.smembers(f"{self.user_sessions_prefix}{user_id}")
        
        sessions = []
        for session_id in session_ids:
            session_key = f"{self.session_prefix}{session_id}"
            session_data = self.redis.get(session_key)
            
            if session_data:
                session_info = json.loads(session_data)
                
                # Add active users info
                session_info["active_users"] = await self.get_active_users(session_id)
                
                sessions.append(session_info)
        
        return sessions
    
    async def check_permissions(self, session_id: str, user_id: str, required_permission: str = "read") -> bool:
        """Check if user has required permissions in session"""
        session_key = f"{self.session_prefix}{session_id}"
        session_data = self.redis.get(session_key)
        
        if not session_data:
            return False
        
        session_info = json.loads(session_data)
        user_permission = session_info["permissions"].get(user_id, "read")
        
        # Permission hierarchy: admin > write > read
        permission_levels = {"read": 1, "write": 2, "admin": 3}
        required_level = permission_levels.get(required_permission, 1)
        user_level = permission_levels.get(user_permission, 0)
        
        return user_level >= required_level
    
    async def broadcast_to_session(self, session_id: str, message: Dict[str, Any], exclude_user: str = None) -> None:
        """Broadcast message to all active users in session"""
        active_users = await self.get_active_users(session_id)
        
        for user_info in active_users:
            user_id = user_info["user_id"]
            if exclude_user and user_id == exclude_user:
                continue
            
            # Store message in Redis for user to pick up
            message_key = f"messages:{user_id}:{session_id}"
            self.redis.lpush(message_key, json.dumps(message))
            self.redis.expire(message_key, timedelta(hours=1))
    
    async def get_messages(self, user_id: str, session_id: str) -> List[Dict[str, Any]]:
        """Get pending messages for user in session"""
        message_key = f"messages:{user_id}:{session_id}"
        messages = self.redis.lrange(message_key, 0, -1)
        
        # Clear messages after reading
        self.redis.delete(message_key)
        
        return [json.loads(msg) for msg in messages]
    
    async def sync_terminal_state(self, session_id: str, terminal_state: Dict[str, Any]) -> None:
        """Sync terminal state across all users in session"""
        state_key = f"terminal_state:{session_id}"
        
        # Store terminal state
        self.redis.setex(
            state_key,
            timedelta(hours=1),
            json.dumps(terminal_state)
        )
        
        # Broadcast state update
        await self.broadcast_to_session(session_id, {
            "type": "terminal_state_update",
            "state": terminal_state,
            "timestamp": datetime.now().isoformat()
        })
    
    async def get_terminal_state(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Get current terminal state for session"""
        state_key = f"terminal_state:{session_id}"
        state_data = self.redis.get(state_key)
        
        if state_data:
            return json.loads(state_data)
        return None
    
    async def log_command(self, session_id: str, user_id: str, command: str, result: str) -> None:
        """Log command execution for collaboration history"""
        log_entry = {
            "user_id": user_id,
            "command": command,
            "result": result,
            "timestamp": datetime.now().isoformat()
        }
        
        log_key = f"command_log:{session_id}"
        self.redis.lpush(log_key, json.dumps(log_entry))
        self.redis.ltrim(log_key, 0, 999)  # Keep last 1000 commands
        self.redis.expire(log_key, timedelta(days=7))
        
        # Broadcast command to other users
        await self.broadcast_to_session(session_id, {
            "type": "command_executed",
            "user_id": user_id,
            "command": command,
            "result": result,
            "timestamp": log_entry["timestamp"]
        }, exclude_user=user_id)
    
    async def get_command_history(self, session_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        """Get command history for session"""
        log_key = f"command_log:{session_id}"
        logs = self.redis.lrange(log_key, 0, limit - 1)
        
        return [json.loads(log) for log in logs]
    
    async def delete_session(self, session_id: str, user_id: str) -> bool:
        """Delete a collaboration session (admin only)"""
        if not await self.check_permissions(session_id, user_id, "admin"):
            return False
        
        # Remove session
        self.redis.delete(f"{self.session_prefix}{session_id}")
        
        # Remove from all users' session lists
        pattern = f"{self.user_sessions_prefix}*"
        user_keys = self.redis.keys(pattern)
        for key in user_keys:
            self.redis.srem(key, session_id)
        
        # Clean up active users
        active_pattern = f"{self.active_users_prefix}{session_id}:*"
        active_keys = self.redis.keys(active_pattern)
        self.redis.delete(*active_keys)
        
        # Clean up other data
        self.redis.delete(f"terminal_state:{session_id}")
        self.redis.delete(f"command_log:{session_id}")
        
        return True
