/**
 * logparse - Log Parser CLI
 * Parse Apache, Nginx, JSON logs
 */

const fs = require('fs');
const readline = require('readline');

const PATTERNS = {
  nginx: /^(?<ip>\S+) - (?<user>\S+) \[(?<timestamp>[^\]]+)\] "(?<method>\S+) (?<path>\S+) (?<protocol>[^"]+)" (?<status>\d+) (?<bytes>\d+) "(?<referer>[^"]*)" "(?<userAgent>[^"]*)"/,
  apache: /^(?<ip>\S+) \S+ \S+ \[(?<timestamp>[^\]]+)\] "(?<method>\S+) (?<path>\S+) (?<protocol>[^"]+)" (?<status>\d+) (?<bytes>\d+)/,
  syslog: /^(?<timestamp>\w+\s+\d+\s+\d+:\d+:\d+) (?<host>\S+) (?<process>\S+): (?<message>.*)$/,
  json: null // Auto-parse JSON
};

function detectFormat(line) {
  if (line.trim().startsWith('{')) return 'json';
  for (const [format, pattern] of Object.entries(PATTERNS)) {
    if (pattern && pattern.test(line)) return format;
  }
  return 'unknown';
}

function parseLine(line, format) {
  if (format === 'json') {
    try { return JSON.parse(line); }
    catch { return null; }
  }
  
  const pattern = PATTERNS[format];
  if (!pattern) return null;
  
  const match = line.match(pattern);
  if (!match) return null;
  
  const entry = { ...match.groups };
  if (entry.status) entry.status = parseInt(entry.status);
  if (entry.bytes) entry.bytes = parseInt(entry.bytes);
  return entry;
}

async function parse(filePath, options = {}) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').filter(l => l.trim());
  
  const format = options.format || detectFormat(lines[0]);
  const entries = [];
  
  for (const line of lines) {
    const entry = parseLine(line, format);
    if (entry) entries.push(entry);
  }
  
  return entries;
}

function filter(entries, filters) {
  return entries.filter(entry => {
    for (const [key, value] of Object.entries(filters)) {
      if (value instanceof RegExp) {
        if (!value.test(String(entry[key]))) return false;
      } else if (entry[key] !== value) {
        return false;
      }
    }
    return true;
  });
}

function filterByStatus(entries, statusPattern) {
  if (statusPattern === '2xx') return entries.filter(e => e.status >= 200 && e.status < 300);
  if (statusPattern === '3xx') return entries.filter(e => e.status >= 300 && e.status < 400);
  if (statusPattern === '4xx') return entries.filter(e => e.status >= 400 && e.status < 500);
  if (statusPattern === '5xx') return entries.filter(e => e.status >= 500 && e.status < 600);
  return entries.filter(e => e.status === parseInt(statusPattern));
}

function filterByTime(entries, options = {}) {
  return entries.filter(entry => {
    if (!entry.timestamp) return true;
    const ts = new Date(entry.timestamp);
    if (options.after && ts < new Date(options.after)) return false;
    if (options.before && ts > new Date(options.before)) return false;
    return true;
  });
}

function groupBy(entries, field) {
  const groups = {};
  for (const entry of entries) {
    const key = entry[field] || 'unknown';
    groups[key] = (groups[key] || 0) + 1;
  }
  return groups;
}

function topN(entries, field, n = 10) {
  const counts = groupBy(entries, field);
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([value, count]) => ({ [field]: value, count }));
}

function analyze(entries, options = {}) {
  const stats = {
    total: entries.length,
    byStatus: groupBy(entries, 'status'),
    byMethod: groupBy(entries, 'method')
  };
  
  if (options.groupBy) {
    stats.grouped = groupBy(entries, options.groupBy);
  }
  
  const bytes = entries.map(e => e.bytes || 0);
  stats.totalBytes = bytes.reduce((a, b) => a + b, 0);
  stats.avgBytes = Math.round(stats.totalBytes / entries.length);
  
  return stats;
}

function sort(entries, field, desc = false) {
  return [...entries].sort((a, b) => {
    const aVal = a[field] || 0;
    const bVal = b[field] || 0;
    return desc ? bVal - aVal : aVal - bVal;
  });
}

function extract(entries, field) {
  return [...new Set(entries.map(e => e[field]).filter(Boolean))];
}

module.exports = {
  parse,
  filter,
  filterByStatus,
  filterByTime,
  groupBy,
  topN,
  analyze,
  sort,
  extract,
  detectFormat,
  parseLine
};
