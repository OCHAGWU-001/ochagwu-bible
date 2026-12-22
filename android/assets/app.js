const V=[
["Philippians 4:13","I can do all things through Christ which strengtheneth me.","strength courage anxious tired"],
["Psalm 23:1","The LORD is my shepherd; I shall not want.","peace anxious fear comfort"],
["Isaiah 41:10","Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee.","fear anxious strength lonely"],
["Jeremiah 29:11","For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.","hope future anxious lost"],
["Psalm 46:1","God is our refuge and strength, a very present help in trouble.","trouble fear strength sad"],
["John 14:27","Peace I leave with you, my peace I give unto you: let not your heart be troubled, neither let it be afraid.","peace anxious fear"],
["Romans 8:28","And we know that all things work together for good to them that love God.","hope sad trouble grateful"],
["Psalm 118:24","This is the day which the LORD hath made; we will rejoice and be glad in it.","joy grateful happy morning"],
["Lamentations 3:22-23","It is of the LORD's mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.","morning hope grateful tired"],
["Matthew 11:28","Come unto me, all ye that labour and are heavy laden, and I will give you rest.","tired rest burden sad"],
["Joshua 1:9","Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee.","courage fear strength"],
["Psalm 34:18","The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit.","sad broken lonely grief"],
["1 Corinthians 13:4","Charity suffereth long, and is kind; charity envieth not.","love kind"],
["Proverbs 3:5","Trust in the LORD with all thine heart; and lean not unto thine own understanding.","trust anxious lost"],
["Psalm 121:1-2","I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD.","help hope strength"],
["Genesis 1:1","In the beginning God created the heaven and the earth.","beginning creation"],
["John 3:16","For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.","love hope"],
["Psalm 91:1","He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.","protection fear peace"],
["Isaiah 40:31","But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.","tired strength hope"],
["Philippians 4:6-7","Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.","anxious prayer peace grateful"],
["Psalm 19:1","The heavens declare the glory of God; and the firmament sheweth his handywork.","joy grateful creation"],
["John 11:35","Jesus wept.","sad grief comfort"],
["Matthew 1:21","And she shall bring forth a son, and thou shalt call his name JESUS: for he shall save his people from their sins.","jesus hope love"],
["Acts 4:12","Neither is there salvation in any other: for there is none other name under heaven given among men, whereby we must be saved.","jesus salvation hope"],
["Romans 15:13","Now the God of hope fill you with all joy and peace in believing.","joy peace hope happy"]];
let current=V[new Date().getDate()%V.length];
const $=id=>document.getElementById(id);
const h=new Date().getHours();
$('greeting').textContent=(h<12?'Good morning':h<17?'Good afternoon':'Good evening')+' · '+new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
$('daily').textContent='“'+current[1]+'”';
$('dailyRef').textContent=current[0]+'  ·  KJV';
function go(p){document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));
document.querySelectorAll('.bottomnav button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));window.scrollTo({top:0,behavior:'smooth'})}
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function card(v){return `<div class="verse"><div class="vref">${v[0]}</div><p class="vtext">“${v[1]}”</p>
<div class="vacts"><button onclick='speak(${JSON.stringify(v)})'>▶ Listen</button>
<button onclick='fav(${JSON.stringify(v)})'>♡ Save</button>
<button onclick='shareVerse(${JSON.stringify(v)})'>Share</button></div></div>`}
const moods=[['Anxious','anxious'],['Sad','sad'],['Tired','tired'],['Afraid','fear'],['Grateful','grateful'],['Joyful','joy'],['Need strength','strength'],['Need peace','peace']];
moods.forEach(([label,key])=>{const b=document.createElement('button');b.textContent=label;
b.onclick=()=>{$('feel').value=label;comfort(key)};$('moods').append(b)});
function comfort(key){const t=(key||$('feel').value).toLowerCase();
const v=V.find(x=>x[2].split(' ').some(w=>t.includes(w)))||V[Math.floor(Math.random()*V.length)];
current=v;$('comfort').innerHTML=card(v)}
const topics=['Peace','Love','Strength','Hope','Psalm','Prayer','Joy'];
topics.forEach(t=>{const b=document.createElement('button');b.textContent=t;
b.onclick=()=>{$('q').value=t;search()};$('topics').append(b)});
function search(){const t=$('q').value.toLowerCase().trim();
const list=t?V.filter(v=>(v[0]+' '+v[1]+' '+v[2]).toLowerCase().includes(t)):V;
$('results').innerHTML=list.length?list.map(card).join(''):'<p class="empty">No verse found — try peace, love or strength.</p>'}
$('q').oninput=search;search();
let audioPlayer=null;
function enterApp(){$('welcome').style.display='none'}
function speak(v){const i=V.findIndex(x=>x[0]===v[0]&&x[1]===v[1]);if(i<0){toast('Audio for this verse is not available');return}
const gender=$('voice').value==='female'?'female':'male';
if(audioPlayer){audioPlayer.pause();audioPlayer.currentTime=0}
audioPlayer=new Audio('audio/'+gender+'-'+i+'.mp3');
audioPlayer.play().then(()=>toast('Reading aloud…')).catch(()=>toast('Voice could not start — check device volume'))}
function fav(v){const f=JSON.parse(localStorage.favs||'[]');
if(!f.find(x=>x[0]===v[0])){f.push(v);localStorage.favs=JSON.stringify(f);toast('Saved to your verses')}
else toast('Already saved');renderFavs()}
function renderFavs(){const f=JSON.parse(localStorage.favs||'[]');
$('favs').innerHTML=f.length?f.map(card).join(''):'<p class="empty">Nothing saved yet. Tap ♡ Save on any verse and it will live here.</p>';
$('favPreview').innerHTML=f.length?f.slice(-2).reverse().map(card).join(''):'<p class="empty">Tap ♡ Save on the verse of the day to keep it here.</p>'}
renderFavs();
const PLANS=[['7 Days of Peace','Calm for an anxious heart',7,'linear-gradient(145deg,#0f766e,#2dd4bf)','🕊'],
['7 Days of Strength','Courage for hard days',7,'linear-gradient(145deg,#92400e,#f59e0b)','✦'],
['21 Days of Prayer','Build a daily prayer habit',21,'linear-gradient(145deg,#5b21b6,#a78bfa)','✧'],
['Psalms in 30 Days','Walk through the Psalms',30,'linear-gradient(145deg,#9f1239,#fb7185)','♡'],
['Life of Jesus','The Gospels, day by day',14,'linear-gradient(145deg,#1e40af,#60a5fa)','☀']];
function planHTML(p,i){const done=Math.min(p[2],+localStorage['plan'+i]||0);
return `<div class="plan"><div class="thumb" style="background:${p[3]}">${p[4]}</div>
<div style="flex:1;min-width:0"><h3>${p[0]}</h3><p>${p[1]} · Day ${Math.min(p[2],done+1)} of ${p[2]}</p>
<div class="bar"><i style="width:${done/p[2]*100}%"></i></div></div>
<button class="done" onclick="donePlan(${i})">${done>=p[2]?'Complete ✓':'Done today'}</button></div>`}
function renderPlans(){$('plans').innerHTML=PLANS.map(planHTML).join('');
$('continuePlan').innerHTML=planHTML(PLANS[0],0)}
function donePlan(i){localStorage['plan'+i]=(+localStorage['plan'+i]||0)+1;renderPlans();toast('Well done — see you tomorrow')}
renderPlans();
async function notifyVerse(){if(window.Neutralino){try{await Neutralino.os.showNotification('OCHAGWU Bible — Verse of the Day',current[1]+' — '+current[0])}catch(e){}}
if('Notification' in window){try{await Notification.requestPermission();new Notification('OCHAGWU Bible',{body:current[1]+' — '+current[0]})}catch(e){}}
toast('Daily verse notification sent')}
function shareVerse(v){const text='“'+v[1]+'” — '+v[0]+' · OCHAGWU Bible';
if(navigator.share){navigator.share({title:'OCHAGWU Bible',text}).catch(()=>{})}
else{navigator.clipboard&&navigator.clipboard.writeText(text);toast('Verse copied to share')}}
if(window.Neutralino)Neutralino.init();

// Bible tab: complete KJV — Old/New Testament, every book/chapter/verse.
const BIBLE=window.BIBLE||[];
// Exact-voice chapter audio bundled in the app: "bookIndex-chapter" (both
// Male & Female) — plays offline with no data. Every other chapter streams
// from Isaac's GitHub Releases (OCHAGWU-001/ochagwu-bible, one release per
// book) when the user turns on mobile data/Wi-Fi, or downloads per book for
// offline listening. Full both-voice audio = ~87 hours/voice, generated in
// resumable batches (scripts/generate-chapter-audio.py) and published as
// packs; audio-manifest.json tells the app which chapters are live.
const AUDIO_CHAPTERS=new Set(['0-1','18-23','19-3','22-53','39-5','42-1','42-3','44-8','45-13','65-22']);
const BA=window.BibleAudio;
let audioManifest=BA.parseManifest(localStorage.audioManifest||'');
const downloading={}; // "gender-book" -> {done,total,failed}
function audioBaseOverride(){return localStorage.audioBaseUrl||''}
function voiceGender(){return $('voice').value==='female'?'female':'male'}
function voiceLabel(){return voiceGender()==='female'?'Female':'Male'}
function isOnlineNow(){if(window.AndroidAudio)return AndroidAudio.isOnline();return navigator.onLine}
function isDownloaded(g,i,ch){return !!(window.AndroidAudio&&AndroidAudio.isDownloaded(g,i,ch))}
function downloadedCount(g,i){return window.AndroidAudio?AndroidAudio.downloadedCount(g,i,BIBLE[i].chapters.length):0}
function onVoiceChange(){if(curBook!==null&&curChapter===null)openBook(curBook);
else if(curBook!==null)openChapter(curBook,curChapter)}
function refreshAudioManifest(){
const url=BA.manifestUrl(audioBaseOverride());
if(window.AndroidAudio){AndroidAudio.fetchManifest(url)}
else{fetch(url).then(r=>r.ok?r.text():'').then(t=>window.onAudioManifest(t)).catch(()=>{})}}
window.onAudioManifest=function(text){if(!text)return;
const parsed=BA.parseManifest(text);
if(parsed.raw){audioManifest=parsed;localStorage.audioManifest=text;
if(curBook!==null&&curChapter===null)openBook(curBook)}}
refreshAudioManifest();
let audioPromptHandlers=null;
function showAudioPrompt(title,text,primaryLabel,onPrimary,secondaryLabel,onSecondary){
$('audioModalTitle').textContent=title;$('audioModalText').textContent=text;
const p=$('audioModalPrimary'),s=$('audioModalSecondary');
p.textContent=primaryLabel;s.textContent=secondaryLabel||'';
s.style.display=secondaryLabel?'':'none';
audioPromptHandlers={onPrimary,onSecondary};
p.onclick=()=>{closeAudioPrompt();onPrimary&&onPrimary()};
s.onclick=()=>{closeAudioPrompt();onSecondary&&onSecondary()};
$('audioModal').hidden=false}
function closeAudioPrompt(){$('audioModal').hidden=true;audioPromptHandlers=null}
window.onChapterAudioError=function(){toast('Audio could not play — check your data/Wi-Fi connection and try again')};
window.onChapterAudioEnded=function(){};
window.onBookDownloadProgress=function(gender,i,done,total,failed){
downloading[gender+'-'+i]={done,total,failed};
if(curBook===i&&curChapter===null)renderBookAudio(i);
if(done+failed>=total){delete downloading[gender+'-'+i];
toast(failed?`Download finished with ${failed} chapter${failed>1?'s':''} missing — tap Download again to retry those`
:`${BIBLE[i].name} audio downloaded — listen offline anytime`);
if(curBook===i&&curChapter===null)openBook(i)}}
function bookAudioStatus(i){const g=voiceGender(),total=BIBLE[i].chapters.length;
const bundled=[...AUDIO_CHAPTERS].filter(k=>+k.split('-')[0]===i).length;
const published=BA.availableCount(audioManifest,g,i,total);
const downloaded=downloadedCount(g,i);
return{g,total,bundled,published,downloaded}}
function renderBookAudio(i){const el=$('bookAudio');if(!el)return;
const b=BIBLE[i],st=bookAudioStatus(i),dl=downloading[st.g+'-'+i];
const bytes=audioManifest.bytes[st.g+'-'+i];
let status;
if(dl)status=`Downloading ${b.name} (${voiceLabel()} voice)… ${dl.done} of ${dl.total} chapters saved. Keep your data/Wi-Fi on.`;
else if(st.downloaded>=st.total&&st.total>0)status=`✓ Downloaded — all ${st.total} chapters (${voiceLabel()} voice) play offline, no data needed.`;
else if(st.downloaded>0)status=`${st.downloaded} of ${st.total} chapters downloaded (${voiceLabel()} voice) for offline listening.`;
else if(st.published>0)status=`${st.published} of ${st.total} chapters available online (${voiceLabel()} voice)${bytes?' · about '+BA.formatBytes(bytes):''}. Stream with data/Wi-Fi, or download the whole book to listen offline.`;
else status=`${voiceLabel()} voice audio for ${b.name} is being added book by book${st.bundled?` — ${st.bundled} chapter${st.bundled>1?'s are':' is'} already in the app and plays offline`:''}. The complete text is below.`;
const canDownload=st.published>0&&st.downloaded<st.total&&!dl;
el.innerHTML=`<div class="book-audio"><h3>🎧 ${b.name} audio — ${voiceLabel()} voice</h3>
<p class="sub">${status}</p>
${dl?`<div class="dl-bar"><i style="width:${dl.total?Math.round((dl.done+dl.failed)/dl.total*100):0}%"></i></div>`:''}
<div class="vacts">
${canDownload?`<button onclick="downloadBook(${i})">⬇ Download ${b.name} audio${bytes?' ('+BA.formatBytes(bytes)+')':''}</button>`:''}
${st.downloaded>0&&!dl?`<button onclick="deleteBookAudio(${i})">Delete downloaded audio</button>`:''}
</div></div>`}
function downloadBook(i){const b=BIBLE[i],g=voiceGender(),total=b.chapters.length;
const chapters=[],urls=[];
for(let ch=1;ch<=total;ch++){if(BA.isAvailable(audioManifest,g,i,ch)&&!isDownloaded(g,i,ch)){
chapters.push(ch);urls.push(BA.streamUrl(g,i,b.name,ch,audioBaseOverride()))}}
if(!chapters.length){toast('No new chapters to download for '+b.name+' yet');return}
if(!window.AndroidAudio){window.open(BA.bookZipUrl(g,b.name,audioBaseOverride()),'_blank');
toast('Downloading the '+b.name+' audio pack');return}
if(!isOnlineNow()){showAudioPrompt('Turn on data or Wi-Fi',
`Downloading ${b.name} audio needs an internet connection. Turn on your mobile data or Wi-Fi, then tap Download again.`,
'OK',null);return}
const bytes=audioManifest.bytes[g+'-'+i];
showAudioPrompt('Download '+b.name+' audio?',
`${chapters.length} chapter${chapters.length>1?'s':''} in the ${voiceLabel()} voice${bytes?' (about '+BA.formatBytes(bytes)+')':''} will download from GitHub and be saved on this device, so you can listen offline with no data.`,
'Download now',()=>{
downloading[g+'-'+i]={done:0,total:chapters.length,failed:0};
AndroidAudio.downloadBook(g,i,chapters.join(','),urls.join(','));
if(curBook===i&&curChapter===null)renderBookAudio(i);
toast('Downloading '+b.name+' audio…')});}
function deleteBookAudio(i){const g=voiceGender();
if(window.AndroidAudio)AndroidAudio.deleteBook(g,i,BIBLE[i].chapters.length);
toast(BIBLE[i].name+' downloaded audio deleted');openBook(i)}
function streamChapter(i,ch){const g=voiceGender(),b=BIBLE[i];
const url=BA.streamUrl(g,i,b.name,ch,audioBaseOverride());
if(window.AndroidAudio){AndroidAudio.playUrl(url)}
else{if(audioPlayer){audioPlayer.pause();audioPlayer.currentTime=0}
audioPlayer=new Audio(url);
audioPlayer.play().catch(()=>window.onChapterAudioError())}
toast('Streaming '+b.name+' '+ch+' ('+voiceLabel()+' voice)…')}
let curTestament='old',curBook=null,curChapter=null;
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
// {words of Jesus} -> red, [italics] -> italic
function rich(t){return esc(t).replace(/\{([^}]*)\}/g,'<span class="red">$1</span>').replace(/\[([^\]]*)\]/g,'<i>$1</i>')}
function plain(t){return t.replace(/[\{\}\[\]]/g,'')}
function showTestament(t){curTestament=t;
$('tab-old').classList.toggle('active',t==='old');$('tab-new').classList.toggle('active',t==='new');
$('books').innerHTML=BIBLE.map((b,i)=>({b,i})).filter(x=>x.b.testament===t).map(({b,i})=>
`<button onclick="openBook(${i})">${b.name}<small>${b.chapters.length} chapter${b.chapters.length>1?'s':''} · ${b.chapters.reduce((a,c)=>a+c.length,0)} verses</small></button>`).join('')}
showTestament('old');
function openBook(i){curBook=i;curChapter=null;const b=BIBLE[i];
$('bookVerses').innerHTML=`<section class="card"><h2>${b.name}</h2>
<p class="sub">${b.testament==='old'?'Old':'New'} Testament · ${b.chapters.length} chapters · ${b.chapters.reduce((a,c)=>a+c.length,0)} verses — complete.</p>
<div id="bookAudio"></div>
<p class="sub" style="margin-top:12px">Choose a chapter:</p>
<div class="chapters">${b.chapters.map((c,ci)=>`<button onclick="openChapter(${i},${ci+1})">${ci+1}</button>`).join('')}</div></section>`;
renderBookAudio(i);
$('bookVerses').scrollIntoView({behavior:'smooth'})}
function openChapter(i,ch){curBook=i;curChapter=ch;const b=BIBLE[i];const verses=b.chapters[ch-1];
const g=voiceGender();
const audioNote=isDownloaded(g,i,ch)?'Downloaded — plays offline, no data needed.'
:AUDIO_CHAPTERS.has(i+'-'+ch)?'Included in the app — plays offline, no data needed.'
:BA.isAvailable(audioManifest,g,i,ch)?'Stream it online with your mobile data or Wi-Fi, or download the whole book from the book page to listen offline.'
:'Chapter audio in the Male/Female voices is being added book by book — this chapter\'s text is complete below.';
const prev=ch>1?`<button class="done" onclick="openChapter(${i},${ch-1})">← Chapter ${ch-1}</button>`:'';
const next=ch<b.chapters.length?`<button class="done" onclick="openChapter(${i},${ch+1})">Chapter ${ch+1} →</button>`:'';
$('bookVerses').innerHTML=`<section class="card"><button class="link" onclick="openBook(${i})">← All chapters of ${b.name}</button>
<h2 style="margin-top:8px">${b.name} ${ch}</h2>
<p class="sub">${verses.length} verses · King James Version</p>
<div class="vacts" style="margin:14px 0"><button onclick="listenChapter(${i},${ch})">▶ Listen (${voiceLabel()} voice)</button></div>
<p class="sub">${audioNote}</p>
<div class="chapter-text">${verses.map((t,vi)=>`<p class="cv"><sup>${vi+1}</sup> ${rich(t)} <button class="save-v" title="Save verse" onclick='fav(${JSON.stringify([b.name+' '+(ch)+':'+(vi+1),plain(t),''])})'>♡</button></p>`).join('')}</div>
<div class="chap-nav">${prev}${next}</div></section>`;
$('bookVerses').scrollIntoView({behavior:'smooth'})}
function listenChapter(i,ch){const g=voiceGender(),b=BIBLE[i];
const source=BA.chooseSource({downloaded:isDownloaded(g,i,ch),
bundled:AUDIO_CHAPTERS.has(i+'-'+ch),
available:BA.isAvailable(audioManifest,g,i,ch),online:isOnlineNow()});
if(source==='downloaded'){if(audioPlayer)audioPlayer.pause();
AndroidAudio.playDownloaded(g,i,ch);
toast('Reading '+b.name+' '+ch+' aloud (offline)…');return}
if(source==='bundled'){if(window.AndroidAudio)AndroidAudio.stopAudio();
if(audioPlayer){audioPlayer.pause();audioPlayer.currentTime=0}
audioPlayer=new Audio('audio/chapters/'+g+'-'+i+'-'+ch+'.mp3');
audioPlayer.play().then(()=>toast('Reading '+b.name+' '+ch+' aloud…'))
.catch(()=>toast('Voice could not start — check device volume'));return}
if(source==='unavailable'){toast('Audio for '+b.name+' is being added book by book — text is complete below');return}
if(source==='offline-prompt'){showAudioPrompt('Turn on data or Wi-Fi',
`${b.name} ${ch} audio is online. Turn on your mobile data or Wi-Fi to stream it, or download the whole ${b.name} audio pack once and listen offline anytime.`,
'Stream now',()=>{if(isOnlineNow())streamChapter(i,ch);
else toast('Still offline — turn on mobile data or Wi-Fi, then tap Listen again')},
'Download '+b.name+' audio',()=>{openBook(i);downloadBook(i)});return}
// source === 'stream': confirm data use, offer offline download instead.
showAudioPrompt('Listen online?',
`${b.name} ${ch} will stream in the ${voiceLabel()} voice using your mobile data or Wi-Fi. Or download the whole ${b.name} audio pack once and listen offline with no data.`,
'Stream now',()=>streamChapter(i,ch),
'Download '+b.name+' audio',()=>{openBook(i);downloadBook(i)})}
let bibleSearchTimer=null;
function bibleSearch(){clearTimeout(bibleSearchTimer);bibleSearchTimer=setTimeout(runBibleSearch,250)}
function runBibleSearch(){const raw=$('bibleQ').value.trim();const t=raw.toLowerCase();
if(!t){$('bibleResults').innerHTML='';return}
// Reference search, e.g. "John 3:16" or "Psalm 23"
const ref=raw.match(/^([1-3]?\s?[A-Za-z ]+?)\s+(\d+)(?::(\d+))?$/);
let html='';
if(ref){const name=ref[1].trim().toLowerCase().replace(/^psalm$/,'psalms');
const bi=BIBLE.findIndex(b=>b.name.toLowerCase()===name);
if(bi>=0){const ch=+ref[2];const b=BIBLE[bi];
if(ch>=1&&ch<=b.chapters.length){if(ref[3]){const v=+ref[3];
if(v>=1&&v<=b.chapters[ch-1].length)html=`<div class="verse"><div class="vref">${b.name} ${ch}:${v}</div><p class="vtext">${rich(b.chapters[ch-1][v-1])}</p><div class="vacts"><button onclick="openChapter(${bi},${ch})">Read chapter</button></div></div>`}
else html=`<div class="verse"><div class="vref">${b.name} ${ch}</div><p class="vtext">${b.chapters[ch-1].length} verses</p><div class="vacts"><button onclick="openChapter(${bi},${ch})">Read chapter</button></div></div>`}}}
// Full-text word/phrase search across all 31,102 verses
const hits=[];let total=0;
for(let bi=0;bi<BIBLE.length;bi++){const b=BIBLE[bi];
for(let ci=0;ci<b.chapters.length;ci++){const verses=b.chapters[ci];
for(let vi=0;vi<verses.length;vi++){if(plain(verses[vi]).toLowerCase().includes(t)){total++;
if(hits.length<100)hits.push([bi,ci+1,vi+1,verses[vi]])}}}}
const bookHits=BIBLE.map((b,i)=>({b,i})).filter(x=>x.b.name.toLowerCase().includes(t));
$('bibleResults').innerHTML='<section class="card"><h2>Results for “'+esc(raw)+'”</h2>'+html+
(bookHits.length?'<p class="sub" style="margin:10px 0">Books: '+bookHits.map(x=>`<button class="link" onclick="openBook(${x.i})">${x.b.name}</button>`).join(' · ')+'</p>':'')+
(total?`<p class="sub">${total} verse${total>1?'s':''} contain${total>1?'':'s'} “${esc(raw)}”${total>100?' — showing first 100':''}:</p>`+
hits.map(h=>`<div class="verse"><div class="vref">${BIBLE[h[0]].name} ${h[1]}:${h[2]}</div><p class="vtext">${rich(h[3])}</p><div class="vacts"><button onclick="openChapter(${h[0]},${h[1]})">Read chapter</button></div></div>`).join('')
:'<p class="empty">No verse contains that word or phrase.</p>')+'</section>'}
$('bibleQ').oninput=bibleSearch;
// Custom plans
function getCustom(){try{return JSON.parse(localStorage.customPlans||'[]')}catch(e){return[]}}
function createCustomPlan(){const name=$('cpName').value.trim(),need=$('cpNeed').value.trim(),days=+$('cpDays').value;
if(!name||!need){toast('Give your plan a name and a spiritual need');return}
const list=getCustom();list.push({name,need,days,done:0});localStorage.customPlans=JSON.stringify(list);
$('cpName').value='';$('cpNeed').value='';renderCustom();toast('Your plan is ready — Day 1 starts today')}
function customVerse(p){const words=p.need.toLowerCase().split(/[^a-z]+/).filter(Boolean);
const pool=V.filter(v=>words.some(w=>v[2].includes(w)||v[1].toLowerCase().includes(w)));
const src=pool.length?pool:V;return src[p.done%src.length]}
function renderCustom(){const list=getCustom();
$('customPlans').innerHTML=list.map((p,i)=>{const v=customVerse(p);const complete=p.done>=p.days;
return `<div class="plan" style="margin-top:14px"><div class="thumb" style="background:linear-gradient(145deg,#92400e,#d97706)">✦</div>
<div style="flex:1;min-width:0"><h3>${p.name}</h3><p>${p.need} · Day ${Math.min(p.days,p.done+1)} of ${p.days}</p>
<div class="bar"><i style="width:${p.done/p.days*100}%"></i></div>
<p style="margin-top:10px"><b>${v[0]}</b> — “${v[1]}”</p>
<button class="done" onclick='speak(${JSON.stringify(v)})'>▶ Listen</button>
<button class="del" onclick="deleteCustom(${i})">Delete plan</button></div>
<button class="done" onclick="doneCustom(${i})">${complete?'Complete ✓':'Done today'}</button></div>`}).join('')}
function doneCustom(i){const list=getCustom();if(list[i].done<list[i].days)list[i].done++;
localStorage.customPlans=JSON.stringify(list);renderCustom();toast('Well done — see you tomorrow')}
function deleteCustom(i){const list=getCustom();list.splice(i,1);localStorage.customPlans=JSON.stringify(list);renderCustom()}
renderCustom();
