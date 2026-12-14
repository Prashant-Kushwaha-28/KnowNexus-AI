const {execFileSync}=require('node:child_process');
const npm=process.platform==='win32'?'npm.cmd':'npm';
execFileSync(npm,['install','--no-save','nodemailer@7'],{stdio:'inherit',shell:process.platform==='win32'});
