const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const prayerNames={Fajr:"الفجر",Dhuhr:"الظهر",Asr:"العصر",Maghrib:"المغرب",Isha:"العشاء"};
const DEFAULT_COORDS={lat:15.64453,lon:32.47773};
const savedMethod=Number(localStorage.getItem('prayerMethod')||4);
let coords={...DEFAULT_COORDS},usingDefaultLocation=true,prayerTimes={},nextPrayerTimer=null,qibla=0,calcMethod=[2,3,4,5].includes(savedMethod)?savedMethod:4;
const CACHE_KEY="rafiq-muslim-data-v2";
const adhkar={
morning:[["أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.","مرة واحدة"],["اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ وَإِلَيْكَ النُّشُورُ.","مرة واحدة"],["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ","100 مرة"],["قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ.","3 مرات"]],
evening:[["أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ.","مرة واحدة"],["اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ وَإِلَيْكَ الْمَصِيرُ.","مرة واحدة"],["أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.","3 مرات"]],
sleep:[["بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.","مرة واحدة"],["اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.","3 مرات"],["سُبْحَانَ اللَّهِ","33 مرة"],["الْحَمْدُ لِلَّهِ","33 مرة"],["اللَّهُ أَكْبَرُ","34 مرة"]],
dua:[["رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.","البقرة: 201"],["رَبِّ زِدْنِي عِلْمًا.","طه: 114"],["اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى.","دعاء نبوي"]]};
function showPage(id){const page=document.getElementById(id);if(!page)return;$$('.app-page').forEach(p=>p.classList.toggle('active',p.id===id));$$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.go===id));window.scrollTo({top:0,behavior:'instant'});history.replaceState(null,'','#'+id)}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.go)));
function showDhikr(k){$('#dhikrList').innerHTML=adhkar[k].map(x=>'<article class="dhikr-card"><p>'+x[0]+'</p><small class="muted">'+x[1]+'</small></article>').join('')}
$$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>x.classList.remove('active'));b.classList.add('active');showDhikr(b.dataset.kind)});showDhikr('morning');
const dhikrOptions={
 subhan:{text:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',target:100},
 subhanallah:{text:'سُبْحَانَ اللَّهِ',target:33},
 hamd:{text:'الْحَمْدُ لِلَّهِ',target:33},
 akbar:{text:'اللَّهُ أَكْبَرُ',target:34},
 tahlil:{text:'لَا إِلَهَ إِلَّا اللَّهُ',target:100},
 istighfar:{text:'أَسْتَغْفِرُ اللَّهَ',target:100},
 hawqala:{text:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',target:100}
};
let tasbihState={};
try{tasbihState=JSON.parse(localStorage.getItem('tasbihState')||'{}')||{}}catch(e){tasbihState={}}
let activeDhikr=$('#dhikrSelect').value||'subhan';
function currentDhikrText(){return activeDhikr==='custom'?($('#customDhikrText').value.trim()||'الذكر المخصص'):dhikrOptions[activeDhikr].text}
function currentTarget(){const n=Number($('#dhikrTarget').value);return Number.isInteger(n)&&n>0?Math.min(n,100000):100}
function currentCount(){return Number(tasbihState[activeDhikr]?.count||0)}
function saveTasbih(){try{localStorage.setItem('tasbihState',JSON.stringify(tasbihState))}catch(e){}}
function renderTasbih(){
 const target=currentTarget(),count=currentCount(),done=count>=target,progress=Math.min(100,count/target*100);
 $('#currentDhikr').textContent=currentDhikrText();$('#counter').textContent=count.toLocaleString('ar');
 $('#targetDisplay').textContent=target.toLocaleString('ar');$('#tasbihProgress').style.setProperty('--progress',progress+'%');
 $('#progressCaption').textContent=done?'أكملت العدد المحدد، بارك الله فيك.':'باقي '+Math.max(0,target-count).toLocaleString('ar')+' تسبيحة لإكمال وردك';
 $('#tasbihComplete').classList.toggle('hidden',!done);$('#countBtn').textContent=done?'ابدأ ورداً جديداً':'سَبِّحْ الآن';
 $('.target-presets button').forEach(b=>b.classList.toggle('selected',Number(b.dataset.target)===target));
}
function selectDhikr(key){
 activeDhikr=key;const custom=key==='custom';$('#customDhikrFields').classList.toggle('hidden',!custom);
 $('#dhikrTarget').value=tasbihState[key]?.target|| (custom?100:dhikrOptions[key].target);
 renderTasbih();
}
$('#dhikrSelect').addEventListener('change',()=>selectDhikr($('#dhikrSelect').value));
$('#customDhikrText').addEventListener('input',renderTasbih);
$('#dhikrTarget').addEventListener('change',()=>{
 const target=currentTarget();$('#dhikrTarget').value=target;
 tasbihState[activeDhikr]={...(tasbihState[activeDhikr]||{}),target};saveTasbih();renderTasbih();
});
$('.target-presets button').forEach(b=>b.addEventListener('click',()=>{
 $('#dhikrTarget').value=b.dataset.target;
 tasbihState[activeDhikr]={...(tasbihState[activeDhikr]||{}),target:Number(b.dataset.target)};
 saveTasbih();renderTasbih();
}));
$('#countBtn').onclick=()=>{
 const target=currentTarget(),state=tasbihState[activeDhikr]||{count:0,target};
 if(Number(state.count||0)>=target){state.count=0}else{state.count=Number(state.count||0)+1}
 state.target=target;tasbihState[activeDhikr]=state;saveTasbih();renderTasbih();
 if(navigator.vibrate)navigator.vibrate(25);
};
$('#resetBtn').onclick=()=>{
 if(!confirm('هل تريد إعادة عداد هذا الذكر إلى الصفر؟'))return;
 tasbihState[activeDhikr]={count:0,target:currentTarget()};saveTasbih();renderTasbih();
};
selectDhikr(activeDhikr);
$('#themeBtn').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('theme',document.body.classList.contains('dark')?'dark':'light');$('#themeBtn').textContent=document.body.classList.contains('dark')?'☀':'☾'};
if(localStorage.getItem('theme')==='dark'){$('body').classList.add('dark');$('#themeBtn').textContent='☀'}
function fmt(t){return String(t||'--:--').replace(/\s*\([^)]*\)/g,'')}
async function fetchJSON(url){const r=await fetch(url,{headers:{Accept:'application/json'}});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(j.code&&j.code!==200)throw new Error(j.status||'API error');return j}
function saveApiCache(key,data){try{const old=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}');old[key]={savedAt:Date.now(),data};localStorage.setItem(CACHE_KEY,JSON.stringify(old))}catch(e){}}
function readApiCache(key,maxAge=7*864e5){try{const item=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}')[key];return item&&Date.now()-item.savedAt<maxAge?item.data:null}catch(e){return null}}
async function loadPrayer(){
 $('#prayerGrid').innerHTML='<div class="loading">يتم تحميل المواقيت…</div>';
 const cacheKey='prayer-'+coords.lat.toFixed(3)+'-'+coords.lon.toFixed(3)+'-m'+calcMethod+'-'+new Date().toDateString();
 try{
 const j=await fetchJSON('https://api.aladhan.com/v1/timings?latitude='+encodeURIComponent(coords.lat)+'&longitude='+encodeURIComponent(coords.lon)+'&method='+calcMethod);
 if(!j.data?.timings||!j.data?.date?.hijri)throw new Error('بيانات المواقيت غير مكتملة');
 saveApiCache(cacheKey,j.data);renderPrayer(j.data);
 }catch(e){const cached=readApiCache(cacheKey);if(cached){renderPrayer(cached);$('#prayerHint').textContent='تعذّر الاتصال؛ نعرض آخر مواقيت محفوظة.'}else{$('#prayerGrid').innerHTML='<div class="loading">تعذّر تحميل المواقيت. تحقق من الإنترنت أو حدّث الموقع.</div>';$('#nextCountdown').textContent='المواقيت غير متاحة حالياً';$('#homeNextCountdown').textContent='المواقيت غير متاحة حالياً'}}
}
function renderPrayer(data){
 prayerTimes=data.timings;const d=data.date.hijri;$('#hijriDate').textContent=d.day+' '+d.month.ar+' '+d.year+' هـ';$('#gregDate').textContent=data.date.readable;
 $('#prayerGrid').innerHTML=['Fajr','Dhuhr','Asr','Maghrib','Isha'].map(k=>'<div class="prayer-tile"><span>'+prayerNames[k]+'</span><b>'+fmt(prayerTimes[k])+'</b></div>').join('');
 $('#locationName').textContent=usingDefaultLocation?'أم درمان، السودان (افتراضي)':'موقعك الحالي';updateNext();
 if(nextPrayerTimer)clearInterval(nextPrayerTimer);nextPrayerTimer=setInterval(updateNext,30000);
}
function updateNext(){if(!prayerTimes.Fajr)return;const now=new Date(),keys=['Fajr','Dhuhr','Asr','Maghrib','Isha'];let next=null,when=null;for(const k of keys){const [h,m]=fmt(prayerTimes[k]).split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);if(d>now){next=k;when=d;break}}
 if(!next){next='Fajr';when=new Date();when.setDate(when.getDate()+1);const [h,m]=fmt(prayerTimes.Fajr).split(':').map(Number);when.setHours(h,m,0,0)}
 const ms=Math.max(0,when-now),hh=Math.floor(ms/36e5),mm=Math.floor(ms%36e5/6e4),label='متبقي '+hh+' ساعة و'+mm+' دقيقة';
 $('#nextName').textContent=prayerNames[next];$('#nextCountdown').textContent=label;$('#homeNextName').textContent=prayerNames[next];$('#homeNextCountdown').textContent=label;
}
function useDefault(){coords={...DEFAULT_COORDS};usingDefaultLocation=true;loadPrayer();calcQibla()}
function requestLocation(onSuccess){if(!navigator.geolocation){$('#locationName').textContent='الموقع غير مدعوم؛ أم درمان مستخدمة';return}navigator.geolocation.getCurrentPosition(p=>{coords={lat:p.coords.latitude,lon:p.coords.longitude};usingDefaultLocation=false;onSuccess()},()=>{$('#locationName').textContent='تعذّر تحديد الموقع؛ أم درمان مستخدمة';useDefault()}, {enableHighAccuracy:true,timeout:12000,maximumAge:300000})}
$('#refreshPrayer').onclick=()=>requestLocation(()=>{loadPrayer();calcQibla()});
$('#useDefaultLocation').onclick=useDefault;
$('#calcMethod').value=String(calcMethod);
$('#calcMethod').addEventListener('change',()=>{calcMethod=Number($('#calcMethod').value);localStorage.setItem('prayerMethod',String(calcMethod));loadPrayer()});
async function loadSurahs(){const cached=readApiCache('surahs',30*864e5);if(cached)renderSurahs(cached);try{const j=await fetchJSON('https://api.alquran.cloud/v1/surah');if(!Array.isArray(j.data))throw new Error('invalid surahs');saveApiCache('surahs',j.data);renderSurahs(j.data)}catch(e){if(!cached)$('#surahList').innerHTML='<p class="hint">تعذّر تحميل السور. اتصل بالإنترنت ثم أعد المحاولة.</p>'}}
function renderSurahs(data){
 $('#surahList').innerHTML=data.map(s=>'<button class="surah" data-surah="'+s.number+'"><span class="surah-num">'+String(s.number).padStart(3,'0')+'</span><span class="surah-info"><b>'+s.name+'</b><small>'+s.revelationType+' · '+s.numberOfAyahs+' آية</small></span><span class="surah-open">‹</span></button>').join('');
 $$('.surah').forEach(b=>b.onclick=()=>openSurah(Number(b.dataset.surah)));
}
$('#surahSearch').addEventListener('input',()=>{
 const term=$('#surahSearch').value.trim().toLocaleLowerCase('ar');
 $$('.surah').forEach(b=>b.hidden=!b.querySelector('.surah-info b').textContent.toLocaleLowerCase('ar').includes(term));
});
async function openSurah(n){
 $('#quranBrowse').classList.add('hidden');$('#reader').classList.remove('hidden');
 $('#readerTitle').textContent='جاري التحميل…';$('#readerMeta').textContent='';$('#ayahs').innerHTML='<div class="loading">جاري تحميل الآيات…</div>';
 const key='surah-'+n,cached=readApiCache(key,30*864e5);
 if(cached)renderSurah(cached);
 try{const j=await fetchJSON('https://api.alquran.cloud/v1/surah/'+n);if(!j.data?.ayahs)throw new Error('invalid surah');saveApiCache(key,j.data);renderSurah(j.data)}
 catch(e){if(!cached)$('#ayahs').textContent='تعذّر تحميل السورة. تحقق من الإنترنت.'}
}
function renderSurah(data){
 $('#readerTitle').textContent=data.name;$('#readerMeta').textContent=(data.revelationType==='Meccan'?'مكية':'مدنية')+' · '+data.numberOfAyahs+' آية';
 $('#ayahs').innerHTML=data.ayahs.map(a=>'<span class="ayah">'+a.text+' <span class="ayah-num">۞ '+a.numberInSurah+'</span></span>').join(' ');
 localStorage.setItem('lastSurah',data.number);
}
$('#closeReader').onclick=()=>{$('#reader').classList.add('hidden');$('#quranBrowse').classList.remove('hidden')};
function calcQibla(){const lat=coords.lat*Math.PI/180,lon=coords.lon*Math.PI/180,kLat=21.4225*Math.PI/180,kLon=39.8262*Math.PI/180;const y=Math.sin(kLon-lon),x=Math.cos(lat)*Math.tan(kLat)-Math.sin(lat)*Math.cos(kLon-lon);qibla=(Math.atan2(y,x)*180/Math.PI+360)%360;$('#qiblaDegree').textContent=Math.round(qibla)+'° من الشمال';$('#qiblaStatus').textContent=usingDefaultLocation?'الاتجاه محسوب من مركز أم درمان تقريبياً. حدّث الموقع لنتيجة أدق.':'الاتجاه محسوب من موقعك الحالي؛ السهم لا يستخدم بوصلة الهاتف.';$('#needle').style.transform='rotate('+qibla+'deg)'}
$('#findQibla').onclick=()=>requestLocation(()=>{calcQibla();$('#qiblaStatus').textContent='تم تحديث الاتجاه من موقعك. السهم محسوب نسبةً للشمال الجغرافي.'});
$('#themeBtn').setAttribute('type','button');
const hash=location.hash.replace('#','');if(['home','prayer','quran','adhkar','tasbih','qibla'].includes(hash))showPage(hash);
$('#todayLabel').textContent=new Intl.DateTimeFormat('ar',{weekday:'long',day:'numeric',month:'short'}).format(new Date());
useDefault();loadSurahs();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(err=>console.warn('SW registration failed',err)));