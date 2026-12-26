@echo off
cd /d "%~dp0"
call .\mvnw.cmd -q test && echo All tests passed.
