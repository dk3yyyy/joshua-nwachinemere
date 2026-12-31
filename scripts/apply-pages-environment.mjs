#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const outputDirectory = resolve(process.env.PAGES_OUTPUT_DIR || 'dist');
const headersPath = resolve(outputDirectory, '_headers');
const branch = process.env.CF_PAGES_BRANCH?.trim() || '';
const productionBranch = process.env.CF_PAGES_PRODUCTION_BRANCH?.trim() || 'main';
const noindexDirective = '  X-Robots-Tag: noindex, nofollow';

const original = await readFile(headersPath, 'utf8');
// Only manage the global noindex rule that applies to preview deployments.
// Resource-specific noindex rules (for example feed.xml or a CSV download) must
// survive production builds so Google stops treating those files as pages.
let headers = original
  .replace(/^(\/\*\r?\n)\s*X-Robots-Tag:\s*(?:noindex|nofollow)[^\r\n]*\r?\n/im, '$1')
  .replace(/^\/\*\r?\n/, '/*\n');

const isPreview = Boolean(branch && branch !== productionBranch);
if (isPreview) {
  headers = headers.replace(/^\/\*\n/, `/*\n${noindexDirective}\n`);
}

if (headers !== original) await writeFile(headersPath, headers);
console.log(`[pages-environment] ${isPreview ? `preview branch ${branch}: noindex` : 'production/local build: indexable'}`);
