import assert from 'assert';
import { execFile } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import * as api from 'sensemaking';
import url from 'url';
import { promisify } from 'util';
import { parser } from '../../src/chunk/parser.ts';

const run = promisify(execFile);
const root = process.cwd();

// `node -e` defines require and __filename as globals, which a dual build must not mistake for its own CJS module scope
async function evalScript(script: string, cwd: string, expected: string = String(api.CONFIG_FILENAME)): Promise<void> {
  const { stdout } = await run(process.execPath, ['-e', script], { cwd, encoding: 'utf8' });
  assert.equal(stdout.trim(), expected.trim());
}

describe('node -e', () => {
  it('cjs build by name', async () => {
    await evalScript("var m = require('sensemaking'); console.log(m.CONFIG_FILENAME);", root);
  });

  it('esm build by name', async () => {
    await evalScript("import('sensemaking').then(function (m) { console.log(m.CONFIG_FILENAME); })", root);
  });

  it('esm build from a directory with no node_modules above it', async () => {
    // the eval's global require resolves from the cwd, so the cwd must be outside this repository
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'node-eval-'));
    try {
      const specifier = url.pathToFileURL(path.join(root, 'dist', 'esm', 'chunk', 'parser.js')).href;
      // the markdown parser loads markdown-it through the module's own require, which must not resolve from the cwd
      await evalScript(`import(${JSON.stringify(specifier)}).then(function (m) { console.log(m.parser().render('# a')); })`, cwd, parser().render('# a'));
    } finally {
      fs.rmdirSync(cwd);
    }
  });
});
