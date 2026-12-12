@echo off
chcp 65001 >nul
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Cần Node.js trên máy chủ. Mở so-bai.html để chơi riêng.
  pause
  exit /b 1
)
node.exe "%~dp0ban-chung.cjs"
pause
