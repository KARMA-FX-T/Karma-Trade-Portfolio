const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'minimal-test.log');
fs.writeFileSync(logFile, '[TEST] Minimal test started\n', 'utf8');

try {
  const express = require('express');
  fs.appendFileSync(logFile, '[OK] Express loaded\n');
  
  const app = express();
  fs.appendFileSync(logFile, '[OK] App created\n');
  
  app.get('/test', (req, res) => {
    fs.appendFileSync(logFile, '[REQ] /test called\n');
    res.json({ status: 'OK' });
  });
  
  fs.appendFileSync(logFile, '[OK] Routes registered\n');
  
  const server = app.listen(3000, () => {
    fs.appendFileSync(logFile, '[OK] Server listening on 3000\n');
  });
  
  fs.appendFileSync(logFile, '[SUCCESS] All done\n');
  
} catch (error) {
  fs.appendFileSync(logFile, `[ERR] ${error.message}\n${error.stack}\n`);
}
