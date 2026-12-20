const fs=require('fs');
const p='web-app/src/pages/SettingsPage.jsx';
let c=fs.readFileSync(p,'utf8');
c=c.replace('مراجعة مرئية — الدرس 1','مراجعة مرئية — الدرس 1 (من 24 وحدة)');
fs.writeFileSync(p,c);
