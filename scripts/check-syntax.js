// Loads every source file once, so a typo fails the pipeline before any request is sent.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.js')) files.push(full);
  }
};
['schemas', 'support', 'tests'].forEach(walk);

for (const file of files) execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });

// Compiling the schemas catches a schema that is itself wrong.
const { compileAll } = require('../support/schema');
console.log(`${files.length} files parse; ${compileAll()} schemas compile.`);
