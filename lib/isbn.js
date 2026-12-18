'use strict';

// EAN-13 / ISBN barcode encoder.
// Offline first: no network, no API keys, no third-party services.
// Encoding tables per ISO/IEC 15420 (GS1 General Specifications).
//
// L = left-hand odd parity (identical to UPC-A left side)
// G = left-hand even parity (EAN-13 only; bit-reverse of R)
// R = right-hand (bitwise complement of L)
//
// The 13th (leading) EAN-13 digit is not drawn as bars. It is carried by
// the L/G parity choice of the six left-hand digits.

const L_CODES = [
  '0001101', // 0
  '0011001', // 1
  '0010011', // 2
  '0111101', // 3
  '0100011', // 4
  '0110001', // 5
  '0101111', // 6
  '0111011', // 7
  '0110111', // 8
  '0001011'  // 9
];

const G_CODES = [
  '0100111', // 0
  '0110011', // 1
  '0011011', // 2
  '0100001', // 3
  '0011101', // 4
  '0111001', // 5
  '0000101', // 6
  '0010001', // 7
  '0001001', // 8
  '0010111'  // 9
];

const R_CODES = [
  '1110010', // 0
  '1100110', // 1
  '1101100', // 2
  '1000010', // 3
  '1011100', // 4
  '1001110', // 5
  '1010000', // 6
  '1000100', // 7
  '1001000', // 8
  '1110100'  // 9
];

// First digit -> parity pattern for left-hand positions 2..7
const PARITY_MAP = {
  0: 'LLLLLL',
  1: 'LLGLGG',
  2: 'LLGGLG',
  3: 'LLGGGL',
  4: 'LGLLGG',
  5: 'LGGLLG',
  6: 'LGGGLL',
  7: 'LGLGLG',
  8: 'LGLGGL',
  9: 'LGGLGL'
};

const START_GUARD = '101';
const CENTER_GUARD = '01010';
const END_GUARD = '101';
const MODULE_COUNT = 95;

function clean(input) {
  return String(input).replace(/[- ]/g, '');
}

function digitValue(char) {
  if (char === 'X' || char === 'x') return 10;
  return Number(char);
}

function isIsbn13(value) {
  return /^\d{13}$/.test(value);
}

function isIsbn10(value) {
  return /^\d{9}[\dXx]$/.test(value);
}

