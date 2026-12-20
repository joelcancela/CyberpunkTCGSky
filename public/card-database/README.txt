Cyberpunk TCG card database
==========================

cards.json contains the 160 unique card records exposed by the source API when
collected. images/ contains one primary card image for each card record.
Alternate printings and alternate-art images are omitted.

The owned field records whether any printing image for that unique card was
found in the project owner's existing downloads. Alternate images are used
only to identify owned cards; they are not included in images/.

Source: https://cyberpunktcg.com/cards
Data API: https://api.netdeck.gg/api/cards/cyberpunk

To refresh the local copy, run scripts/download-card-database.ps1 from the
project root. The script retrieves unique card records and downloads one
primary image per record.
