$env:ANTHROPIC_API_KEY = [Environment]::GetEnvironmentVariable('ANTHROPIC_API_KEY', 'User')
$env:ANTHROPIC_BASE_URL = [Environment]::GetEnvironmentVariable('ANTHROPIC_BASE_URL', 'User')
$env:ANTHROPIC_BASE_URL = [Environment]::GetEnvironmentVariable('ANTHROPIC_BASE_URL', 'User')
if (-not $env:ANTHROPIC_BASE_URL) { $env:ANTHROPIC_BASE_URL = 'https://api.nghimmo.com' }
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
python -I tools/test_read.py @args