// EAN-13 / ISBN-13 check digit: weights 1,3 alternating from the left
function ean13CheckDigit(twelveDigits) {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(twelveDigits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10;
}

function isValidIsbn13(ean13) {
  if (!isIsbn13(ean13)) return false;
  return Number(ean13[12]) === ean13CheckDigit(ean13.slice(0, 12));
}

// ISBN-10 check digit: weights 10..1, mod 11; check digit 10 is written X
function isValidIsbn10(raw) {
  const value = clean(raw).toUpperCase();
  if (!isIsbn10(value)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += digitValue(value[i]) * (10 - i);
  }
  return sum % 11 === 0;
}

// Accept an ISBN-10 or ISBN-13 (with or without hyphens/spaces) and return
// the canonical 13-digit EAN-13. ISBN-10 is converted via the 978 prefix.
function toEan13(raw) {
  const value = clean(raw);
  if (isIsbn13(value)) {
    if (!isValidIsbn13(value)) {
      throw new Error(`ISBN-13 checksum invalid: ${value}`);
    }
    return value;
  }
  const upper = value.toUpperCase();
  if (isIsbn10(upper)) {
    if (!isValidIsbn10(upper)) {
      throw new Error(`ISBN-10 checksum invalid: ${upper}`);
    }
    const base = '978' + upper.slice(0, 9);
    return base + String(ean13CheckDigit(base));
  }
  throw new Error(`Not an ISBN-10 or ISBN-13: ${raw}`);
}

// Encode a valid EAN-13 into its 95-module bar/space bit stream (1 = dark).
function encodeModules(ean13) {
  if (!isValidIsbn13(ean13)) {
    throw new Error(`EAN-13 checksum invalid: ${ean13}`);
  }
  const first = Number(ean13[0]);
  const parity = PARITY_MAP[first];
  let modules = START_GUARD;
  for (let i = 0; i < 6; i++) {
    const table = parity[i] === 'G' ? G_CODES : L_CODES;
    modules += table[Number(ean13[i + 1])];
  }
  modules += CENTER_GUARD;
  for (let i = 7; i < 13; i++) {
    modules += R_CODES[Number(ean13[i])];
  }
  modules += END_GUARD;
  return modules;
}

// Decode a 95-module stream back to the EAN-13 string (round-trip check).
function decodeModules(modules) {
  if (modules.length !== MODULE_COUNT) {
    throw new Error(`Bad module stream length: ${modules.length}`);
  }
  if (modules.slice(0, 3) !== START_GUARD) throw new Error('Missing start guard');
  if (modules.slice(45, 50) !== CENTER_GUARD) throw new Error('Missing center guard');
  if (modules.slice(92, 95) !== END_GUARD) throw new Error('Missing end guard');

  const left = modules.slice(3, 45);
  const right = modules.slice(50, 92);
  const leftDigits = [];
  const parity = [];
  for (let i = 0; i < 6; i++) {
    const chunk = left.slice(i * 7, i * 7 + 7);
    const l = L_CODES.indexOf(chunk);
    const g = G_CODES.indexOf(chunk);
    if (l >= 0) {
      leftDigits.push(l);
      parity.push('L');
    } else if (g >= 0) {
      leftDigits.push(g);
      parity.push('G');
    } else {
      throw new Error(`Unrecognized left pattern: ${chunk}`);
    }
  }
  let first = null;
  for (const candidate of Object.keys(PARITY_MAP)) {
    if (PARITY_MAP[candidate] === parity.join('')) {
      first = Number(candidate);
      break;
    }
  }
  if (first === null) {
    throw new Error(`Unrecognized parity pattern: ${parity.join('')}`);
  }
  const rightDigits = [];
  for (let i = 0; i < 6; i++) {
    const r = R_CODES.indexOf(right.slice(i * 7, i * 7 + 7));
    if (r < 0) throw new Error('Unrecognized right pattern');
    rightDigits.push(r);
  }
  return String(first) + leftDigits.join('') + rightDigits.join('');
}

// Full barcode data for an ISBN input.
function barcodeData(rawIsbn) {
  const ean13 = toEan13(rawIsbn);
  const modules = encodeModules(ean13);
  return {
    input: String(rawIsbn),
    ean13,
    checkDigit: Number(ean13[12]),
    parity: PARITY_MAP[Number(ean13[0])],
    modules,
    valid: true
  };
}

// Printable SVG. Quiet zones: 11 modules left, 7 modules right (GS1 default).
function svgForModules(modules, options = {}) {
  const moduleWidth = Number(options.moduleWidth ?? 2);
  const height = Number(options.height ?? 60);
  const quietLeft = 11;
  const quietRight = 7;
  const width = (quietLeft + modules.length + quietRight) * moduleWidth;

  const parts = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}px" height="${height}px" viewBox="0 0 ${width} ${height}" role="img" aria-label="ISBN barcode">`
  );
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);
  let x = quietLeft * moduleWidth;
  for (const bit of modules) {
    if (bit === '1') {
      parts.push(
        `<rect x="${x}" y="4" width="${moduleWidth}" height="${Math.max(1, height - 8)}" fill="#000000"/>`
      );
    }
    x += moduleWidth;
  }
  if (options.text !== false) {
    const fontSize = Math.max(6, Math.round(height / 4));
    parts.push(
      `<text x="${width / 2}" y="${height - 3}" font-family="monospace" font-size="${fontSize}" fill="#000000" text-anchor="middle" letter-spacing="2">${options.text}</text>`
    );
  }
  parts.push('</svg>');
  return parts.join('\n');
}

module.exports = {
  L_CODES,
  G_CODES,
  R_CODES,
  PARITY_MAP,
  clean,
  ean13CheckDigit,
  isValidIsbn13,
  isValidIsbn10,
  toEan13,
  encodeModules,
  decodeModules,
  barcodeData,
  svgForModules
};
