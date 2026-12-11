param(
    [datetime]$Van = (Get-Date).Date.AddYears(-1),
    [datetime]$Tot = (Get-Date).Date,
    [string]$Uitvoer = (Join-Path $PSScriptRoot 'wagenagenda-export'),
    [string]$NaamFilter = '^ZLW\s',
    [string]$Instellingen = '',
    [switch]$DiscoverOnly
)

# Uitvoeren in Windows PowerShell 5.1 met klassieke Outlook geopend.
# Tot is exclusief. Er worden geen afspraken gewijzigd.
$ErrorActionPreference = 'Stop'
if ($Tot -le $Van) { throw 'Tot moet na Van liggen.' }
$outlook = New-Object -ComObject Outlook.Application
$namespace = $outlook.GetNamespace('MAPI')
$explorer = $outlook.ActiveExplorer()
if ($null -eq $explorer) { throw 'Open eerst het hoofdvenster van klassieke Outlook.' }
$module = $explorer.NavigationPane.Modules.GetNavigationModule(1)
$folders = @{}
$discoveryErrors = [System.Collections.Generic.List[string]]::new()
$configured = $null
if ($Instellingen -and (Test-Path -LiteralPath $Instellingen)) {
    $configured = @((Get-Content -LiteralPath $Instellingen -Raw -Encoding UTF8 | ConvertFrom-Json).vehicles)
}
foreach ($group in $module.NavigationGroups) {
    foreach ($navFolder in $group.NavigationFolders) {
        $name = [string]$navFolder.DisplayName
        if (-not $DiscoverOnly) {
            if ($null -ne $configured) { if ($name -notin @($configured.name)) { continue } }
            elseif ($name -notmatch $NaamFilter) { continue }
        }
        try {
            $folder = $navFolder.Folder
            if ($null -eq $folder) { throw 'Agendamap niet beschikbaar via Outlook.' }
            $key = [string]$folder.StoreID + ':' + [string]$folder.EntryID
            if (-not $folders.ContainsKey($key)) {
                $folders[$key] = [pscustomobject]@{ Name = $name; Folder = $folder }
            }
        } catch {
            $discoveryErrors.Add("$name : $($_.Exception.Message)")
        }
    }
}
New-Item -ItemType Directory -Path $Uitvoer -Force | Out-Null
if ($DiscoverOnly) {
    $names = @($folders.Values | Sort-Object Name | ForEach-Object { $_.Name })
    [IO.File]::WriteAllText((Join-Path $Uitvoer 'calendars.json'), (ConvertTo-Json -InputObject $names), [Text.UTF8Encoding]::new($false))
    return
}
if ($folders.Count -eq 0) {
    throw ('Geen wagenagendas gevonden. Open de gedeelde agendas in Outlook. Controleer NaamFilter (standaard ZLW). ' + ($discoveryErrors -join '; '))
}
$rows = [System.Collections.Generic.List[object]]::new()
$report = [System.Collections.Generic.List[object]]::new()
$culture = [Globalization.CultureInfo]::CurrentCulture
# Outlook Jet filters verwachten lokale datum/tijdnotatie, zonder seconden.
$datePattern = $culture.DateTimeFormat.ShortDatePattern + ' ' + $culture.DateTimeFormat.ShortTimePattern
$filter = "[Start] < '" + $Tot.ToString($datePattern, $culture) + "' AND [End] > '" + $Van.ToString($datePattern, $culture) + "'"
foreach ($entry in ($folders.Values | Sort-Object Name)) {
    Write-Host ('Exporteren: ' + $entry.Name)
    $count = 0
    $status = 'OK'
    $detail = ''
    try {
        $items = $entry.Folder.Items
        $items.Sort('[Start]')
        $items.IncludeRecurrences = $true
        $selected = $items.Restrict($filter)
        $item = $selected.GetFirst()
        while ($null -ne $item) {
            if ($item.Class -eq 26) {
                $start = [datetime]$item.Start
                $end = [datetime]$item.End
                if ($start -lt $Tot -and $end -gt $Van) {
                    $rows.Add([pscustomobject]@{
                        Wagen = $entry.Name
                        StartLokaal = $start.ToString('yyyy-MM-ddTHH:mm:ss')
                        EindeLokaal = $end.ToString('yyyy-MM-ddTHH:mm:ss')
                        StartUTC = ([datetime]$item.StartUTC).ToString("yyyy-MM-ddTHH:mm:ss'Z'")
                        EindeUTC = ([datetime]$item.EndUTC).ToString("yyyy-MM-ddTHH:mm:ss'Z'")
                        HeleDag = [bool]$item.AllDayEvent
                        BezetStatus = [int]$item.BusyStatus
                        MeetingStatus = [int]$item.MeetingStatus
                    })
                    $count++
                }
            }
            $item = $selected.GetNext()
        }
    } catch {
        $status = 'ONVOLLEDIG'
        $detail = $_.Exception.Message
        Write-Warning ($entry.Name + ': ' + $detail)
    }
    $report.Add([pscustomobject]@{ Wagen=$entry.Name; Status=$status; Aantal=$count; Van=$Van.ToString('s'); TotExclusief=$Tot.ToString('s'); Fout=$detail })
}
foreach ($discoveryError in $discoveryErrors) {
    $report.Add([pscustomobject]@{ Wagen=($discoveryError -split ' : ',2)[0]; Status='FOUT'; Aantal=0; Van=$Van.ToString('s'); TotExclusief=$Tot.ToString('s'); Fout=$discoveryError })
}
$csvPath = Join-Path $Uitvoer 'reserveringen.csv'
foreach ($vehicle in $configured) {
    if ($vehicle.name -notin @($report | ForEach-Object { $_.Wagen })) {
        $report.Add([pscustomobject]@{ Wagen=$vehicle.name; Status='FOUT'; Aantal=0; Van=$Van.ToString('s'); TotExclusief=$Tot.ToString('s'); Fout='Agenda niet gevonden. Open de gedeelde agenda in Outlook.' })
    }
}
if ($rows.Count -gt 0) {
    $rows | Export-Csv -LiteralPath $csvPath -Delimiter ';' -NoTypeInformation -Encoding UTF8
} else {
    '"Wagen";"StartLokaal";"EindeLokaal";"StartUTC";"EindeUTC";"HeleDag";"BezetStatus";"MeetingStatus"' | Set-Content -LiteralPath $csvPath -Encoding UTF8
}
$report | Export-Csv -LiteralPath (Join-Path $Uitvoer 'controle.csv') -Delimiter ';' -NoTypeInformation -Encoding UTF8
$payload = @{ Generated=(Get-Date).ToString('s'); From=$Van.ToString('yyyy-MM-dd'); Until=$Tot.ToString('yyyy-MM-dd'); TimeZone=[TimeZoneInfo]::Local.Id; Calendars=@($report.ToArray()); Events=@($rows.ToArray()) } | ConvertTo-Json -Depth 6 -Compress
[IO.File]::WriteAllText((Join-Path $Uitvoer 'data.js'), ('window.FLEET_DATA=' + $payload + ';'), [Text.UTF8Encoding]::new($false))
$dashboard = Join-Path $PSScriptRoot 'fleet-dashboard.html'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'moment-dashboard.js') -Destination (Join-Path $Uitvoer 'moment-dashboard.js') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'fleet-charts.js') -Destination (Join-Path $Uitvoer 'fleet-charts.js') -Force
if (Test-Path -LiteralPath $dashboard) { Copy-Item -LiteralPath $dashboard -Destination (Join-Path $Uitvoer 'index.html') -Force }
$report | Format-Table Wagen,Status,Aantal -AutoSize
Write-Host "Export opgeslagen in: $Uitvoer"
Write-Host 'Controleer controle.csv en vergelijk het aantal wagens met Outlook. OK bevestigt geen volledige historische synchronisatie.'
