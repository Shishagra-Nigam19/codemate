"""
AI Service for CodeMate Terminal
Advanced AI integration for natural language processing and command suggestions
"""

import openai
import anthropic
import asyncio
import re
import json
from typing import List, Dict, Any, Optional
from datetime import datetime
import os

class AIService:
    def __init__(self):
        self.openai_client = None
        self.anthropic_client = None
        self.setup_clients()
        
        # Enhanced command patterns for better understanding
        self.command_patterns = {
            "file_operations": [
                "create", "make", "new", "add", "delete", "remove", "copy", "move", "rename"
            ],
            "directory_operations": [
                "folder", "directory", "dir", "navigate", "go to", "enter"
            ],
            "system_info": [
                "system", "computer", "machine", "hardware", "performance", "status"
            ],
            "process_management": [
                "process", "running", "program", "application", "task", "kill", "stop"
            ],
            "search_operations": [
                "search", "find", "look for", "locate", "grep", "filter"
            ],
            "development": [
                "code", "program", "script", "compile", "run", "execute", "debug", "test"
            ]
        }
        
        # Command suggestions database
        self.command_suggestions = {
            "file": ["ls", "cat", "nano", "vim", "cp", "mv", "rm"],
            "directory": ["cd", "pwd", "mkdir", "rmdir", "tree"],
            "system": ["ps", "top", "htop", "df", "free", "uptime"],
            "network": ["ping", "curl", "wget", "ssh", "scp"],
            "development": ["git", "python", "node", "npm", "pip"],
            "search": ["grep", "find", "locate", "which", "whereis"]
        }
    
    def setup_clients(self):
        """Setup AI clients with API keys"""
        try:
            # OpenAI setup
            openai_api_key = os.getenv("OPENAI_API_KEY")
            if openai_api_key:
                self.openai_client = openai.AsyncOpenAI(api_key=openai_api_key)
            
            # Anthropic setup
            anthropic_api_key = os.getenv("ANTHROPIC_API_KEY")
            if anthropic_api_key:
                self.anthropic_client = anthropic.AsyncAnthropic(api_key=anthropic_api_key)
        except Exception as e:
            print(f"Warning: Could not setup AI clients: {e}")
    
    async def process_natural_language(self, command: str) -> str:
        """Process natural language commands using AI"""
        try:
            # First try to understand the intent
            intent = await self.analyze_intent(command)
            
            # Generate appropriate response based on intent
            if intent["confidence"] > 0.8:
                return await self.generate_command_response(intent, command)
            else:
                # Fallback to pattern matching
                return await self.fallback_pattern_matching(command)
        
        except Exception as e:
            return f"❌ AI processing error: {str(e)}"
    
    async def analyze_intent(self, command: str) -> Dict[str, Any]:
        """Analyze user intent using AI"""
        if not self.openai_client:
            return {"intent": "unknown", "confidence": 0.0, "entities": []}
        
        try:
            prompt = f"""
            Analyze this natural language command and extract the intent:
            Command: "{command}"
            
            Return a JSON response with:
            1. intent: The main action (create, delete, move, list, show, search, etc.)
            2. confidence: Confidence score 0-1
            3. entities: List of entities (files, folders, parameters)
            4. suggested_command: Unix/Linux command that would accomplish this
            
            Examples:
            "create a folder called test" -> {{"intent": "create_folder", "confidence": 0.95, "entities": ["test"], "suggested_command": "mkdir test"}}
            "show me all files" -> {{"intent": "list_files", "confidence": 0.9, "entities": [], "suggested_command": "ls"}}
            "what's my current directory" -> {{"intent": "current_directory", "confidence": 0.95, "entities": [], "suggested_command": "pwd"}}
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a terminal command analyzer. Return only valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=200,
                temperature=0.1
            )
            
            result = json.loads(response.choices[0].message.content)
            return result
        
        except Exception as e:
            return {"intent": "unknown", "confidence": 0.0, "entities": [], "error": str(e)}
    
    async def generate_command_response(self, intent: Dict[str, Any], original_command: str) -> str:
        """Generate response based on analyzed intent"""
        intent_type = intent.get("intent", "unknown")
        entities = intent.get("entities", [])
        suggested_command = intent.get("suggested_command", "")
        
        if intent_type == "create_folder":
            folder_name = entities[0] if entities else "new_folder"
            return f"🤖 I'll create a folder named '{folder_name}' for you.\n💡 Suggested command: mkdir {folder_name}"
        
        elif intent_type == "create_file":
            file_name = entities[0] if entities else "new_file.txt"
            return f"🤖 I'll create a file named '{file_name}' for you.\n💡 Suggested command: touch {file_name}"
        
        elif intent_type == "list_files":
            return f"🤖 I'll show you all files in the current directory.\n💡 Suggested command: ls -la"
        
        elif intent_type == "current_directory":
            return f"🤖 I'll show you the current directory.\n💡 Suggested command: pwd"
        
        elif intent_type == "system_info":
            return f"🤖 I'll display system information for you.\n💡 Suggested command: uname -a && df -h && free -h"
        
        elif intent_type == "search_files":
            search_term = entities[0] if entities else ""
            return f"🤖 I'll search for files containing '{search_term}'.\n💡 Suggested command: find . -name '*{search_term}*'"
        
        elif intent_type == "move_file":
            if len(entities) >= 2:
                return f"🤖 I'll move '{entities[0]}' to '{entities[1]}'.\n💡 Suggested command: mv {entities[0]} {entities[1]}"
        
        elif intent_type == "copy_file":
            if len(entities) >= 2:
                return f"🤖 I'll copy '{entities[0]}' to '{entities[1]}'.\n💡 Suggested command: cp {entities[0]} {entities[1]}"
        
        elif intent_type == "delete_file":
            file_name = entities[0] if entities else ""
            return f"🤖 I'll delete '{file_name}'.\n💡 Suggested command: rm {file_name}"
        
        else:
            return f"🤖 I understand you want to: {intent_type}\n💡 Suggested command: {suggested_command}"
    
    async def fallback_pattern_matching(self, command: str) -> str:
        """Fallback pattern matching when AI is not available"""
        command_lower = command.lower()
        
        # Enhanced pattern matching
        if any(word in command_lower for word in ["create", "make", "new"]):
            if any(word in command_lower for word in ["folder", "directory", "dir"]):
                folder_match = re.search(r"(?:folder|directory|dir)\s+(?:called|named)?\s*(\w+)", command_lower)
                if folder_match:
                    folder_name = folder_match.group(1)
                    return f"🤖 I'll create folder '{folder_name}'\n💡 Command: mkdir {folder_name}"
        
        if any(word in command_lower for word in ["show", "display", "list"]):
            if any(word in command_lower for word in ["file", "files"]):
                return f"🤖 I'll list all files\n💡 Command: ls -la"
            elif any(word in command_lower for word in ["system", "computer"]):
                return f"🤖 I'll show system information\n💡 Command: uname -a"
        
        if any(word in command_lower for word in ["where", "what", "current"]):
            if any(word in command_lower for word in ["directory", "folder", "location"]):
                return f"🤖 I'll show current directory\n💡 Command: pwd"
        
        return f"🤖 I'm not sure how to help with: '{command}'\n💡 Try being more specific or use standard terminal commands"
    
    async def get_command_suggestions(self, partial_command: str) -> List[str]:
        """Get AI-powered command suggestions"""
        try:
            if not self.openai_client:
                return self.get_basic_suggestions(partial_command)
            
            prompt = f"""
            Given this partial command or context: "{partial_command}"
            Suggest 5 relevant Unix/Linux commands that might be helpful.
            Return only the commands, one per line.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a terminal expert. Suggest relevant commands."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=100,
                temperature=0.3
            )
            
            suggestions = response.choices[0].message.content.strip().split('\n')
            return [s.strip() for s in suggestions if s.strip()]
        
        except Exception as e:
            return self.get_basic_suggestions(partial_command)
    
    def get_basic_suggestions(self, partial_command: str) -> List[str]:
        """Get basic command suggestions based on keywords"""
        suggestions = []
        command_lower = partial_command.lower()
        
        # File operations
        if any(word in command_lower for word in ["file", "document"]):
            suggestions.extend(self.command_suggestions["file"])
        
        # Directory operations
        if any(word in command_lower for word in ["folder", "directory", "dir"]):
            suggestions.extend(self.command_suggestions["directory"])
        
        # System operations
        if any(word in command_lower for word in ["system", "computer", "process"]):
            suggestions.extend(self.command_suggestions["system"])
        
        # Network operations
        if any(word in command_lower for word in ["network", "internet", "download"]):
            suggestions.extend(self.command_suggestions["network"])
        
        # Development
        if any(word in command_lower for word in ["code", "program", "script"]):
            suggestions.extend(self.command_suggestions["development"])
        
        # Search operations
        if any(word in command_lower for word in ["search", "find", "look"]):
            suggestions.extend(self.command_suggestions["search"])
        
        # If no specific category, return general suggestions
        if not suggestions:
            suggestions = ["ls", "pwd", "cd", "mkdir", "cat", "grep", "find", "ps", "top", "git"]
        
        return list(set(suggestions))[:5]  # Remove duplicates and limit to 5
    
    async def explain_command(self, command: str) -> str:
        """Explain what a command does using AI"""
        if not self.openai_client:
            return f"💡 {command} - Use 'man {command}' for detailed information"
        
        try:
            prompt = f"""
            Explain what this Unix/Linux command does in simple terms:
            Command: {command}
            
            Provide a brief, clear explanation suitable for beginners.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a helpful terminal tutor."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=150,
                temperature=0.3
            )
            
            explanation = response.choices[0].message.content.strip()
            return f"💡 {command}: {explanation}"
        
        except Exception as e:
            return f"💡 {command} - Use 'man {command}' for detailed information"
    
    async def generate_script(self, description: str) -> str:
        """Generate a script based on natural language description"""
        if not self.openai_client:
            return "❌ AI service not available for script generation"
        
        try:
            prompt = f"""
            Generate a bash script based on this description: "{description}"
            
            Return a complete, working bash script with comments explaining each step.
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a bash scripting expert. Generate working scripts."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=500,
                temperature=0.2
            )
            
            script = response.choices[0].message.content.strip()
            return f"🤖 Generated script:\n```bash\n{script}\n```"
        
        except Exception as e:
            return f"❌ Error generating script: {str(e)}"
    
    async def optimize_command(self, command: str) -> str:
        """Suggest optimizations for a command"""
        if not self.openai_client:
            return f"💡 Consider using aliases and combining commands with && or |"
        
        try:
            prompt = f"""
            Analyze this command and suggest optimizations: {command}
            
            Suggest:
            1. A more efficient version
            2. Alternative approaches
            3. Best practices
            """
            
            response = await self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are a terminal optimization expert."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=200,
                temperature=0.3
            )
            
            optimization = response.choices[0].message.content.strip()
            return f"⚡ Optimization suggestions for '{command}':\n{optimization}"
        
        except Exception as e:
            return f"💡 Consider using aliases and combining commands with && or |"
