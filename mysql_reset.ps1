$ErrorActionPreference = 'Stop'

$projectDir = 'C:\Users\xchya\OneDrive\Desktop\login-activity-baltazar'
$logFile = Join-Path $projectDir 'mysql_reset_log.txt'
$mysqlBin = 'C:\Program Files\MySQL\MySQL Server 8.0\bin'
$serviceName = 'MySQL80'
$temp = $env:TEMP

function Log($msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') - $msg"
    Add-Content -Path $logFile -Value $line
}

Set-Content -Path $logFile -Value "=== MySQL Reset Script Started $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') ==="

try {
    # ------------------------------------------------------------------
    # 1. Stop the MySQL Windows service
    # ------------------------------------------------------------------
    Log 'Stopping MySQL80 service...'
    Stop-Service -Name $serviceName -Force
    Start-Sleep -Seconds 4

    $svc = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
    if ($svc -and $svc.Status -ne 'Stopped') {
        throw "Could not stop MySQL service. Status: $($svc.Status)"
    }
    Log 'MySQL80 service stopped.'

    # ------------------------------------------------------------------
    # 2. Start mysqld with --skip-grant-tables to bypass authentication
    # ------------------------------------------------------------------
    Log 'Starting mysqld with --skip-grant-tables...'
    $mysqldProc = Start-Process -FilePath (Join-Path $mysqlBin 'mysqld.exe') `
        -ArgumentList @('--skip-grant-tables', '--port=3306') `
        -PassThru -WindowStyle Hidden

    # Wait for the server to accept connections
    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 1
        & (Join-Path $mysqlBin 'mysql.exe') -u root -e "SELECT 1;" *> "$temp\mysql_probe.txt"
        if ($LASTEXITCODE -eq 0) {
            $ready = $true
            break
        }
    }
    if (-not $ready) {
        # Dump mysqld error output for diagnosis
        $errLog = Get-ChildItem 'C:\ProgramData\MySQL\MySQL Server 8.0\Data' -Filter '*.err' -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($errLog) {
            Get-Content $errLog.FullName -Tail 20 | ForEach-Object { Log $_ }
        }
        throw 'mysqld did not start in skip-grant-tables mode.'
    }
    Log 'mysqld is running in skip-grant-tables mode.'

    # ------------------------------------------------------------------
    # 3. Run SQL: reset root, create sia2_app, grant privileges
    # ------------------------------------------------------------------
    $sqlFile = Join-Path $temp 'mysql_reset.sql'
    $sql = @"
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED WITH caching_sha2_password BY 'Sia2Root@2025';
CREATE USER IF NOT EXISTS 'sia2_app'@'localhost' IDENTIFIED WITH caching_sha2_password BY 'Sia2app@2025';
CREATE USER IF NOT EXISTS 'sia2_app'@'127.0.0.1' IDENTIFIED WITH caching_sha2_password BY 'Sia2app@2025';
CREATE USER IF NOT EXISTS 'sia2_app'@'%' IDENTIFIED WITH caching_sha2_password BY 'Sia2app@2025';
CREATE DATABASE IF NOT EXISTS `sia2_login`;
GRANT ALL PRIVILEGES ON `sia2_login`.* TO 'sia2_app'@'localhost';
GRANT ALL PRIVILEGES ON `sia2_login`.* TO 'sia2_app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON `sia2_login`.* TO 'sia2_app'@'%';
FLUSH PRIVILEGES;
"@
    Set-Content -Path $sqlFile -Value $sql -Encoding UTF8

    Log 'Executing SQL to reset root and create sia2_app user...'
    Get-Content $sqlFile -Raw | & (Join-Path $mysqlBin 'mysql.exe') -u root *> "$temp\mysql_reset_out.txt"
    if ($LASTEXITCODE -ne 0) {
        Get-Content "$temp\mysql_reset_out.txt" | ForEach-Object { Log $_ }
        throw 'SQL execution failed.'
    }
    Log 'SQL executed successfully.'

    # ------------------------------------------------------------------
    # 4. Shut down the temporary mysqld gracefully
    # ------------------------------------------------------------------
    Log 'Shutting down temporary mysqld...'
    & (Join-Path $mysqlBin 'mysqladmin.exe') -u root shutdown *> "$temp\mysqladmin_out.txt"
    if ($LASTEXITCODE -ne 0) {
        Log 'mysqladmin shutdown returned non-zero; killing process instead.'
        Stop-Process -Id $mysqldProc.Id -Force -ErrorAction SilentlyContinue
    }
    Start-Sleep -Seconds 4

    # Make sure the temp mysqld is gone
    if (Get-Process -Id $mysqldProc.Id -ErrorAction SilentlyContinue) {
        Stop-Process -Id $mysqldProc.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }
    Log 'Temporary mysqld stopped.'

    # ------------------------------------------------------------------
    # 5. Restart the MySQL80 service
    # ------------------------------------------------------------------
    Log 'Starting MySQL80 service...'
    Start-Service -Name $serviceName
    Start-Sleep -Seconds 6
    $svc2 = Get-Service -Name $serviceName
    Log "MySQL80 status after restart: $($svc2.Status)"

    if ($svc2.Status -ne 'Running') {
        throw 'MySQL80 service did not start.'
    }

    # ------------------------------------------------------------------
    # 6. Verify the new credentials
    # ------------------------------------------------------------------
    Log 'Verifying root connection with new password...'
    & (Join-Path $mysqlBin 'mysql.exe') -u root -p'Sia2Root@2025' -e "SELECT 'ROOT_OK' AS result;" *> "$temp\mysql_verify_root.txt"
    if ($LASTEXITCODE -eq 0) {
        Log 'ROOT_OK: root password reset successfully.'
    } else {
        Get-Content "$temp\mysql_verify_root.txt" | ForEach-Object { Log $_ }
        Log 'WARNING: root verification failed.'
    }

    Log 'Verifying sia2_app connection...'
    & (Join-Path $mysqlBin 'mysql.exe') -u sia2_app -p'Sia2app@2025' -e "SHOW DATABASES LIKE 'sia2_login';" *> "$temp\mysql_verify_app.txt"
    if ($LASTEXITCODE -eq 0) {
        Log 'SUCCESS: sia2_app user can connect.'
        Get-Content "$temp\mysql_verify_app.txt" | ForEach-Object { Log "  $_" }
    } else {
        Get-Content "$temp\mysql_verify_app.txt" | ForEach-Object { Log $_ }
        Log 'FAILURE: sia2_app connection failed.'
    }

    Log '=== MySQL Reset Script Completed Successfully ==='
}
catch {
    Log "ERROR: $($_.Exception.Message)"
    Log '=== MySQL Reset Script Failed ==='
    exit 1
}

