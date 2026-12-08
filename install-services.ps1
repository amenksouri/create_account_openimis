# Enregistre openIMIS en services Windows (à exécuter en administrateur).
# Deux services : le backend Django (waitress) et la passerelle Caddy qui sert
# le frontend et relaie /api. PostgreSQL est déjà un service.
#
# Note : on NE met PAS $ErrorActionPreference='Stop'. En PowerShell 5.1, tout
# message envoyé sur stderr par un exécutable natif deviendrait alors une erreur
# fatale — or nssm écrit "Impossible d'ouvrir le service" quand le service
# n'existe pas encore, ce qui est le cas normal au premier lancement.

# --- Vérification des privilèges ---
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Ce script doit etre lance depuis un PowerShell ADMINISTRATEUR." -ForegroundColor Red
    exit 1
}

# --- Localisation des binaires ---
$nssm = (Get-Command nssm.exe -ErrorAction SilentlyContinue).Source
if (-not $nssm) { $nssm = "$env:LOCALAPPDATA\Microsoft\WinGet\Links\nssm.exe" }

$caddy = (Get-Command caddy.exe -ErrorAction SilentlyContinue).Source
if (-not $caddy) {
    $caddy = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\CaddyServer.Caddy_Microsoft.Winget.Source_8wekyb3d8bbwe\caddy.exe"
}

$root     = 'E:\openimis'
$waitress = "$root\openimis-be_py\venv\Scripts\waitress-serve.exe"
$beDir    = "$root\openimis-be_py\openIMIS"
$logDir   = "$root\logs"

foreach ($exe in @($nssm, $caddy, $waitress)) {
    if (-not (Test-Path $exe)) {
        Write-Host "Introuvable : $exe" -ForegroundColor Red
        exit 1
    }
}

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

function New-OpenimisService {
    param($Name, $Exe, $Arguments, $Dir, $Display, $Description)

    Write-Host "--- $Name ---" -ForegroundColor Cyan

    # Nettoyage d'une installation precedente. Les messages d'erreur sont
    # attendus si le service n'existe pas : on les ignore volontairement.
    if (Get-Service $Name -ErrorAction SilentlyContinue) {
        & $nssm stop   $Name confirm *>$null
        & $nssm remove $Name confirm *>$null
        Start-Sleep -Seconds 2
    }

    & $nssm install $Name $Exe $Arguments *>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Echec de la creation du service $Name (code $LASTEXITCODE)" -ForegroundColor Red
        return $false
    }

    & $nssm set $Name AppDirectory         $Dir          *>$null
    & $nssm set $Name DisplayName          $Display      *>$null
    & $nssm set $Name Description          $Description  *>$null
    & $nssm set $Name Start                SERVICE_AUTO_START *>$null
    & $nssm set $Name AppStdout            "$logDir\$Name.log" *>$null
    & $nssm set $Name AppStderr            "$logDir\$Name.log" *>$null
    & $nssm set $Name AppRotateFiles       1             *>$null
    & $nssm set $Name AppRotateBytes       10485760      *>$null
    # Laisser le temps au processus de s'arreter proprement
    & $nssm set $Name AppStopMethodSkip    0             *>$null
    & $nssm set $Name AppStopMethodConsole 15000         *>$null
    # Redemarrage automatique en cas de plantage
    & $nssm set $Name AppExit Default Restart            *>$null
    & $nssm set $Name AppRestartDelay      5000          *>$null
    # Repertoire temporaire court : contourne la limite Windows des 260 caracteres
    & $nssm set $Name AppEnvironmentExtra  "TMP=E:\t" "TEMP=E:\t" *>$null

    Write-Host "  cree" -ForegroundColor Green
    return $true
}

$ok1 = New-OpenimisService -Name 'openIMIS-Backend' `
    -Exe $waitress -Arguments '--listen=127.0.0.1:8000 --threads=8 openIMIS.wsgi:application' `
    -Dir $beDir `
    -Display 'openIMIS Backend (Django)' `
    -Description 'API Django/GraphQL openIMIS servie par waitress sur le port 8000.'

$ok2 = New-OpenimisService -Name 'openIMIS-Gateway' `
    -Exe $caddy -Arguments "run --config $root\Caddyfile" `
    -Dir $root `
    -Display 'openIMIS Gateway (Caddy)' `
    -Description 'Sert le frontend openIMIS sous /front/ et relaie /api vers le backend.'

if (-not ($ok1 -and $ok2)) { exit 1 }

# Dependances : le backend attend PostgreSQL, la passerelle attend le backend
sc.exe config openIMIS-Backend depend= postgresql-x64-16 | Out-Null
sc.exe config openIMIS-Gateway depend= openIMIS-Backend  | Out-Null

Write-Host "`nDemarrage..." -ForegroundColor Cyan
Start-Service openIMIS-Backend
Start-Service openIMIS-Gateway

Write-Host "`nLe backend met ~20s a charger ses 45 modules.`n"
Get-Service postgresql-x64-16, openIMIS-Backend, openIMIS-Gateway |
    Format-Table Name, Status, StartType -AutoSize
