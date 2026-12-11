$ErrorActionPreference = 'Stop'
# Open direct het dashboard, zonder Outlook-agenda's uit te lezen.
& node (Join-Path $PSScriptRoot 'scripts/server.cjs')
exit $LASTEXITCODE
