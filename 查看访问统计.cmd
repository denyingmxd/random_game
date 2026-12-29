@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  start "" "https://librecounter.org/denyingmxd.github.io/show?days=30"
  exit /b 0
)
set NODE_USE_SYSTEM_CA=1
set NODE_USE_ENV_PROXY=1
node "stats\report.mjs"
if errorlevel 1 (
  echo Report unavailable. Please try again or open the online dashboard.
  echo https://librecounter.org/denyingmxd.github.io/show?days=30
  pause
  exit /b 1
)
start "" "stats\latest.html"
