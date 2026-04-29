@echo off
echo.
echo ====================================
echo   Iniciando GIBELE NEWS Server
echo ====================================
echo.

:: Verifica se npm está instalado
where npm >nul 2>nul
if errorlevel 1 (
    echo ERRO: Node.js/npm não está instalado!
    pause
    exit /b 1
)

:: Instala dependências se necessário
if not exist node_modules (
    echo Instalando dependências...
    call npm install
    echo.
)

:: Inicia o servidor
echo Iniciando servidor na porta 3000...
echo Acesse: http://localhost:3000
echo.
call npm start

pause
