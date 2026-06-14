module.exports = {
  apps: [{
    name: 'ai-village-fl',
    script: '/home/kim/바탕화면/kim/freelang-v11/bootstrap.js',
    args: 'run app/server.fl',
    cwd: '/home/kim/바탕화면/kim/ai-village-fl',
    env: {
      FL_HTTP_ALLOW: '192.168.45.253'
    }
  }]
}
