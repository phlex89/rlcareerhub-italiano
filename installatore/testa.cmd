@echo off
setlocal
"%SystemRoot%\System32\chcp.com" 65001 >nul
set "MODO=installa"
set "APPDIR="
if /i "%~1"=="/avvia" (set "MODO=avvia") else if not "%~1"=="" set "APPDIR=%~1"
if not defined APPDIR goto cerca
if /i "%~x1"==".exe" set "APPDIR=%~dp1"
if "%APPDIR:~-1%"=="\" set "APPDIR=%APPDIR:~0,-1%"
:cerca
if not defined APPDIR if exist "%LOCALAPPDATA%\Programs\rl-career-hub\RL Career Hub.exe" set "APPDIR=%LOCALAPPDATA%\Programs\rl-career-hub"
if not defined APPDIR if exist "%ProgramFiles%\RL Career Hub\RL Career Hub.exe" set "APPDIR=%ProgramFiles%\RL Career Hub"
if not defined APPDIR if exist "%ProgramFiles%\rl-career-hub\RL Career Hub.exe" set "APPDIR=%ProgramFiles%\rl-career-hub"
if not defined APPDIR for /f "usebackq delims=" %%i in (`%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe -NoProfile -Command "$k=Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like 'RL Career Hub*' } | Select-Object -First 1; if ($k.DisplayIcon) { Split-Path -Parent (($k.DisplayIcon -replace ',\d+$','') -replace [char]34,'') }"`) do set "APPDIR=%%i"
if not defined APPDIR goto nontrovato
if not exist "%APPDIR%\RL Career Hub.exe" goto nontrovato
set "ELECTRON_RUN_AS_NODE=1"
"%APPDIR%\RL Career Hub.exe" -e "var sezioni=require('fs').readFileSync(process.argv[1],'utf8').split('//'+'@@SEZIONE@@');eval(sezioni[1])" "%~f0" "%APPDIR%" %MODO%
if errorlevel 1 (
  pause
  exit /b 1
)
if "%MODO%"=="installa" pause
exit /b 0
:nontrovato
echo RL Career Hub non trovato su questo PC.
echo Trascina sopra questo file la cartella dove e' installato, quella che contiene "RL Career Hub.exe".
pause
exit /b 1
