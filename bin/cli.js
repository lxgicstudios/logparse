#!/usr/bin/env node

const { parse, filterByStatus, filterByTime, topN, analyze, sort, extract } = require('../src/index');
const fs = require('fs');

const args = process.argv.slice(2);
const command = args[0];

function getArg(name) {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 ? args[idx + 1] : null;
}

function hasFlag(name) {
  return args.includes(`--${name}`) || args.includes(`-${name[0]}`);
}

async function main() {
  try {
    const filePath = args[1];
    
    switch (command) {
      case 'parse':
      case 'nginx':
      case 'apache':
      case 'json': {
        if (!filePath) throw new Error('File path required');
        
        const format = command === 'parse' ? null : command;
        let entries = await parse(filePath, { format });
        
        const status = getArg('status');
        if (status) entries = filterByStatus(entries, status);
        
        const after = getArg('after');
        const before = getArg('before');
        if (after || before) entries = filterByTime(entries, { after, before });
        
        const group = getArg('group');
        const topIps = getArg('top-ips');
        const sortField = getArg('sort');
        const extractField = getArg('extract');
        const n = parseInt(getArg('n')) || 20;
        const output = getArg('o');
        
        let result;
        
        if (topIps) {
          result = topN(entries, 'ip', parseInt(topIps));
        } else if (group) {
          const stats = analyze(entries, { groupBy: group });
          result = stats.grouped;
        } else if (extractField) {
          result = extract(entries, extractField);
        } else if (sortField) {
          entries = sort(entries, sortField, hasFlag('desc'));
          result = entries.slice(0, n);
        } else {
          result = entries.slice(0, n);
        }
        
        if (output) {
          fs.writeFileSync(output, JSON.stringify(result, null, 2));
          console.log(`✓ Wrote ${Array.isArray(result) ? result.length : 'results'} to ${output}`);
        } else {
          console.log(JSON.stringify(result, null, 2));
        }
        break;
      }
      
      case 'stats': {
        if (!filePath) throw new Error('File path required');
        const entries = await parse(filePath);
        const stats = analyze(entries);
        
        console.log(`\nLog Analysis:`);
        console.log(`  Total entries: ${stats.total}`);
        console.log(`  Total bytes: ${(stats.totalBytes / 1024 / 1024).toFixed(2)} MB`);
        console.log(`\nBy Status:`);
        for (const [status, count] of Object.entries(stats.byStatus).sort()) {
          console.log(`  ${status}: ${count}`);
        }
        console.log(`\nBy Method:`);
        for (const [method, count] of Object.entries(stats.byMethod).sort()) {
          console.log(`  ${method}: ${count}`);
        }
        break;
      }
      
      case 'help':
      case '--help':
      case '-h':
      default:
        console.log(`
logparse - Log Parser CLI

Usage:
  logparse <format> <file> [options]
  logparse stats <file>

Formats: parse (auto), nginx, apache, json

Options:
  --status <code>     Filter by status (200, 5xx, etc)
  --after <date>      Filter after date
  --before <date>     Filter before date
  --group <field>     Group by field
  --top-ips <n>       Top N IPs
  --sort <field>      Sort by field
  --desc              Descending order
  --extract <field>   Extract unique values
  -n <count>          Limit results
  -o <file>           Output to file

Examples:
  logparse nginx access.log --status 5xx
  logparse nginx access.log --top-ips 10
  logparse parse app.log --after "2024-01-01"
  logparse stats access.log
`);
    }
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();
