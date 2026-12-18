STATUS
======

What was built
--------------
isbn-barcode-generator-cli v1.0.0: an offline command-line tool that accepts an ISBN-10 or ISBN-13, validates its checksum, converts ISBN-10 to EAN-13 (978 prefix), and emits either a printable SVG barcode or JSON barcode data. MIT licensed. Built for authors and small publishers (e.g. Asdale Dynamics, LLC / Dylan Asdale, The Massive AI Manual) who need barcode artwork without paying per-image fees or uploading ISBNs to third-party generators.

Files
-----
- idea.md            - STEP 0 product brief (VERDICT: BUILD)
- package.json       - npm project; `npm test` runs `node --test`; bin entry `isbn-barcode`; author Asdale Dynamics, LLC
- .gitignore         - ignores node_modules
- lib/isbn.js        - core library: ISBN-10 (mod-11, X) and ISBN-13/EAN-13 (mod-10, 1-3 weights) checksum validation, ISBN-10 -> EAN-13 conversion, EAN-13 module encoding (L/G/R tables per ISO/IEC 15420, leading digit via left-half parity), SVG rendering with GS1 quiet zones (11 left, 7 right)
- bin/isbn-barcode.js - CLI: SVG to stdout by default; --output, --data, --module-width, --height, --text, --no-text, --help
- test/isbn.test.js  - 38 tests, all passing offline with node --test
- README.md          - usage with copy-paste commands; credits Asdale Dynamics, LLC; warm beginner-friendly tone
- LICENSE            - MIT, Copyright (c) 2026 Asdale Dynamics, LLC
- STATUS.md          - this file

How to run
----------
chmod +x bin/isbn-barcode.js
node bin/isbn-barcode.js 9780306406157 > book.svg
node bin/isbn-barcode.js --output cover.svg 0306406152      # ISBN-10 -> EAN-13 conversion + SVG
node bin/isbn-barcode.js --data 9780306406157              # JSON barcode data
node bin/isbn-barcode.js --module-width 0.33 --height 25 --no-text 9780306406157 > label.svg
node bin/isbn-barcode.js --text "ISBN 978-0-306-40615-7" 9780306406157 > book.svg
npm test

Verification results
--------------------
- npm test: 38/38 passing, 0 failing, runs fully offline (node --test, no network)
- ISBN-13 validation: 9780306406157 accepted; bad check digit rejected
- ISBN-10 validation: 0306406152 and 123456789X accepted (mod-11); bad check digit rejected; hyphens/spaces ignored
- Conversion: 0306406152 -> 9780306406157; 123456789X -> 9781234567897; valid ISBN-13 passes through
- Module encoding matches the published EAN-13 example for 5901234123457 exactly (95 modules, start guard 101, center guard 01010 at module 45, end guard 101)
- Encode/decode round-trip succeeds for parity patterns of every leading digit 0-9
- SVG output scales viewBox width with module width; text on/off works; one <rect> per dark module plus background
- CLI: valid ISBN -> SVG on stdout, exit 0; invalid ISBN -> stderr message, exit 1; --data emits JSON; --output writes a file; --help works
- No stubs, TODOs, placeholder content, secrets, API keys, or personal data in any file
- No .github/workflows directory; nothing pushed, no remote repo created

Known gaps
----------
- EAN-13 only (plus ISBN-10 input conversion); no EAN-8, UPC-A, or UPC-E output
- No EAN-2 / EAN-5 add-on support
- Human-readable text is a single centered line under the bars (not split around the center guard as in some print specs)
- Default module width (2 px) is screen-sized; for print use --module-width 0.33 (and check printer resolution)
- SVG text placement is approximate; fine for cover artwork placement, not press-imposed imposition

Git
---
Commit history: two plain commits as identity Dylan Asdale <dylanasdale@users.noreply.github.com>, no remote, no push.
- Add offline ISBN-13 (EAN-13) barcode generator CLI
- Improve README, add .gitignore and SVG customization test; re-verify 38 tests pass
