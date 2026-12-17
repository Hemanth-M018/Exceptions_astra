Write-Host "Starting Dunder Mifflin Real-Time Shipment Tracker..." -ForegroundColor Cyan

$backendJob = Start-Process -FilePath "$PSScriptRoot\backend\.venv\Scripts\python.exe" `
    -ArgumentList "-m uvicorn app.main:app --app-dir `"$PSScriptRoot\backend`" --reload --port 8000" `
    -PassThru

$frontendJob = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run dev" `
    -WorkingDirectory "$PSScriptRoot\frontend" `
    -PassThru

Write-Host "Backend running on http://localhost:8000 (PID $($backendJob.Id))" -ForegroundColor Green
Write-Host "Frontend running on http://localhost:5173 (PID $($frontendJob.Id))" -ForegroundColor Green
Write-Host "Press Enter to stop both servers..." -ForegroundColor Yellow
[void][System.Console]::ReadLine()

Stop-Process -Id $backendJob.Id -ErrorAction SilentlyContinue
Stop-Process -Id $frontendJob.Id -ErrorAction SilentlyContinue
