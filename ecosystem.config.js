module.exports = {
  apps: [{
    name: 'ai-village-fl',
    script: '/home/kimjin/freelang-v11/bootstrap.js',
    args: 'run app/server.fl',
    cwd: '/home/kimjin/kim/Desktop/kim/01_Active_Projects/ai-village-fl',
    env: {
      FL_HTTP_ALLOW: '192.168.45.253',
      GROQ_API_KEY: 'REDACTED_ROTATE_VIA_ENV'
    }
  }]
}
