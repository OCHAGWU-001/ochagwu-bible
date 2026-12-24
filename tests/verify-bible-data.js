// Verifies bundled bible-data.js completeness against canonical KJV counts.
const fs=require('fs');const path=require('path');
global.window={};eval(fs.readFileSync(path.join(__dirname,'..','bible-data.js'),'utf8'));
const B=window.BIBLE;const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'expected-counts.json'),'utf8'));
let tc=0,tv=0,red=0,fail=0;
if(B.length!==66){console.error('books',B.length);fail++}
B.forEach((b,i)=>{const [name,ch,v]=expected[i];
 const verses=b.chapters.reduce((a,c)=>a+c.length,0);tc+=b.chapters.length;tv+=verses;
 red+=b.chapters.flat().filter(t=>t.includes('{')).length;
 if(b.name!==name||b.chapters.length!==ch||verses!==v){console.error('MISMATCH',b.name,b.chapters.length,verses,'expected',name,ch,v);fail++}
 if(b.chapters.some(c=>!c.length||c.some(t=>!t.trim()))){console.error('EMPTY',b.name);fail++}
 const want=i<39?'old':'new';if(b.testament!==want){console.error('TESTAMENT',b.name);fail++}});
console.log(`books=${B.length} chapters=${tc} verses=${tv} redLetterVerses=${red}`);
console.log(`OT books=${B.filter(b=>b.testament==='old').length} NT books=${B.filter(b=>b.testament==='new').length}`);
console.log('Genesis 1:1 =',B[0].chapters[0][0]);
console.log('Genesis chapters =',B[0].chapters.length,'last verse =',B[0].chapters[49].at(-1));
console.log('Matthew 3:15 =',B[39].chapters[2][14]);
console.log('Revelation 22:21 =',B[65].chapters[21].at(-1));
if(tc!==1189||tv!==31102||fail){console.error('FAIL');process.exit(1)}
console.log('PASS complete KJV');
