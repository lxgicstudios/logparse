# logparse

Log parser CLI. Parse Apache, Nginx, JSON logs. Filter, aggregate, analyze patterns. DevOps log analysis tool.

## Installation

```bash
npm install -g @lxgicstudios/logparse
```

Or use directly:

```bash
npx @lxgicstudios/logparse nginx /var/log/nginx/access.log
```

## Quick Start

```bash
# Parse Nginx access log
logparse nginx /var/log/nginx/access.log

# Filter errors
logparse parse app.log --level error

# Top IPs
logparse nginx access.log --top-ips 10
```

## Supported Formats

| Format | Auto-detected |
|--------|---------------|
| Nginx access | ✓ |
| Apache access | ✓ |
| Apache error | ✓ |
| JSON lines | ✓ |
| Syslog | ✓ |
| Custom (regex) | Manual |

## Commands

```bash
# Parse with auto-detection
logparse parse app.log

# Filter by time range
logparse parse app.log --after "2024-01-01" --before "2024-01-31"

# Filter by status code
logparse nginx access.log --status 5xx

# Aggregate by endpoint
logparse nginx access.log --group path --count

# Top slowest requests
logparse nginx access.log --sort response_time --desc -n 20

# Extract IPs making errors
logparse nginx access.log --status 5xx --extract ip

# Custom regex pattern
logparse parse app.log --pattern "(?<timestamp>\d{4}-\d{2}-\d{2}) (?<level>\w+) (?<message>.*)"

# Export to JSON
logparse nginx access.log -o analysis.json
```

## Analysis Features

```bash
# Request rate over time
logparse nginx access.log --rate 1h

# Status code distribution
logparse nginx access.log --stats status

# Bandwidth usage
logparse nginx access.log --bandwidth
```

## Programmatic Usage

```javascript
const { parse, analyze, filter } = require('@lxgicstudios/logparse');

// Parse log file
const entries = await parse('access.log', { format: 'nginx' });

// Filter entries
const errors = filter(entries, { status: /5\d\d/ });

// Analyze
const stats = analyze(entries, { groupBy: 'path' });
```

## Why logparse?

- **Auto-detection** - Identifies log format automatically
- **Flexible filtering** - Time, status, IP, pattern
- **Aggregation** - Group and count by any field
- **Export** - JSON output for further processing

---

**Built by [LXGIC Studios](https://lxgicstudios.com)**

🔗 [GitHub](https://github.com/lxgicstudios/logparse) · [Twitter](https://x.com/lxgicstudios)
