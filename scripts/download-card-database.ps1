param(
    [string]$ExistingImagesPath = (Join-Path (Split-Path -Parent $PSScriptRoot) '..\___sandbox\TCG website')
)

$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$databaseRoot = Join-Path $projectRoot 'public\card-database'
$imagesRoot = Join-Path $databaseRoot 'images'
$apiBase = 'https://api.netdeck.gg/api/cards/cyberpunk'
$limit = 100
$offset = 0
$total = $null
$sourceCards = New-Object System.Collections.Generic.List[object]
$reusedCount = 0
$downloadedCount = 0
$ownedCount = 0
$previousOwnership = @{}

New-Item -ItemType Directory -Force $imagesRoot | Out-Null
$existingDatabase = Join-Path $databaseRoot 'cards.json'
if (Test-Path -LiteralPath $existingDatabase) {
    $previousCards = (Get-Content -LiteralPath $existingDatabase -Raw | ConvertFrom-Json).cards
    foreach ($previousCard in $previousCards) {
        if ($previousCard.id -and $null -ne $previousCard.owned) {
            $previousOwnership[$previousCard.id] = [bool]$previousCard.owned
        }
    }
}

do {
    $uri = '{0}?limit={1}&offset={2}' -f $apiBase, $limit, $offset
    $page = Invoke-RestMethod -Uri $uri -Method Get -TimeoutSec 60

    if ($null -eq $total) {
        $total = [int]$page.total
    }
    if (-not $page.items -or $page.items.Count -eq 0) {
        throw "The card API returned no records at offset $offset."
    }

    foreach ($card in $page.items) {
        $sourceCards.Add($card)
    }
    $offset += $page.items.Count
} while ($offset -lt $total)

if ($sourceCards.Count -ne $total) {
    throw "Expected $total card records but received $($sourceCards.Count)."
}

$cards = New-Object System.Collections.Generic.List[object]
foreach ($card in $sourceCards) {
    $owned = $false
    $sourceImageUrl = [string]$card.source_image_url
    if ($sourceImageUrl) {
        $sourceImageName = [System.IO.Path]::GetFileName(([Uri]$sourceImageUrl).AbsolutePath)
        $owned = Test-Path -LiteralPath (Join-Path $ExistingImagesPath $sourceImageName)
    }
    if (-not $owned) {
        foreach ($printing in $card.printings) {
            if ($printing.source_image_url) {
                $printingImageName = [System.IO.Path]::GetFileName(([Uri]$printing.source_image_url).AbsolutePath)
                if (Test-Path -LiteralPath (Join-Path $ExistingImagesPath $printingImageName)) {
                    $owned = $true
                    break
                }
            }
        }
    }
    if (-not $owned -and $previousOwnership.ContainsKey($card.id)) {
        $owned = $previousOwnership[$card.id]
    }
    if ($owned) {
        $ownedCount++
    }

    $imageUrl = [string]$card.image_url
    if (-not $imageUrl) {
        $imageUrl = [string]$card.source_image_url
    }
    if (-not $imageUrl) {
        throw "Card '$($card.slug)' has no source image URL."
    }

    $imageUri = [Uri]$imageUrl
    if ($imageUri.Scheme -ne 'https' -or -not $imageUri.Host.EndsWith('.cloudfront.net')) {
        throw "Card '$($card.slug)' has an unexpected image host."
    }

    $extension = [System.IO.Path]::GetExtension($imageUri.AbsolutePath)
    if ($extension -notin @('.webp', '.png', '.jpg', '.jpeg')) {
        $extension = '.webp'
    }
    $fileName = '{0}{1}' -f $card.id, $extension
    $imageFile = Join-Path $imagesRoot $fileName

    if (-not (Test-Path -LiteralPath $imageFile)) {
        $existingImage = Join-Path $ExistingImagesPath ([System.IO.Path]::GetFileName($imageUri.AbsolutePath))
        if (Test-Path -LiteralPath $existingImage) {
            Copy-Item -LiteralPath $existingImage -Destination $imageFile
            if ((Get-Item -LiteralPath $imageFile).Length -eq 0) {
                throw "Existing image for '$($card.slug)' is empty."
            }
            $reusedCount++
        } else {
            $downloaded = $false
            for ($attempt = 1; $attempt -le 3 -and -not $downloaded; $attempt++) {
                try {
                    Invoke-WebRequest -Uri $imageUrl -OutFile $imageFile -UseBasicParsing -TimeoutSec 60
                    if ((Get-Item -LiteralPath $imageFile).Length -eq 0) {
                        throw "Downloaded image for '$($card.slug)' is empty."
                    }
                    $downloaded = $true
                    $downloadedCount++
                } catch {
                    if (Test-Path -LiteralPath $imageFile) {
                        Remove-Item -LiteralPath $imageFile -Force
                    }
                    if ($attempt -eq 3) {
                        throw "Image download failed for '$($card.slug)': $($_.Exception.Message)"
                    }
                    Start-Sleep -Seconds $attempt
                }
            }
        }
    }

    $cards.Add([ordered]@{
        id = $card.id
        externalId = $card.external_id
        name = $card.name
        subname = $card.subname
        displayName = $card.display_name
        slug = $card.slug
        canonicalName = $card.canonical_name
        canonicalBaseName = $card.canonical_base_name
        rulesText = $card.official_rules_text_en
        officialRulesText = $card.official_rules_text
        printedRulesText = $card.printed_rules_text
        flavorText = $card.flavor_text
        language = $card.language
        printingId = $card.printing_id
        selectedPrintingId = $card.selected_printing_id
        set = $card.set
        rarity = $card.rarity
        imagePath = './card-database/images/{0}' -f $fileName
        color = $card.color
        cardType = $card.card_type
        isEddiable = $card.is_eddiable
        classifications = @($card.classifications | Where-Object { $_ })
        keywords = @($card.keywords | Where-Object { $_ })
        cost = $card.cost
        power = $card.power
        ram = $card.ram
        artist = $card.artist
        printNumber = $card.print_number
        owned = $owned
        legalities = $card.legalities
        legality = $card.legality
    })
}

$cardArray = $cards.ToArray()
$database = [ordered]@{
    source = 'https://cyberpunktcg.com/cards'
    apiSource = $apiBase
    collectedAtUtc = [DateTime]::UtcNow.ToString('o')
    totalCards = $total
    cards = $cardArray
}
$json = ConvertTo-Json -InputObject $database -Depth 20
[System.IO.File]::WriteAllText(
    (Join-Path $databaseRoot 'cards.json'),
    $json,
    (New-Object System.Text.UTF8Encoding($false))
)

Write-Output ("Saved {0} unique cards ({1} owned); reused {2} images and downloaded {3} to {4}" -f $cards.Count, $ownedCount, $reusedCount, $downloadedCount, $databaseRoot)
