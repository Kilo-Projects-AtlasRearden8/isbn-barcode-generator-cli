# ISBN Barcode Generator CLI

A tiny, offline command-line tool that turns an ISBN into a printable EAN-13 (ISBN-13) barcode SVG. Validate the checksum, convert ISBN-10 to ISBN-13, and generate barcode artwork — nothing is uploaded, no API keys required, no accounts needed.

Built and maintained by **Asdale Dynamics, LLC** (Indiana, formed Oct 2026) — beginner-friendly AI education, books and guides, and practical tools for authors and small publishers. Part of the toolkit behind Dylan Asdale's *The Massive AI Manual* and the hub site dylanasdale.github.io.

## The problem it solves

Self-published authors and small presses (KDP, IngramSpark, direct sales) need barcode artwork for book covers. Today that means paying $25–$100 per barcode image from a vendor, or using a free web generator that uploads your ISBNs to a third-party site, may add watermarks, needs internet access, and doesn't let you audit the check-digit math yourself.

This CLI runs entirely on your machine. Give it an ISBN, get a printable SVG back. No uploads, no watermarks, no per-image fees.

## Who this is for

- Self-published authors publishing through KDP, IngramSpark, or direct sales
- Small presses buying barcodes today
- Dylan Asdale and Asdale Dynamics, LLC, who needed print-ready EAN-13 barcodes for *The Massive AI Manual* without exposing ISBNs to third-party barcode sites

## Requirements

Node.js 18 or newer. Nothing else. No install step beyond cloning the repo.

## Usage

Make the CLI executable:

```bash
chmod +x bin/isbn-barcode.js
```

Generate a barcode SVG from an ISBN-13 (printed to stdout):

```bash
node bin/isbn-barcode.js 9780306406157 > book.svg
```

Convert an ISBN-10 to EAN-13 and save an SVG file:

```bash
node bin/isbn-barcode.js --output cover.svg 0306406152
```

Inspect the barcode data as JSON (EAN-13, check digit, parity pattern, module stream):

```bash
node bin/isbn-barcode.js --data 9780306406157
```

Custom size for a printed label, with no human-readable text:

```bash
node bin/isbn-barcode.js --module-width 0.33 --height 25 --no-text 9780306406157 > label.svg
```

Custom text under the bars:

```bash
node bin/isbn-barcode.js --text "ISBN 978-0-306-40615-7" 9780306406157 > book.svg
```

Show help:

```bash
node bin/isbn-barcode.js --help
```

### What the CLI does, step by step

1. Accepts an ISBN-10 or ISBN-13 (hyphens and spaces are ignored).
2. Validates the checksum (ISBN-10 uses mod-11 with `X`; ISBN-13/EAN-13 uses mod-10 with 1-3 weights).
3. Converts ISBN-10 to EAN-13 via the `978` prefix and recomputes the check digit.
4. Encodes the EAN-13 into the 95-module bar/space pattern (start guard, 6 left digits with L/G parity carrying the leading digit, center guard, 6 right digits, end guard).
5. Renders a printable SVG with GS1 default quiet zones (11 modules left, 7 modules right) and optional human-readable text.

## Run the tests

```bash
npm test
```

Tests validate ISBN-10 and ISBN-13 checksums, ISBN-10 → EAN-13 conversion, module encoding against a published EAN-13 example, encode/decode round-trips for every leading digit, SVG output, and CLI behavior. They run entirely offline with `node --test`.

## License

MIT. Copyright (c) 2026 Asdale Dynamics, LLC.
