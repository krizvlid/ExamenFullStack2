$ErrorActionPreference = "Stop"

$dockerReady = $false
if (Get-Command docker -ErrorAction SilentlyContinue) {
    docker info *> $null
    $dockerReady = $LASTEXITCODE -eq 0
}

$localMysqlReady = @(Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue).Count -gt 0
if (-not $dockerReady -and -not $localMysqlReady) {
    throw "Inicia Docker Desktop o MySQL 8 en localhost:3306 y vuelve a ejecutar este script."
}

if ([string]::IsNullOrWhiteSpace($env:DB_PORT)) {
    $env:DB_PORT = if ($dockerReady) { "3307" } else { "3306" }
}
if ([string]::IsNullOrWhiteSpace($env:DB_USERNAME)) {
    $env:DB_USERNAME = "casa_neroli_app"
}
if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD)) {
    $env:DB_PASSWORD = "casa_neroli_dev_only"
}
if ($dockerReady -and [string]::IsNullOrWhiteSpace($env:MYSQL_ROOT_PASSWORD)) {
    $env:MYSQL_ROOT_PASSWORD = "casa_neroli_root_dev_only"
}
if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
        $env:JWT_SECRET = [Convert]::ToBase64String($bytes)
    } finally {
        $rng.Dispose()
    }
}
$env:DEMO_CATALOG_ENABLED = "true"
$env:DEMO_USERS_ENABLED = "true"
$env:DEMO_ADMIN_PASSWORD = "123"
$env:DEMO_SELLER_PASSWORD = "123"
$env:DEMO_CUSTOMER_PASSWORD = "123"

Push-Location $PSScriptRoot
try {
    if ($dockerReady) {
        docker compose up -d db
        if ($LASTEXITCODE -ne 0) {
            throw "No se pudo iniciar MySQL con Docker Compose."
        }

        $databaseReady = $false
        for ($attempt = 0; $attempt -lt 60; $attempt++) {
            $health = docker inspect --format="{{.State.Health.Status}}" casa-neroli-perfumes-db 2>$null
            if ($LASTEXITCODE -eq 0 -and $health -eq "healthy") {
                $databaseReady = $true
                break
            }
            Start-Sleep -Seconds 2
        }
        if (-not $databaseReady) {
            throw "MySQL no quedó listo. Revisa Docker Desktop y ejecuta docker compose logs db."
        }
    }

    Push-Location (Join-Path $PSScriptRoot "backend")
    try {
        & .\gradlew.bat bootRun
        if ($LASTEXITCODE -ne 0) {
            throw "El backend terminó con un error."
        }
    } finally {
        Pop-Location
    }
} finally {
    Pop-Location
}
