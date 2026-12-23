$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot)
if (!(Test-Path .local/ai/Scripts/python.exe)) {
  python -m venv .local/ai
  if ($LASTEXITCODE) {throw "Could not create environment"}
  .local/ai/Scripts/python.exe -m pip install -r service/requirements.txt
  if ($LASTEXITCODE) {throw "Could not install dependencies"}
}
.local/ai/Scripts/python.exe -m uvicorn service.api:app --host 127.0.0.1 --port 8787 --no-access-log
