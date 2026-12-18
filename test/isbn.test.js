'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const {
  isValidIsbn13,
  isValidIsbn10,
  ean13CheckDigit,
  toEan13,
  encodeModules,
  decodeModules,
  barcodeData,
  svgForModules,
  PARITY_MAP
} = require('../lib/isbn');

const CLI = path.join(__dirname, '..', 'bin', 'isbn-barcode.js');

function runCli(args) {
  return execSync(`node ${CLI} ${args.join(' ')}`, { encoding: 'utf8', shell: false });
}

describe('ISBN-13 validation', () => {
  it('accepts a valid ISBN-13 (9780306406157)', () => {
    assert.strictEqual(isValidIsbn13('9780306406157'), true);
  });
  it('rejects a bad ISBN-13 check digit', () => {
    assert.strictEqual(isValidIsbn13('9780306406150'), false);
  });
  it('rejects wrong length', () => {
    assert.strictEqual(isValidIsbn13('978030640615'), false);
    assert.strictEqual(isValidIsbn13('abc'), false);
  });
});

describe('EAN-13 check digit', () => {
  it('computes check digit 7 for 978030640615', () => {
    assert.strictEqual(ean13CheckDigit('978030640615'), 7);
  });
  it('computes check digit 0 when sum is a multiple of 10', () => {
    assert.strictEqual(ean13CheckDigit('000000000000'), 0);
  });
});

describe('ISBN-10 validation (mod 11, X = 10)', () => {
  it('accepts valid ISBN-10 0306406152', () => {
    assert.strictEqual(isValidIsbn10('0306406152'), true);
  });
  it('accepts ISBN-10 with X check digit 123456789X', () => {
    assert.strictEqual(isValidIsbn10('123456789X'), true);
  });
  it('accepts lowercase x', () => {
    assert.strictEqual(isValidIsbn10('123456789x'), true);
  });
  it('rejects bad ISBN-10 check digit', () => {
    assert.strictEqual(isValidIsbn10('1234567890'), false);
  });
  it('rejects wrong length', () => {
    assert.strictEqual(isValidIsbn10('123456789'), false);
    assert.strictEqual(isValidIsbn10('abc'), false);
  });
  it('ignores hyphens and spaces', () => {
    assert.strictEqual(isValidIsbn10('0-306-40615-2'), true);
    assert.strictEqual(isValidIsbn10('978 0306 406157'), false);
  });
});

describe('ISBN to EAN-13 conversion', () => {
  it('converts ISBN-10 0306406152 to 9780306406157', () => {
    assert.strictEqual(toEan13('0306406152'), '9780306406157');
  });
  it('converts ISBN-10 123456789X to 9781234567897', () => {
    assert.strictEqual(toEan13('123456789X'), '9781234567897');
  });
  it('passes a valid ISBN-13 through unchanged', () => {
    assert.strictEqual(toEan13('9780306406157'), '9780306406157');
  });
  it('throws on garbage input', () => {
    assert.throws(() => toEan13('123'), /Not an ISBN/);
  });
  it('throws on bad ISBN-10 checksum', () => {
    assert.throws(() => toEan13('0306406153'), /checksum/);
  });
  it('throws on bad ISBN-13 checksum', () => {
    assert.throws(() => toEan13('9780306406150'), /checksum/);
  });
});

describe('parity map', () => {
  it('maps first digit 5 to LGGLLG', () => {
    assert.strictEqual(PARITY_MAP[5], 'LGGLLG');
  });
  it('maps first digit 0 to LLLLLL', () => {
    assert.strictEqual(PARITY_MAP[0], 'LLLLLL');
  });
  it('maps first digit 9 to LGGLGL', () => {
    assert.strictEqual(PARITY_MAP[9], 'LGGLGL');
  });
});

describe('module encoding', () => {
  it('encodes 9780306406157 into a 95-module stream with guards', () => {
    const modules = encodeModules('9780306406157');
    assert.strictEqual(modules.length, 95);
    assert.strictEqual(modules.slice(0, 3), '101');
    assert.strictEqual(modules.slice(45, 50), '01010');
    assert.strictEqual(modules.slice(92, 95), '101');
  });
  it('matches the published EAN-13 example for 5901234123457', () => {
    const expected =
      '101' +
      '0001011' + // L 9
      '0100111' + // G 0
      '0110011' + // G 1
      '0010011' + // L 2
      '0111101' + // L 3
      '0011101' + // G 4
      '01010' +
      '1100110' + // R 1
      '1101100' + // R 2
      '1000010' + // R 3
      '1011100' + // R 4
      '1001110' + // R 5
      '1000100' + // R 7
      '101';
    assert.strictEqual(encodeModules('5901234123457'), expected);
  });
  it('throws on invalid checksum', () => {
    assert.throws(() => encodeModules('9780306406150'), /checksum/);
  });
});

