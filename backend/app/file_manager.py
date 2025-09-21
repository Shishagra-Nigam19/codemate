"""
File Manager for CodeMate Terminal
Advanced file operations and management
"""

import os
import shutil
import mimetypes
import hashlib
from pathlib import Path
from typing import List, Dict, Any, Optional, BinaryIO
from datetime import datetime
import aiofiles
import asyncio

class FileManager:
    def __init__(self):
        self.supported_text_extensions = {
            '.txt', '.py', '.js', '.html', '.css', '.json', '.xml', '.yaml', '.yml',
            '.md', '.rst', '.log', '.cfg', '.ini', '.conf', '.sh', '.bat', '.ps1',
            '.c', '.cpp', '.h', '.hpp', '.java', '.php', '.rb', '.go', '.rs',
            '.sql', '.r', '.m', '.swift', '.kt', '.scala', '.clj', '.hs', '.ml'
        }
        
        self.supported_image_extensions = {
            '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp', '.ico', '.tiff'
        }
    
    async def list_directory(self, path: str = "") -> List[Dict[str, Any]]:
        """List directory contents with detailed information"""
        try:
            target_path = os.path.abspath(path) if path else os.getcwd()
            
            if not os.path.exists(target_path):
                raise FileNotFoundError(f"Directory '{target_path}' does not exist")
            
            if not os.path.isdir(target_path):
                raise NotADirectoryError(f"'{target_path}' is not a directory")
            
            files = []
            directories = []
            
            for item in os.listdir(target_path):
                item_path = os.path.join(target_path, item)
                item_info = await self.get_file_info(item_path)
                
                if item_info["is_directory"]:
                    directories.append(item_info)
                else:
                    files.append(item_info)
            
            # Sort directories first, then files
            directories.sort(key=lambda x: x["name"].lower())
            files.sort(key=lambda x: x["name"].lower())
            
            return directories + files
        
        except Exception as e:
            raise Exception(f"Error listing directory: {str(e)}")
    
    async def get_file_info(self, file_path: str) -> Dict[str, Any]:
        """Get detailed information about a file or directory"""
        try:
            stat = os.stat(file_path)
            path_obj = Path(file_path)
            
            info = {
                "name": path_obj.name,
                "path": str(path_obj),
                "is_directory": os.path.isdir(file_path),
                "size": stat.st_size,
                "created": datetime.fromtimestamp(stat.st_ctime).isoformat(),
                "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                "accessed": datetime.fromtimestamp(stat.st_atime).isoformat(),
                "permissions": oct(stat.st_mode)[-3:],
                "extension": path_obj.suffix.lower(),
                "mime_type": mimetypes.guess_type(file_path)[0] or "unknown"
            }
            
            # Add file type information
            if info["is_directory"]:
                info["type"] = "directory"
                info["size"] = await self.get_directory_size(file_path)
            else:
                info["type"] = self.get_file_type(path_obj.suffix.lower())
            
            # Add preview for text files
            if info["type"] == "text" and info["size"] < 1024 * 1024:  # 1MB limit
                info["preview"] = await self.get_text_preview(file_path)
            
            return info
        
        except Exception as e:
            return {
                "name": Path(file_path).name,
                "path": file_path,
                "error": str(e),
                "is_directory": False,
                "type": "unknown"
            }
    
    def get_file_type(self, extension: str) -> str:
        """Determine file type based on extension"""
        if extension in self.supported_text_extensions:
            return "text"
        elif extension in self.supported_image_extensions:
            return "image"
        elif extension in ['.zip', '.tar', '.gz', '.rar', '.7z']:
            return "archive"
        elif extension in ['.mp3', '.wav', '.flac', '.aac', '.ogg']:
            return "audio"
        elif extension in ['.mp4', '.avi', '.mkv', '.mov', '.wmv']:
            return "video"
        elif extension in ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx']:
            return "document"
        else:
            return "binary"
    
    async def get_directory_size(self, directory_path: str) -> int:
        """Calculate total size of directory"""
        total_size = 0
        try:
            for dirpath, dirnames, filenames in os.walk(directory_path):
                for filename in filenames:
                    filepath = os.path.join(dirpath, filename)
                    try:
                        total_size += os.path.getsize(filepath)
                    except (OSError, FileNotFoundError):
                        pass
        except Exception:
            pass
        
        return total_size
    
    async def get_text_preview(self, file_path: str, lines: int = 10) -> str:
        """Get preview of text file content"""
        try:
            async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
                preview_lines = []
                for i, line in enumerate(await f.readlines()):
                    if i >= lines:
                        break
                    preview_lines.append(line.rstrip('\n\r'))
                return '\n'.join(preview_lines)
        except Exception:
            return ""
    
    async def read_file(self, file_path: str, encoding: str = 'utf-8') -> str:
        """Read file content"""
        try:
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"File '{file_path}' does not exist")
            
            if os.path.isdir(file_path):
                raise IsADirectoryError(f"'{file_path}' is a directory")
            
            async with aiofiles.open(file_path, 'r', encoding=encoding) as f:
                content = await f.read()
            
            return content
        
        except UnicodeDecodeError:
            # Try with different encoding
            try:
                async with aiofiles.open(file_path, 'r', encoding='latin-1') as f:
                    content = await f.read()
                return content
            except Exception:
                return f"❌ Cannot read file '{file_path}': Binary or unsupported encoding"
        
        except Exception as e:
            raise Exception(f"Error reading file: {str(e)}")
    
    async def write_file(self, file_path: str, content: str, encoding: str = 'utf-8') -> bool:
        """Write content to file"""
        try:
            # Create directory if it doesn't exist
            os.makedirs(os.path.dirname(file_path), exist_ok=True)
            
            async with aiofiles.open(file_path, 'w', encoding=encoding) as f:
                await f.write(content)
            
            return True
        
        except Exception as e:
            raise Exception(f"Error writing file: {str(e)}")
    
    async def create_file(self, file_path: str, content: str = "") -> bool:
        """Create a new file"""
        try:
            if os.path.exists(file_path):
                raise FileExistsError(f"File '{file_path}' already exists")
            
            return await self.write_file(file_path, content)
        
        except Exception as e:
            raise Exception(f"Error creating file: {str(e)}")
    
    async def create_directory(self, directory_path: str) -> bool:
        """Create a new directory"""
        try:
            os.makedirs(directory_path, exist_ok=True)
            return True
        
        except Exception as e:
            raise Exception(f"Error creating directory: {str(e)}")
    
    async def delete_file(self, file_path: str) -> bool:
        """Delete a file"""
        try:
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"File '{file_path}' does not exist")
            
            if os.path.isdir(file_path):
                raise IsADirectoryError(f"'{file_path}' is a directory. Use delete_directory() instead.")
            
            os.remove(file_path)
            return True
        
        except Exception as e:
            raise Exception(f"Error deleting file: {str(e)}")
    
    async def delete_directory(self, directory_path: str, recursive: bool = False) -> bool:
        """Delete a directory"""
        try:
            if not os.path.exists(directory_path):
                raise FileNotFoundError(f"Directory '{directory_path}' does not exist")
            
            if not os.path.isdir(directory_path):
                raise NotADirectoryError(f"'{directory_path}' is not a directory")
            
            if recursive:
                shutil.rmtree(directory_path)
            else:
                os.rmdir(directory_path)
            
            return True
        
        except Exception as e:
            raise Exception(f"Error deleting directory: {str(e)}")
    
    async def copy_file(self, source_path: str, destination_path: str) -> bool:
        """Copy a file or directory"""
        try:
            if not os.path.exists(source_path):
                raise FileNotFoundError(f"Source '{source_path}' does not exist")
            
            if os.path.isdir(source_path):
                shutil.copytree(source_path, destination_path, dirs_exist_ok=True)
            else:
                shutil.copy2(source_path, destination_path)
            
            return True
        
        except Exception as e:
            raise Exception(f"Error copying: {str(e)}")
    
    async def move_file(self, source_path: str, destination_path: str) -> bool:
        """Move a file or directory"""
        try:
            if not os.path.exists(source_path):
                raise FileNotFoundError(f"Source '{source_path}' does not exist")
            
            shutil.move(source_path, destination_path)
            return True
        
        except Exception as e:
            raise Exception(f"Error moving: {str(e)}")
    
    async def rename_file(self, old_path: str, new_name: str) -> bool:
        """Rename a file or directory"""
        try:
            if not os.path.exists(old_path):
                raise FileNotFoundError(f"File '{old_path}' does not exist")
            
            directory = os.path.dirname(old_path)
            new_path = os.path.join(directory, new_name)
            
            if os.path.exists(new_path):
                raise FileExistsError(f"File '{new_path}' already exists")
            
            os.rename(old_path, new_path)
            return True
        
        except Exception as e:
            raise Exception(f"Error renaming: {str(e)}")
    
    async def search_files(self, directory: str, pattern: str, file_type: str = None) -> List[Dict[str, Any]]:
        """Search for files matching pattern"""
        try:
            import fnmatch
            
            results = []
            directory = os.path.abspath(directory) if directory else os.getcwd()
            
            if not os.path.exists(directory):
                raise FileNotFoundError(f"Directory '{directory}' does not exist")
            
            for root, dirs, files in os.walk(directory):
                for file in files:
                    if fnmatch.fnmatch(file.lower(), pattern.lower()):
                        file_path = os.path.join(root, file)
                        file_info = await self.get_file_info(file_path)
                        
                        # Filter by file type if specified
                        if file_type and file_info["type"] != file_type:
                            continue
                        
                        results.append(file_info)
            
            return sorted(results, key=lambda x: x["name"].lower())
        
        except Exception as e:
            raise Exception(f"Error searching files: {str(e)}")
    
    async def search_content(self, directory: str, search_text: str, file_extensions: List[str] = None) -> List[Dict[str, Any]]:
        """Search for text content in files"""
        try:
            results = []
            directory = os.path.abspath(directory) if directory else os.getcwd()
            
            if not os.path.exists(directory):
                raise FileNotFoundError(f"Directory '{directory}' does not exist")
            
            # Default to text files if no extensions specified
            if not file_extensions:
                file_extensions = list(self.supported_text_extensions)
            
            for root, dirs, files in os.walk(directory):
                for file in files:
                    if any(file.lower().endswith(ext) for ext in file_extensions):
                        file_path = os.path.join(root, file)
                        try:
                            content = await self.read_file(file_path)
                            if search_text.lower() in content.lower():
                                # Find matching lines
                                lines = content.split('\n')
                                matches = []
                                for i, line in enumerate(lines):
                                    if search_text.lower() in line.lower():
                                        matches.append({
                                            "line_number": i + 1,
                                            "content": line.strip()
                                        })
                                
                                if matches:
                                    results.append({
                                        "file_path": file_path,
                                        "matches": matches,
                                        "total_matches": len(matches)
                                    })
                        
                        except Exception:
                            # Skip files that can't be read
                            continue
            
            return results
        
        except Exception as e:
            raise Exception(f"Error searching content: {str(e)}")
    
    async def get_file_hash(self, file_path: str, algorithm: str = 'md5') -> str:
        """Calculate hash of file"""
        try:
            hash_obj = hashlib.new(algorithm)
            
            async with aiofiles.open(file_path, 'rb') as f:
                while chunk := await f.read(8192):
                    hash_obj.update(chunk)
            
            return hash_obj.hexdigest()
        
        except Exception as e:
            raise Exception(f"Error calculating hash: {str(e)}")
    
    async def compare_files(self, file1_path: str, file2_path: str) -> Dict[str, Any]:
        """Compare two files"""
        try:
            if not os.path.exists(file1_path):
                raise FileNotFoundError(f"File '{file1_path}' does not exist")
            
            if not os.path.exists(file2_path):
                raise FileNotFoundError(f"File '{file2_path}' does not exist")
            
            # Compare sizes
            size1 = os.path.getsize(file1_path)
            size2 = os.path.getsize(file2_path)
            
            # Compare hashes
            hash1 = await self.get_file_hash(file1_path)
            hash2 = await self.get_file_hash(file2_path)
            
            # Compare content for text files
            content_same = False
            if hash1 == hash2:
                content_same = True
            else:
                # For text files, do line-by-line comparison
                try:
                    content1 = await self.read_file(file1_path)
                    content2 = await self.read_file(file2_path)
                    content_same = content1 == content2
                except Exception:
                    content_same = False
            
            return {
                "file1": {"path": file1_path, "size": size1, "hash": hash1},
                "file2": {"path": file2_path, "size": size2, "hash": hash2},
                "sizes_equal": size1 == size2,
                "hashes_equal": hash1 == hash2,
                "content_equal": content_same,
                "files_identical": content_same
            }
        
        except Exception as e:
            raise Exception(f"Error comparing files: {str(e)}")
    
    async def handle_operation(self, operation: str, path: str, content: str = None, destination: str = None) -> str:
        """Handle file operation based on operation type"""
        try:
            if operation == "create":
                if content is not None:
                    # Create file with content
                    await self.create_file(path, content)
                    return f"✅ Created file '{path}'"
                else:
                    # Create directory
                    await self.create_directory(path)
                    return f"✅ Created directory '{path}'"
            
            elif operation == "edit":
                if content is None:
                    raise ValueError("Content required for edit operation")
                await self.write_file(path, content)
                return f"✅ Updated file '{path}'"
            
            elif operation == "delete":
                if os.path.isdir(path):
                    await self.delete_directory(path, recursive=True)
                    return f"✅ Deleted directory '{path}'"
                else:
                    await self.delete_file(path)
                    return f"✅ Deleted file '{path}'"
            
            elif operation == "move":
                if destination is None:
                    raise ValueError("Destination required for move operation")
                await self.move_file(path, destination)
                return f"✅ Moved '{path}' to '{destination}'"
            
            elif operation == "copy":
                if destination is None:
                    raise ValueError("Destination required for copy operation")
                await self.copy_file(path, destination)
                return f"✅ Copied '{path}' to '{destination}'"
            
            elif operation == "rename":
                if destination is None:
                    raise ValueError("New name required for rename operation")
                await self.rename_file(path, destination)
                return f"✅ Renamed '{path}' to '{destination}'"
            
            else:
                raise ValueError(f"Unknown operation: {operation}")
        
        except Exception as e:
            raise Exception(f"Operation '{operation}' failed: {str(e)}")
