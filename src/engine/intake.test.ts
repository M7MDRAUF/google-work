import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Attachment-to-config completeness: zero omissions from jobs_name and attachment_0a099647', () => {
  const intake = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'config/intake-config.json'), 'utf-8'),
  );
  const jobsLines = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/aistudio/jobs_name_978c1a33.txt'), 'utf-8')
    .split(/\r?\n/);

  const rawTitlesSet = new Set(intake.titles.map((t: { raw_title: string }) => t.raw_title));
  assert.equal(intake.titles.length, 82);

  // Verify every non-header, non-blank line before line 89 is present verbatim
  for (let i = 0; i < 88; i++) {
    const line = jobsLines[i];
    if (!line.trim()) continue;
    if ([0, 15, 32, 45, 54, 72].includes(i)) continue; // section headers
    assert.ok(rawTitlesSet.has(line), `Missing title line ${i + 1}: "${line}"`);
  }

  // Verify all 395 domain lines reconcile into 366 unique entries
  const domainLines = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/aistudio/attachment_0a099647.txt'), 'utf-8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  assert.equal(domainLines.length, 395);

  const uniqueHosts = new Set(intake.unique_sources.map((s: { raw_entry: string }) => s.raw_entry));
  assert.equal(uniqueHosts.size, 366);
  for (const d of domainLines) {
    assert.ok(uniqueHosts.has(d), `Missing source domain from attachment: "${d}"`);
  }
  assert.equal(intake.reconciliation.omissions_count, 0);
});