describe('round-trip encode/decode', () => {
  const ean13s = [
    '0123456000001', // first digit 0 -> LLLLLL
    '9780306406157', // first digit 9 -> LGGLGL
    '5901234123457', // first digit 5 -> LGGLLG
    '4123456000007', // first digit 4 -> LGLLGG
    '7123456000004'  // first digit 7 -> LGLGLG
  ];
  for (const ean of ean13s) {
    it(`round-trips ${ean}`, () => {
      assert.strictEqual(decodeModules(encodeModules(ean)), ean);
    });
  }
  it('round-trips every first digit 0-9 via parity patterns', () => {
    for (let first = 0; first <= 9; first++) {
      const base = String(first) + '123456' + '00000';
      const ean = base + String(ean13CheckDigit(base));
      assert.strictEqual(decodeModules(encodeModules(ean)), ean);
    }
  });
});

describe('barcodeData', () => {
  it('returns shape for an ISBN-10 input', () => {
    const data = barcodeData('0306406152');
    assert.strictEqual(data.ean13, '9780306406157');
    assert.strictEqual(data.checkDigit, 7);
    assert.strictEqual(data.input, '0306406152');
    assert.strictEqual(data.valid, true);
    assert.strictEqual(data.modules.length, 95);
  });
});

describe('SVG generation', () => {
  it('produces an svg element with viewBox and rects', () => {
    const modules = encodeModules('9780306406157');
    const svg = svgForModules(modules);
    assert.ok(svg.startsWith('<svg'));
    assert.ok(svg.includes('viewBox="0 0 '));
    assert.ok(svg.includes('</svg>'));
    const ones = (modules.match(/1/g) || []).length;
    const rects = (svg.match(/<rect /g) || []).length;
    // one background rect + one rect per dark module
    assert.strictEqual(rects, ones + 1);
  });
  it('scales viewBox width with module width', () => {
    const modules = encodeModules('9780306406157');
    const narrow = svgForModules(modules, { moduleWidth: 0.33, height: 60 });
    const wide = svgForModules(modules, { moduleWidth: 2, height: 60 });
    const narrowWidth = Number(narrow.match(/viewBox="0 0 ([0-9.]+) 60"/)[1]);
    const wideWidth = Number(wide.match(/viewBox="0 0 ([0-9.]+) 60"/)[1]);
    assert.ok(narrowWidth < wideWidth);
  });
  it('omits text with --no-text equivalent', () => {
    const modules = encodeModules('9780306406157');
    const withText = svgForModules(modules);
    const withoutText = svgForModules(modules, { text: false });
    assert.ok(withText.includes('<text'));
    assert.ok(!withoutText.includes('<text'));
  });
});

describe('CLI', () => {
  it('prints SVG to stdout for a valid ISBN and exits 0', () => {
    const result = runCli(['9780306406157']);
    assert.ok(result.startsWith('<svg'));
    assert.ok(result.includes('9780306406157'));
  });
  it('exits nonzero on an invalid ISBN', () => {
    let error;
    try {
      runCli(['123']);
    } catch (err) {
      error = err;
    }
    assert.ok(error);
    assert.strictEqual(error.status, 1);
  });
  it('converts ISBN-10 and writes an SVG file via --output', () => {
    const out = path.join(__dirname, 'tmp-test-output.svg');
    try {
      runCli(['--output', out, '0306406152']);
      const content = fs.readFileSync(out, 'utf8');
      assert.ok(content.startsWith('<svg'));
      assert.ok(content.includes('9780306406157'));
    } finally {
      if (fs.existsSync(out)) fs.unlinkSync(out);
    }
  });
  it('prints barcode data as JSON via --data', () => {
    const json = runCli(['--data', '123456789X']);
    const data = JSON.parse(json);
    assert.strictEqual(data.ean13, '9781234567897');
    assert.strictEqual(data.checkDigit, 7);
    assert.strictEqual(data.valid, true);
  });
  it('shows help with --help', () => {
    const help = runCli(['--help']);
    assert.ok(help.includes('Usage:'));
    assert.ok(help.includes('--output'));
  });
});
