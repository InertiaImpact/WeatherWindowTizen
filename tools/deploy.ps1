param([string]$TvAddress=$env:WEATHER_TV_IP,[string]$SdbPath=$env:SDB,[string]$Package)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
if(-not $TvAddress){$settings=Join-Path $projectRoot '.local/device.json';if(Test-Path -LiteralPath $settings){$TvAddress=(Get-Content -LiteralPath $settings -Raw|ConvertFrom-Json).tv}}
if(-not $TvAddress){throw 'Pass -TvAddress or set WEATHER_TV_IP.'}
if(-not $SdbPath){$localSdb=Join-Path $projectRoot '.local/sdb/data/tools/sdb.exe';if(Test-Path -LiteralPath $localSdb){$SdbPath=$localSdb}else{$SdbPath=(Get-Command sdb -ErrorAction Stop).Source}}
if(-not $Package){$Package=Join-Path $projectRoot 'dist/WeatherWindow.wgt'}
if(-not(Test-Path -LiteralPath $Package)){throw "Package not found: $Package. Run npm run build first."}
$serial="${TvAddress}:26101"
& $SdbPath connect $serial
if($LASTEXITCODE -ne 0){throw 'TV connection failed.'}
$remote='/home/owner/share/tmp/sdk_tools/WeatherWindow.wgt'
& $SdbPath -s $serial push $Package $remote
if($LASTEXITCODE -ne 0){throw 'Widget transfer failed.'}
$reports=Join-Path $projectRoot '.local/reports';New-Item -ItemType Directory -Force -Path $reports|Out-Null
$install=& $SdbPath -s $serial shell 0 vd_appinstall WthrWindow $remote
$install|Tee-Object -FilePath (Join-Path $reports 'latest-install.txt')
if(($install -join "`n") -notmatch 'install completed'){throw 'The TV did not confirm installation. Review .local/reports/latest-install.txt.'}
$launch=& $SdbPath -s $serial shell 0 was_execute WthrWindow.Weather
$launch|Tee-Object -FilePath (Join-Path $reports 'latest-launch.txt')
if(($launch -join "`n") -notmatch 'launched|resumed'){throw 'The TV did not confirm launch.'}
Write-Output 'Weather Window installed and launched.'
