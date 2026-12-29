@echo off
rem 光渊纪元 3088 - 本地启动（需要 Node.js）
cd /d "%~dp0"
start "" http://127.0.0.1:8123/index.html
node tools\serve.js 8123
pause
