const {spawnSync}=require('child_process');
const r=spawnSync('C:\\Program Files\\GitHub CLI\\gh.exe',['auth','status'],{encoding:'utf8'});
console.log('STATUS', r.status, r.error && r.error.message);
console.log(r.stdout); console.log(r.stderr);