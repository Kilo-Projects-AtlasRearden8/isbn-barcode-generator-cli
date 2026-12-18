#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { barcodeData, svgForModules } = require('../lib/isbn');

const USAGE = `Usage: isbn-barcode <ISBN> [options]

Generates a printable EAN-13 barcode SVG from an ISBN-10 or ISBN-13.
Works offline: nothing is uploaded, no API keys required.

Options:
  --output PATH        Write SVG to file instead of stdout
  --data               Print barcode data as JSON instead of SVG
  --module-width N     Bar module width in px (default: 2)
  --height N           Barcode height in px (default: 60)
  --text STRING        Human-readable text under the bars (default: the EAN-13)
  --no-text            Hide human-readable text
  --help, -h           Show this help

Examples:
  isbn-barcode 9780306406157 > book.svg
  isbn-barcode --output cover.svg 0306406152
  isbn-barcode --data 9780306406157
  isbn-barcode --module-width 0.33 --height 25 --no-text 9780306406157 > label.svg
`;

function parseArgs(argv) {
  const options = { moduleWidth: 2, height: 60, text: null };
  let output = null;
  let dataMode = false;
  let isbn = null;

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      return { help: true };
    }
    if (arg === '--data') {
      dataMode = true;
      continue;
    }
    if (arg === '--no-text') {
      options.text = false;
      continue;
    }
    if (arg === '--output') {
      output = argv[++i];
      if (output === undefined) throw new Error('--output requires a PATH');
      continue;
    }
    if (arg.startsWith('--output=')) {
      output = arg.slice('--output='.length);
      continue;
    }
    if (arg.startsWith('--module-width=')) {
      options.moduleWidth = Number(arg.slice('--module-width='.length));
      continue;
    }
    if (arg.startsWith('--height=')) {
      options.height = Number(arg.slice('--height='.length));
      continue;
    }
    if (arg.startsWith('--text=')) {
      options.text = arg.slice('--text='.length);
      continue;
    }
    if (arg.startsWith('-') && arg !== '-') {
      throw new Error(`Unknown option: ${arg}`);
    }
    if (isbn === null) {
      isbn = arg;
      continue;
    }
    throw new Error(`Unexpected argument: ${arg}`);
  }

  return { isbn, options, output, dataMode };
}

function main(argv) {
  let parsed;
  try {
    parsed = parseArgs(argv);
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n\n`);
    process.stderr.write(USAGE);
    return 1;
  }

  if (parsed.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  if (!parsed.isbn) {
    process.stderr.write('Error: ISBN is required\n\n');
    process.stderr.write(USAGE);
    return 1;
  }

  let data;
  try {
    data = barcodeData(parsed.isbn);
  } catch (err) {
    process.stderr.write(`Error: ${err.message}\n`);
    return 1;
  }

  const svgText = parsed.options.text === false ? false : parsed.options.text || data.ean13;
  const svg = svgForModules(data.modules, {
    moduleWidth: parsed.options.moduleWidth,
    height: parsed.options.height,
    text: svgText
  });

  const output = parsed.dataMode ? JSON.stringify(data, null, 2) + '\n' : svg + '\n';

  if (parsed.output) {
    fs.writeFileSync(parsed.output, output);
    return 0;
  }
  process.stdout.write(output);
  return 0;
}

process.exit(main(process.argv));
