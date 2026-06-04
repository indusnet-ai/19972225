const fs = require('fs');
const path = require('path');

const EXCLUDED_DIRS = ['.next', 'node_modules', '.git', 'scratch'];
let results = [];

function searchDir(dir) {
  let files = [];
  try {
    files = fs.readdirSync(dir);
  } catch (err) {
    return;
  }

  for (const file of files) {
    const fullPath = path.join(dir, file);
    let stat;
    try {
      stat = fs.statSync(fullPath);
    } catch (err) {
      continue;
    }

    if (stat.isDirectory()) {
      if (!EXCLUDED_DIRS.includes(file)) {
        searchDir(fullPath);
      }
    } else if (stat.isFile()) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (content.toLowerCase().includes('godown')) {
          results.push(`Found in: ${fullPath}`);
          const lines = content.split('\n');
          lines.forEach((line, idx) => {
            if (line.toLowerCase().includes('godown')) {
              results.push(`  Line ${idx + 1}: ${line.trim()}`);
            }
          });
        }
      } catch (err) {
        // Skip binary/unread files
      }
    }
  }
}

searchDir('.');
fs.writeFileSync('scratch/godowns_found.txt', results.join('\n'));
console.log('Results written to scratch/godowns_found.txt');
