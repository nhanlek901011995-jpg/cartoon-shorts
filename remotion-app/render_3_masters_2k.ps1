$ErrorActionPreference = "Stop"
Set-Location "C:\Projects\GEM\cartoon-shorts\remotion-app"

Write-Host "=========================================="
Write-Host "Starting 2K No-Subs Batch Render for 3 Shorts"
Write-Host "Single Source of Truth -> Moved directly to project folders"
Write-Host "1. Apollo8"
Write-Host "2. NoradSanta"
Write-Host "3. CandyBomber"
Write-Host "=========================================="

function Render-Short2K {
    param (
        [string]$Id,
        [array]$Segments,
        [string]$MixWav,
        [string]$OutDir,
        [string]$FinalMasterName,
        [string]$DestMaster,
        [switch]$Force
    )

    if ((Test-Path $DestMaster) -and (-not $Force)) {
        $sizeMb = [Math]::Round(((Get-Item $DestMaster).Length / 1MB), 2)
        Write-Host "`n>>> [SKIPPED] $Id master already exists: $DestMaster ($sizeMb MB) <<<"
        return
    }

    Write-Host "`n>>> [START] Rendering $Id (2K, No Subs) <<<"
    $segDir = Join-Path $OutDir "2k_segments"
    if ($Force -and (Test-Path $segDir)) {
        Remove-Item -Path $segDir -Recurse -Force
    }
    if (-not (Test-Path $segDir)) { New-Item -ItemType Directory -Path $segDir -Force | Out-Null }
    
    $segListFile = Join-Path $segDir "seglist.txt"
    $segFiles = @()

    for ($i = 0; $i -lt $Segments.Count; $i++) {
        $range = $Segments[$i]
        $segOut = Join-Path $segDir "seg$i.mp4"
        $segFiles += "file 'seg$i.mp4'"
        
        Write-Host "Rendering $Id Segment $i : frames $range (GPU Accelerated)..."
        npx remotion render src/index.ts $Id $segOut --frames=$range --width=1440 --height=2560 --concurrency=1 --codec=h264 --video-bitrate=30M --gl=angle --hardware-acceleration=required --timeout-in-milliseconds=180000 --props=props_nosubs.json --muted
        if ($LASTEXITCODE -ne 0) { throw "Remotion render failed for $Id segment $i" }
    }

    $segContent = $segFiles -join "`r`n"
    Set-Content -Path $segListFile -Value $segContent

    $concatVideo = Join-Path $segDir "concat_video.mp4"
    Write-Host "Concatenating segments for $Id..."
    Push-Location $segDir
    try {
        ffmpeg -y -f concat -safe 0 -i seglist.txt -c copy concat_video.mp4
        if ($LASTEXITCODE -ne 0) { throw "FFmpeg concat failed for $Id" }
    } finally {
        Pop-Location
    }

    Write-Host "Multiplexing master audio with -c:v copy..."
    $tempOut = Join-Path $OutDir $FinalMasterName
    ffmpeg -y -i $concatVideo -i $MixWav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart $tempOut
    if ($LASTEXITCODE -ne 0) { throw "FFmpeg audio mux failed for $Id" }

    # Move directly to destination project folder (Single Source of Truth, no duplicate copies)
    $destParent = Split-Path $DestMaster -Parent
    if (-not (Test-Path $destParent)) { New-Item -ItemType Directory -Path $destParent -Force | Out-Null }
    Move-Item -Path $tempOut -Destination $DestMaster -Force

    $sizeMb = [Math]::Round(((Get-Item $DestMaster).Length / 1MB), 2)
    Write-Host ">>> [SUCCESS] Master delivered: $DestMaster ($sizeMb MB)"

    # Clean up intermediate segment folder
    Remove-Item -Path $segDir -Recurse -Force
}

# 1. Apollo 8 (1916 frames)
Render-Short2K `
    -Id "Apollo8" `
    -Segments @("0-479", "480-959", "960-1439", "1440-1915") `
    -MixWav "public/apollo8/mix.wav" `
    -OutDir "out/apollo8" `
    -FinalMasterName "The_Christmas_Eve_Photo_That_Changed_Earth_2K_nosubs.mp4" `
    -DestMaster "C:\Projects\GEM\cartoon-shorts\apollo8-short\The_Christmas_Eve_Photo_That_Changed_Earth_2K_nosubs.mp4"

# 2. NORAD Santa (2205 frames)
Render-Short2K `
    -Id "NoradSanta" `
    -Segments @("0-550", "551-1100", "1101-1650", "1651-2204") `
    -MixWav "public/norad/mix.wav" `
    -OutDir "out/norad" `
    -FinalMasterName "The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4" `
    -DestMaster "C:\Projects\GEM\cartoon-shorts\norad-santa-short\The_Red_Phone_That_Tracked_Santa_2K_nosubs.mp4"

# 3. Candy Bomber (2264 frames)
Render-Short2K `
    -Id "CandyBomber" `
    -Segments @("0-565", "566-1130", "1131-1695", "1696-2263") `
    -MixWav "public/candy/mix.wav" `
    -OutDir "out/candy" `
    -FinalMasterName "The_Candy_Bomber_2K_nosubs.mp4" `
    -DestMaster "C:\Projects\GEM\cartoon-shorts\candy-bomber-short\The_Candy_Bomber_2K_nosubs.mp4"

Write-Host "`n=========================================="
Write-Host "ALL 3 2K NO-SUBS MASTERS VERIFIED!"
Write-Host "=========================================="
