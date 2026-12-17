@echo off
setlocal
cd /d "%~dp0.."
title Build template skills
cls

echo ============================================================
echo   Quaestio - template skill builder
echo   Builds one .skill bundle per course template and
echo   collects them all in  skills\templates\
echo ============================================================
echo.

where python >nul 2>nul
if errorlevel 1 (
    echo   [X] Python was not found on PATH.
    echo       Install Python 3, then run this again.
    pause
    exit /b 1
)

set "LOGDIR=%TEMP%\quaestio-skills-build"
if not exist "%LOGDIR%" mkdir "%LOGDIR%"

echo   [1/4] Rendering SKILL.md, nodes.txt, WORKFLOW.md...
python -X utf8 scripts\skill_render.py >"%LOGDIR%\render.log" 2>&1
if errorlevel 1 (
    echo.
    echo   [X] Rendering failed:
    type "%LOGDIR%\render.log"
    pause
    exit /b 1
)
echo         OK - all templates rendered.

echo.
echo   [2/4] Syncing shared toolchain scripts...
python -X utf8 scripts\build_skill.py --sync >"%LOGDIR%\sync.log" 2>&1
if errorlevel 1 (
    echo.
    echo   [X] Toolchain sync failed:
    type "%LOGDIR%\sync.log"
    pause
    exit /b 1
)
echo         OK - toolchain in sync.

if not exist "skills\templates" mkdir "skills\templates"

echo.
echo   [3/4] Building .skill bundles...
python -X utf8 scripts\build_skill.py >"%LOGDIR%\build.log" 2>&1
if errorlevel 1 (
    echo.
    echo   [X] Build failed ^(per-file detail omitted^):
    findstr /V /R "^  " "%LOGDIR%\build.log"
    echo.
    echo       Full log: %LOGDIR%\build.log
    pause
    exit /b 1
)
echo         OK - bundles built.

echo.
echo   [4/4] Moving bundles into skills\templates\...
move /y *.skill skills\templates\ >nul
if errorlevel 1 (
    echo.
    echo   [X] Could not move .skill files into skills\templates\
    pause
    exit /b 1
)
echo         OK - bundles collected.

set /a COUNT=0
for %%F in ("skills\templates\*.skill") do set /a COUNT+=1
for /f "tokens=3" %%S in ('dir "skills\templates\*.skill" ^| findstr /C:"File(s)"') do set SIZE=%%S

echo.
echo ============================================================
echo   Done.
echo ============================================================
echo     .skill files : %COUNT%
echo     Total size   : %SIZE% bytes
echo     Folder       : skills\templates\
echo     Logs         : %LOGDIR%\
echo ============================================================
echo.
pause
endlocal
