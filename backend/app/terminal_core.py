"""
Enhanced Terminal Core for CodeMate
Async version of the original terminal with additional features
"""

import os
import sys
import subprocess
import shutil
import psutil
import json
import re
import asyncio
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime

class TerminalCore:
    def __init__(self):
        self.current_dir = os.getcwd()
        self.command_history = []
        self.history_file = "terminal_history.json"
        self.load_history()
        
        # Enhanced AI patterns for better natural language processing
        self.ai_patterns = {
            "create_folder": r"create\s+(?:a\s+)?folder\s+(?:named\s+)?(\w+)",
            "create_file": r"create\s+(?:a\s+)?file\s+(?:named\s+)?(\w+\.\w+)",
            "move_file": r"move\s+(\w+\.\w+)\s+(?:into\s+|to\s+)(?:the\s+)?folder\s+(\w+)",
            "copy_file": r"copy\s+(\w+\.\w+)\s+(?:to\s+|as\s+)(\w+\.\w+)",
            "delete_file": r"delete\s+(?:the\s+)?(?:file\s+)?(\w+\.\w+)",
            "list_files": r"(?:list|show|display)\s+(?:all\s+)?files?",
            "current_directory": r"(?:what\s+is\s+)?(?:my\s+)?current\s+directory",
            "system_info": r"(?:show|display)\s+(?:system\s+)?info",
            "memory_usage": r"(?:show|display)\s+memory\s+usage",
            "cpu_usage": r"(?:show|display)\s+cpu\s+usage",
            "disk_usage": r"(?:show|display)\s+disk\s+usage",
            "network_info": r"(?:show|display)\s+network\s+info",
            "process_list": r"(?:show|list)\s+(?:running\s+)?processes?",
            "search_files": r"search\s+for\s+(?:files?\s+)?(?:named\s+)?(\w+)",
            "find_text": r"find\s+(?:text\s+)?(?:'([^']+)'|\"([^\"]+)\"|(\w+))\s+in\s+(\w+\.\w+)",
            "git_status": r"(?:check\s+)?git\s+status",
            "git_commit": r"git\s+commit\s+(?:with\s+message\s+)?(?:'([^']+)'|\"([^\"]+)\"|(.+))",
            "run_python": r"run\s+python\s+(?:file\s+)?(\w+\.py)",
            "install_package": r"install\s+(?:package\s+)?(\w+)",
            "check_version": r"(?:check\s+)?version\s+of\s+(\w+)",
            "backup_files": r"backup\s+(?:files?\s+)?(?:in\s+)?(?:the\s+)?(\w+)",
            "compress_folder": r"compress\s+(?:the\s+)?folder\s+(\w+)",
            "extract_archive": r"extract\s+(?:the\s+)?(?:archive\s+)?(\w+\.\w+)"
        }
        
        # Command aliases for better user experience
        self.command_aliases = {
            "ll": "ls -la",
            "la": "ls -la",
            "l": "ls",
            "..": "cd ..",
            "...": "cd ../..",
            "....": "cd ../../..",
            "~": "cd ~",
            "h": "history",
            "c": "clear",
            "q": "exit",
            "py": "python",
            "pip": "pip install",
            "gst": "git status",
            "gco": "git checkout",
            "gcm": "git commit -m",
            "gpl": "git pull",
            "gps": "git push"
        }
    
    def load_history(self):
        """Load command history from file"""
        try:
            if os.path.exists(self.history_file):
                with open(self.history_file, "r") as f:
                    self.command_history = json.load(f)
        except Exception:
            self.command_history = []
    
    def save_history(self):
        """Save command history to file"""
        try:
            with open(self.history_file, "w") as f:
                json.dump(self.command_history, f)
        except Exception:
            pass
    
    def add_to_history(self, command: str):
        """Add command to history with timestamp"""
        if command.strip() and command not in self.command_history:
            history_entry = {
                "command": command,
                "timestamp": datetime.now().isoformat(),
                "directory": self.current_dir
            }
            self.command_history.append(history_entry)
            self.save_history()
    
    def expand_aliases(self, command: str) -> str:
        """Expand command aliases"""
        parts = command.strip().split()
        if parts and parts[0] in self.command_aliases:
            return self.command_aliases[parts[0]] + " " + " ".join(parts[1:])
        return command
    
    async def get_system_info(self) -> Dict[str, Any]:
        """Get comprehensive system information"""
        try:
            cpu_percent = psutil.cpu_percent(interval=1)
            memory = psutil.virtual_memory()
            disk = psutil.disk_usage("/")
            boot_time = psutil.boot_time()
            
            # Network information
            network_io = psutil.net_io_counters()
            
            return {
                "cpu_usage": f"{cpu_percent}%",
                "cpu_count": psutil.cpu_count(),
                "cpu_freq": psutil.cpu_freq()._asdict() if psutil.cpu_freq() else None,
                "memory_total": f"{memory.total // (1024**3)} GB",
                "memory_used": f"{memory.used // (1024**3)} GB",
                "memory_available": f"{memory.available // (1024**3)} GB",
                "memory_percent": f"{memory.percent}%",
                "disk_total": f"{disk.total // (1024**3)} GB",
                "disk_used": f"{disk.used // (1024**3)} GB",
                "disk_free": f"{disk.free // (1024**3)} GB",
                "disk_percent": f"{(disk.used / disk.total) * 100:.1f}%",
                "platform": sys.platform,
                "python_version": sys.version.split()[0],
                "boot_time": datetime.fromtimestamp(boot_time).isoformat(),
                "network_sent": f"{network_io.bytes_sent // (1024**2)} MB",
                "network_recv": f"{network_io.bytes_recv // (1024**2)} MB"
            }
        except Exception as e:
            return {"error": f"Failed to get system info: {str(e)}"}
    
    async def process_ai_command(self, command: str) -> Optional[str]:
        """Enhanced AI command processing with more patterns"""
        command_lower = command.lower()
        
        # Expand aliases first
        command = self.expand_aliases(command)
        
        # Create folder
        match = re.search(self.ai_patterns["create_folder"], command_lower)
        if match:
            folder_name = match.group(1)
            try:
                os.makedirs(folder_name, exist_ok=True)
                return f"✅ Created folder \"{folder_name}\" successfully"
            except Exception as e:
                return f"❌ Failed to create folder \"{folder_name}\": {str(e)}"
        
        # Create file
        match = re.search(self.ai_patterns["create_file"], command_lower)
        if match:
            file_name = match.group(1)
            try:
                with open(file_name, 'w') as f:
                    f.write("")
                return f"✅ Created file \"{file_name}\" successfully"
            except Exception as e:
                return f"❌ Failed to create file \"{file_name}\": {str(e)}"
        
        # Move file
        match = re.search(self.ai_patterns["move_file"], command_lower)
        if match:
            file_name = match.group(1)
            folder_name = match.group(2)
            try:
                if not os.path.exists(folder_name):
                    os.makedirs(folder_name, exist_ok=True)
                shutil.move(file_name, os.path.join(folder_name, file_name))
                return f"✅ Moved \"{file_name}\" to folder \"{folder_name}\""
            except Exception as e:
                return f"❌ Failed to move \"{file_name}\": {str(e)}"
        
        # Copy file
        match = re.search(self.ai_patterns["copy_file"], command_lower)
        if match:
            source = match.group(1)
            destination = match.group(2)
            try:
                shutil.copy2(source, destination)
                return f"✅ Copied \"{source}\" to \"{destination}\""
            except Exception as e:
                return f"❌ Failed to copy \"{source}\": {str(e)}"
        
        # Delete file
        match = re.search(self.ai_patterns["delete_file"], command_lower)
        if match:
            file_name = match.group(1)
            try:
                if os.path.exists(file_name):
                    os.remove(file_name)
                    return f"✅ Deleted file \"{file_name}\""
                else:
                    return f"❌ File \"{file_name}\" does not exist"
            except Exception as e:
                return f"❌ Failed to delete \"{file_name}\": {str(e)}"
        
        # List files
        if re.search(self.ai_patterns["list_files"], command_lower):
            return await self.execute_command_async("ls")
        
        # Current directory
        if re.search(self.ai_patterns["current_directory"], command_lower):
            return await self.execute_command_async("pwd")
        
        # System info
        if re.search(self.ai_patterns["system_info"], command_lower):
            info = await self.get_system_info()
            if "error" in info:
                return f"❌ {info['error']}"
            
            result = "🖥️  System Information:\n"
            result += f"  CPU Usage: {info['cpu_usage']} ({info['cpu_count']} cores)\n"
            result += f"  Memory: {info['memory_used']} / {info['memory_total']} ({info['memory_percent']})\n"
            result += f"  Disk: {info['disk_used']} / {info['disk_total']} ({info['disk_percent']})\n"
            result += f"  Platform: {info['platform']}\n"
            result += f"  Python: {info['python_version']}\n"
            result += f"  Boot Time: {info['boot_time']}\n"
            result += f"  Network: Sent {info['network_sent']}, Received {info['network_recv']}"
            return result
        
        # Memory usage
        if re.search(self.ai_patterns["memory_usage"], command_lower):
            memory = psutil.virtual_memory()
            return f"💾 Memory Usage: {memory.used // (1024**3)} GB / {memory.total // (1024**3)} GB ({memory.percent}%)"
        
        # CPU usage
        if re.search(self.ai_patterns["cpu_usage"], command_lower):
            cpu_percent = psutil.cpu_percent(interval=1)
            return f"⚡ CPU Usage: {cpu_percent}%"
        
        # Disk usage
        if re.search(self.ai_patterns["disk_usage"], command_lower):
            disk = psutil.disk_usage("/")
            return f"💿 Disk Usage: {disk.used // (1024**3)} GB / {disk.total // (1024**3)} GB ({(disk.used / disk.total) * 100:.1f}%)"
        
        # Network info
        if re.search(self.ai_patterns["network_info"], command_lower):
            network_io = psutil.net_io_counters()
            return f"🌐 Network: Sent {network_io.bytes_sent // (1024**2)} MB, Received {network_io.bytes_recv // (1024**2)} MB"
        
        # Process list
        if re.search(self.ai_patterns["process_list"], command_lower):
            processes = []
            for proc in psutil.process_iter(['pid', 'name', 'cpu_percent']):
                try:
                    processes.append(proc.info)
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            
            result = "🔄 Running Processes:\n"
            for proc in sorted(processes, key=lambda x: x['cpu_percent'], reverse=True)[:10]:
                result += f"  {proc['pid']}: {proc['name']} ({proc['cpu_percent']}%)\n"
            return result.strip()
        
        # Search files
        match = re.search(self.ai_patterns["search_files"], command_lower)
        if match:
            search_term = match.group(1)
            try:
                found_files = []
                for root, dirs, files in os.walk(self.current_dir):
                    for file in files:
                        if search_term.lower() in file.lower():
                            found_files.append(os.path.join(root, file))
                
                if found_files:
                    result = f"🔍 Found {len(found_files)} files matching '{search_term}':\n"
                    for file in found_files[:10]:  # Limit to 10 results
                        result += f"  📄 {file}\n"
                    if len(found_files) > 10:
                        result += f"  ... and {len(found_files) - 10} more"
                    return result.strip()
                else:
                    return f"❌ No files found matching '{search_term}'"
            except Exception as e:
                return f"❌ Search failed: {str(e)}"
        
        # Find text in file
        match = re.search(self.ai_patterns["find_text"], command_lower)
        if match:
            search_text = match.group(1) or match.group(2) or match.group(3)
            file_name = match.group(4)
            try:
                with open(file_name, 'r', encoding='utf-8') as f:
                    lines = f.readlines()
                    matches = []
                    for i, line in enumerate(lines, 1):
                        if search_text.lower() in line.lower():
                            matches.append(f"Line {i}: {line.strip()}")
                    
                    if matches:
                        result = f"🔍 Found '{search_text}' in {file_name}:\n"
                        for match in matches[:5]:  # Limit to 5 matches
                            result += f"  {match}\n"
                        if len(matches) > 5:
                            result += f"  ... and {len(matches) - 5} more matches"
                        return result.strip()
                    else:
                        return f"❌ No matches found for '{search_text}' in {file_name}"
            except Exception as e:
                return f"❌ Failed to search in {file_name}: {str(e)}"
        
        return None
    
    async def execute_command_async(self, command: str) -> str:
        """Async version of command execution"""
        if not command.strip():
            return ""
        
        # Add to history
        self.add_to_history(command)
        
        # Check for AI commands first
        ai_result = await self.process_ai_command(command)
        if ai_result:
            return ai_result
        
        # Parse command
        parts = command.strip().split()
        if not parts:
            return ""
        
        cmd = parts[0].lower()
        args = parts[1:] if len(parts) > 1 else []
        
        try:
            # Built-in commands
            if cmd == "ls" or cmd == "dir":
                return await self.list_directory_async(args)
            elif cmd == "cd":
                return await self.change_directory_async(args)
            elif cmd == "pwd":
                return await self.print_working_directory_async()
            elif cmd == "mkdir":
                return await self.make_directory_async(args)
            elif cmd == "rm":
                return await self.remove_file_async(args)
            elif cmd == "rmdir":
                return await self.remove_directory_async(args)
            elif cmd == "cp":
                return await self.copy_file_async(args)
            elif cmd == "mv":
                return await self.move_file_async(args)
            elif cmd == "cat":
                return await self.cat_file_async(args)
            elif cmd == "history":
                return await self.show_history_async(args)
            elif cmd == "clear":
                return await self.clear_screen_async()
            elif cmd == "help":
                return await self.show_help_async()
            elif cmd == "exit" or cmd == "quit":
                return "exit"
            elif cmd == "grep":
                return await self.grep_file_async(args)
            elif cmd == "find":
                return await self.find_files_async(args)
            elif cmd == "ps":
                return await self.list_processes_async(args)
            elif cmd == "top":
                return await self.top_processes_async(args)
            elif cmd == "tree":
                return await self.show_tree_async(args)
            elif cmd == "size":
                return await self.get_size_async(args)
            else:
                # Try to execute as system command
                return await self.execute_system_command_async(command)
        
        except Exception as e:
            return f"❌ Error executing command \"{command}\": {str(e)}"
    
    async def list_directory_async(self, args: List[str]) -> str:
        """Async list directory contents with enhanced formatting"""
        try:
            path = args[0] if args else self.current_dir
            
            if not os.path.exists(path):
                return f"❌ Directory \"{path}\" does not exist"
            
            if not os.path.isdir(path):
                return f"❌ \"{path}\" is not a directory"
            
            items = os.listdir(path)
            if not items:
                return f"📁 Directory \"{path}\" is empty"
            
            result = f"📁 Contents of \"{path}\":\n"
            directories = []
            files = []
            
            for item in sorted(items):
                item_path = os.path.join(path, item)
                if os.path.isdir(item_path):
                    directories.append((item, "📁"))
                else:
                    size = os.path.getsize(item_path)
                    size_str = self.format_size(size)
                    files.append((item, f"📄 {size_str}"))
            
            # Show directories first
            for item, icon in directories:
                result += f"  {icon} {item}/\n"
            
            # Then show files
            for item, size_info in files:
                result += f"  {size_info} {item}\n"
            
            return result.strip()
        
        except Exception as e:
            return f"❌ Error listing directory: {str(e)}"
    
    def format_size(self, size: int) -> str:
        """Format file size in human readable format"""
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024.0:
                return f"{size:.1f}{unit}"
            size /= 1024.0
        return f"{size:.1f}TB"
    
    async def change_directory_async(self, args: List[str]) -> str:
        """Async change current directory"""
        try:
            if not args:
                new_dir = os.path.expanduser("~")
            else:
                new_dir = args[0]
            
            if not os.path.exists(new_dir):
                return f"❌ Directory \"{new_dir}\" does not exist"
            
            if not os.path.isdir(new_dir):
                return f"❌ \"{new_dir}\" is not a directory"
            
            os.chdir(new_dir)
            self.current_dir = os.getcwd()
            return f"📁 Changed to directory: {self.current_dir}"
        
        except Exception as e:
            return f"❌ Error changing directory: {str(e)}"
    
    async def print_working_directory_async(self) -> str:
        """Async print current working directory"""
        return f"📁 Current directory: {self.current_dir}"
    
    async def make_directory_async(self, args: List[str]) -> str:
        """Async create a new directory"""
        try:
            if not args:
                return "❌ Usage: mkdir <directory_name>"
            
            dir_name = args[0]
            os.makedirs(dir_name, exist_ok=True)
            return f"✅ Created directory: {dir_name}"
        
        except Exception as e:
            return f"❌ Error creating directory: {str(e)}"
    
    async def remove_file_async(self, args: List[str]) -> str:
        """Async remove a file"""
        try:
            if not args:
                return "❌ Usage: rm <file_name>"
            
            file_name = args[0]
            if not os.path.exists(file_name):
                return f"❌ File \"{file_name}\" does not exist"
            
            if os.path.isdir(file_name):
                return f"❌ \"{file_name}\" is a directory. Use \"rmdir\" to remove directories"
            
            os.remove(file_name)
            return f"✅ Removed file: {file_name}"
        
        except Exception as e:
            return f"❌ Error removing file: {str(e)}"
    
    async def remove_directory_async(self, args: List[str]) -> str:
        """Async remove a directory"""
        try:
            if not args:
                return "❌ Usage: rmdir <directory_name>"
            
            dir_name = args[0]
            if not os.path.exists(dir_name):
                return f"❌ Directory \"{dir_name}\" does not exist"
            
            if not os.path.isdir(dir_name):
                return f"❌ \"{dir_name}\" is not a directory"
            
            os.rmdir(dir_name)
            return f"✅ Removed directory: {dir_name}"
        
        except Exception as e:
            return f"❌ Error removing directory: {str(e)}"
    
    async def copy_file_async(self, args: List[str]) -> str:
        """Async copy a file"""
        try:
            if len(args) < 2:
                return "❌ Usage: cp <source> <destination>"
            
            source = args[0]
            destination = args[1]
            
            if not os.path.exists(source):
                return f"❌ Source file \"{source}\" does not exist"
            
            shutil.copy2(source, destination)
            return f"✅ Copied \"{source}\" to \"{destination}\""
        
        except Exception as e:
            return f"❌ Error copying file: {str(e)}"
    
    async def move_file_async(self, args: List[str]) -> str:
        """Async move a file"""
        try:
            if len(args) < 2:
                return "❌ Usage: mv <source> <destination>"
            
            source = args[0]
            destination = args[1]
            
            if not os.path.exists(source):
                return f"❌ Source file \"{source}\" does not exist"
            
            shutil.move(source, destination)
            return f"✅ Moved \"{source}\" to \"{destination}\""
        
        except Exception as e:
            return f"❌ Error moving file: {str(e)}"
    
    async def cat_file_async(self, args: List[str]) -> str:
        """Async display file contents"""
        try:
            if not args:
                return "❌ Usage: cat <file_name>"
            
            file_name = args[0]
            if not os.path.exists(file_name):
                return f"❌ File \"{file_name}\" does not exist"
            
            if os.path.isdir(file_name):
                return f"❌ \"{file_name}\" is a directory"
            
            with open(file_name, "r", encoding="utf-8") as f:
                content = f.read()
            
            return f"📄 Contents of \"{file_name}\":\n{content}"
        
        except Exception as e:
            return f"❌ Error reading file: {str(e)}"
    
    async def show_history_async(self, args: List[str]) -> str:
        """Async show command history"""
        if not self.command_history:
            return "📜 No command history available"
        
        result = "📜 Command History:\n"
        for i, entry in enumerate(self.command_history[-20:], 1):  # Show last 20 commands
            if isinstance(entry, dict):
                result += f"  {i:2d}. {entry['command']} ({entry['timestamp']})\n"
            else:
                result += f"  {i:2d}. {entry}\n"
        
        return result.strip()
    
    async def clear_screen_async(self) -> str:
        """Async clear the screen"""
        return "\033[2J\033[H"  # ANSI escape sequence to clear screen
    
    async def show_help_async(self) -> str:
        """Async show enhanced help information"""
        help_text = """
🚀 CodeMate Terminal - Enhanced Help

📁 File & Directory Commands:
  ls, dir          - List directory contents
  cd <path>        - Change directory
  pwd              - Print current directory
  mkdir <name>     - Create directory
  rm <file>        - Remove file
  rmdir <dir>      - Remove directory
  cp <src> <dest>  - Copy file
  mv <src> <dest>  - Move file
  cat <file>       - Display file contents
  grep <pattern>   - Search text in files
  find <name>      - Find files by name
  tree             - Show directory tree
  size <file>      - Show file/directory size

🖥️  System Commands:
  ps               - Show running processes
  top              - Show top processes by CPU
  history          - Show command history
  clear            - Clear screen
  help             - Show this help
  exit, quit       - Exit terminal

🤖 AI Commands (Natural Language):
  "create folder test"                    - Create a folder named "test"
  "create file example.txt"               - Create a file named "example.txt"
  "move file1.txt into folder test"       - Move file to folder
  "copy file1.txt to backup.txt"          - Copy file with new name
  "delete the file example.txt"           - Delete a file
  "list all files"                        - List directory contents
  "what is my current directory"          - Show current directory
  "show system info"                      - Display system information
  "show memory usage"                     - Display memory usage
  "show cpu usage"                        - Display CPU usage
  "show disk usage"                       - Display disk usage
  "show network info"                     - Display network information
  "show running processes"                - List running processes
  "search for files named test"           - Search for files
  "find 'hello' in example.txt"           - Search text in file
  "check git status"                      - Show git status
  "run python example.py"                 - Execute Python file
  "install package requests"              - Install Python package
  "backup files in documents"             - Create backup
  "compress folder project"               - Compress folder

⚡ Command Aliases:
  ll, la, l         - ls -la, ls -la, ls
  .., ..., ....     - cd .., cd ../.., cd ../../..
  ~                 - cd ~
  h                 - history
  c                 - clear
  q                 - exit
  py                - python
  gst               - git status
  gco               - git checkout
  gcm               - git commit -m
  gpl               - git pull
  gps               - git push

💡 Tips:
  - Use Tab for auto-completion
  - Use ↑/↓ arrows to navigate history
  - Commands are case-insensitive
  - AI commands support natural language
  - All commands work with aliases
  - Enhanced error messages with emojis
        """
        return help_text.strip()
    
    async def grep_file_async(self, args: List[str]) -> str:
        """Async grep functionality"""
        try:
            if len(args) < 2:
                return "❌ Usage: grep <pattern> <file>"
            
            pattern = args[0]
            file_name = args[1]
            
            if not os.path.exists(file_name):
                return f"❌ File \"{file_name}\" does not exist"
            
            matches = []
            with open(file_name, 'r', encoding='utf-8') as f:
                for i, line in enumerate(f, 1):
                    if re.search(pattern, line, re.IGNORECASE):
                        matches.append(f"Line {i}: {line.strip()}")
            
            if matches:
                result = f"🔍 Found {len(matches)} matches for '{pattern}' in {file_name}:\n"
                for match in matches[:10]:  # Limit to 10 matches
                    result += f"  {match}\n"
                if len(matches) > 10:
                    result += f"  ... and {len(matches) - 10} more matches"
                return result.strip()
            else:
                return f"❌ No matches found for '{pattern}' in {file_name}"
        
        except Exception as e:
            return f"❌ Error searching in {file_name}: {str(e)}"
    
    async def find_files_async(self, args: List[str]) -> str:
        """Async find files by name"""
        try:
            if not args:
                return "❌ Usage: find <pattern>"
            
            pattern = args[0]
            found_files = []
            
            for root, dirs, files in os.walk(self.current_dir):
                for file in files:
                    if re.search(pattern, file, re.IGNORECASE):
                        found_files.append(os.path.join(root, file))
            
            if found_files:
                result = f"🔍 Found {len(found_files)} files matching '{pattern}':\n"
                for file in found_files[:15]:  # Limit to 15 results
                    result += f"  📄 {file}\n"
                if len(found_files) > 15:
                    result += f"  ... and {len(found_files) - 15} more"
                return result.strip()
            else:
                return f"❌ No files found matching '{pattern}'"
        
        except Exception as e:
            return f"❌ Search failed: {str(e)}"
    
    async def list_processes_async(self, args: List[str]) -> str:
        """Async list running processes"""
        try:
            processes = []
            for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent']):
                try:
                    processes.append(proc.info)
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            
            result = "🔄 Running Processes:\n"
            for proc in sorted(processes, key=lambda x: x['cpu_percent'], reverse=True)[:15]:
                result += f"  {proc['pid']:5d} {proc['name'][:20]:20s} CPU:{proc['cpu_percent']:5.1f}% MEM:{proc['memory_percent']:5.1f}%\n"
            return result.strip()
        
        except Exception as e:
            return f"❌ Error listing processes: {str(e)}"
    
    async def top_processes_async(self, args: List[str]) -> str:
        """Async show top processes by CPU usage"""
        try:
            processes = []
            for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent']):
                try:
                    processes.append(proc.info)
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    pass
            
            result = "⚡ Top Processes by CPU Usage:\n"
            for proc in sorted(processes, key=lambda x: x['cpu_percent'], reverse=True)[:10]:
                result += f"  {proc['pid']:5d} {proc['name'][:25]:25s} {proc['cpu_percent']:5.1f}% CPU, {proc['memory_percent']:5.1f}% MEM\n"
            return result.strip()
        
        except Exception as e:
            return f"❌ Error getting top processes: {str(e)}"
    
    async def show_tree_async(self, args: List[str]) -> str:
        """Async show directory tree"""
        try:
            path = args[0] if args else self.current_dir
            
            def build_tree(dir_path, prefix="", max_depth=3, current_depth=0):
                if current_depth >= max_depth:
                    return ""
                
                result = ""
                try:
                    items = sorted(os.listdir(dir_path))
                    for i, item in enumerate(items):
                        item_path = os.path.join(dir_path, item)
                        is_last = i == len(items) - 1
                        current_prefix = "└── " if is_last else "├── "
                        result += f"{prefix}{current_prefix}{item}\n"
                        
                        if os.path.isdir(item_path):
                            next_prefix = prefix + ("    " if is_last else "│   ")
                            result += build_tree(item_path, next_prefix, max_depth, current_depth + 1)
                except PermissionError:
                    result += f"{prefix}└── [Permission Denied]\n"
                
                return result
            
            result = f"🌳 Directory tree for '{path}':\n"
            result += build_tree(path)
            return result.strip()
        
        except Exception as e:
            return f"❌ Error building tree: {str(e)}"
    
    async def get_size_async(self, args: List[str]) -> str:
        """Async get file or directory size"""
        try:
            if not args:
                return "❌ Usage: size <file_or_directory>"
            
            path = args[0]
            if not os.path.exists(path):
                return f"❌ Path \"{path}\" does not exist"
            
            def get_size(path):
                total_size = 0
                try:
                    if os.path.isfile(path):
                        return os.path.getsize(path)
                    elif os.path.isdir(path):
                        for dirpath, dirnames, filenames in os.walk(path):
                            for filename in filenames:
                                filepath = os.path.join(dirpath, filename)
                                try:
                                    total_size += os.path.getsize(filepath)
                                except (OSError, FileNotFoundError):
                                    pass
                    return total_size
                except (OSError, FileNotFoundError):
                    return 0
            
            size = get_size(path)
            size_str = self.format_size(size)
            
            if os.path.isfile(path):
                return f"📄 Size of '{path}': {size_str}"
            else:
                return f"📁 Size of '{path}': {size_str}"
        
        except Exception as e:
            return f"❌ Error getting size: {str(e)}"
    
    async def execute_system_command_async(self, command: str) -> str:
        """Async execute system command using subprocess"""
        try:
            process = await asyncio.create_subprocess_shell(
                command,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await asyncio.wait_for(process.communicate(), timeout=30)
            
            if process.returncode == 0:
                return stdout.decode('utf-8') if stdout else "✅ Command executed successfully"
            else:
                return f"❌ Command failed: {stderr.decode('utf-8')}"
        
        except asyncio.TimeoutError:
            return "❌ Command timed out"
        except Exception as e:
            return f"❌ Error executing system command: {str(e)}"
