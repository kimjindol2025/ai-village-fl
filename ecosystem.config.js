const fs = require('fs');

const bootstrap = fs.existsSync('/home/kim/kim/freelang-v11/bootstrap.js')
  ? '/home/kim/kim/freelang-v11/bootstrap.js'
  : '/home/kimjin/freelang-v11/bootstrap.js';

module.exports = {
  apps: [{
    name: 'ai-village-fl',
    script: bootstrap,
    args: 'run app/server.fl',
    cwd: __dirname,
    env: {
      FL_HTTP_ALLOW: '192.168.45.253',
      GROQ_API_KEY: 'REDACTED_ROTATE_VIA_ENV'
    }
  }]
}
