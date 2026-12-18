Problem: Self-published authors and small publishers who need ISBN-13 (EAN-13) barcodes for book covers pay $25-$100 per barcode image from vendors, or use free online generators that require uploading ISBNs to a third-party site, add watermarks, need internet access, and offer no offline way to verify the check-digit math; Dylan Asdale, a nurse-turned-AI author publishing The Massive AI Manual through Asdale Dynamics, LLC (Indiana, formed Oct 2026), needs print-ready EAN-13 barcode SVG files for his book covers without exposing his ISBNs to third-party barcode sites.

Who: Self-published authors and small presses publishing via KDP/IngramSpark who buy barcodes today, starting with Asdale Dynamics, LLC.

Today: They pay per-image barcode fees or use free web generators that track uploads, may watermark output, require internet, and don't let users audit the EAN-13 checksum locally—hurting cost, privacy, and print confidence.

Alternatives: (1) Barcode vendors such as BuyABarcode sell pre-made EAN-13 images but charge per barcode and never show the checksum math; (2) free online ISBN barcode generators render PNG/SVG on demand but require internet, track uploads, may watermark output, and can't be verified offline.

Why this wins: A local, offline CLI that accepts an ISBN-10 or ISBN-13, validates both checksums, derives the EAN-13, and renders a printable SVG barcode with human-readable text—no uploads, no watermarks, no per-image fees, MIT licensed, with offline tests that validate checksums.

VERDICT: BUILD
