const $=id=>document.getElementById(id), D=document.querySelector('dialog'), cells=Array.from({length:121},(_,i)=>i)
let words,prefix,ac,sel=-1,t={},data={past:[],mute:false},g
try{data=JSON.parse(localStorage.club3)||data}catch{}
function save(){try{localStorage.club3=JSON.stringify(data)}catch{$('msg').textContent='Storage unavailable · session only'}}
function tone(h=380){
 if(data.mute)return
 try{ac??=new AudioContext();ac.resume();let o=ac.createOscillator(),v=ac.createGain();o.frequency.value=h;o.connect(v).connect(ac.destination);v.gain.value=.065;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);o.start();o.stop(ac.currentTime+.16)}catch{}
}
const pick=s=>s[Math.floor(Math.random()*s.length)], vowels='AEIOU', cons='BBCCDDDFGGHHJKLLLMMMNNNNPPQRRRRSSSSTTTTVWWXYYZ'
function fill(s=''){
 while(s.length<6)s+=pick([...s].filter(x=>vowels.includes(x)).length<2?'AAEEEIIOOU':cons)
 return s
}
function start(level,first=false){
 let b=Array(121).fill('')
 b.splice(58,4,...'CLUB')
 data.game=g={b,r:first?'PLANET':fill(),bot:fill(),level,p:0,c:0,log:[],turn:1}
 D.close();reset();render()
}
function reset(){sel=-1;t={}}
function step(i,d){let j=i+d;return i<0||j<0||j>=121||Math.abs(d)==1&&Math.floor(i/11)!=Math.floor(j/11)?-1:j}
function bonus(i){
 let x=Math.abs(i%11-5),y=Math.abs(Math.floor(i/11)-5)
 return x==5&&y==5||x==2&&y==2?5:x+y==5||x==4&&y==4?3:0
}
function line(b,i,d){
 while(b[step(i,-d)])i=step(i,-d)
 let w='',ids=[]
 while(b[i]){ids.push(i);w+=b[i];i=step(i,d)}
 return {w,ids}
}
function check(b,ids){
 if(!ids.length)return 'Choose a tile, then tap a square.'
 let d=ids.every(i=>i%11==ids[0]%11)?11:1
 let main=line(b,ids[0],d)
 if(ids.some(i=>!main.ids.includes(i)))return 'One straight line, with no gaps.'
 let lines=[main,...ids.map(i=>line(b,i,12-d))].filter(l=>l.ids.length>1)
 if(!lines.some(l=>l.ids.some(i=>g.b[i])))return 'Touch an existing letter.'
 let bad=lines.find(l=>!words.has(l.w))
 if(bad)return bad.w+' isn’t in the club list.'
 return {w:lines.map(l=>l.w).join(' · '),n:lines.reduce((s,l)=>s+l.w.length*2,0)+4*(lines.length-1)+ids.reduce((s,i)=>s+bonus(i),0)}
}
// Grow dictionary prefixes, pruning illegal perpendicular words immediately.
function search(r,level){
 let b=g.b.slice(),best=null,rank=-1,ids=[]
 for(let d of [1,11])for(let i of cells){
  if(b[step(i,-d)])continue
  function grow(j,w,left,touch){
   if(touch&&ids.length&&!b[j]&&words.has(w)){
    let m=check(b,ids)
    let v=level=='Expert'?m.n:Math.random()*(level=='Easy'?1:m.n**2)
    if(m.n&&v>rank){rank=v;best={...m,b:b.slice(),left,ids:ids.slice()}}
   }
   if(j<0||!prefix.has(w))return
   let next=step(j,d)
   if(b[j])return grow(next,w+b[j],left,true)
   for(let a of new Set(left)){
    if(!prefix.has(w+a)&&!words.has(w+a))continue
    b[j]=a
    let cross=line(b,j,12-d).w
    if(cross.length==1||words.has(cross)){
     ids.push(j);grow(next,w+a,left.replace(a,''),touch||cross.length>1);ids.pop()
    }
    b[j]=''
   }
  }
  grow(i,'',r,false)
 }
 return best
}
function tile(a,cls,fn,label){
 let e=document.createElement('button');e.className=cls;e.textContent=a;e.onclick=fn;e.ariaLabel=label||a;return e
}
function preview(){
 let b=g.b.slice(),ids=Object.keys(t).map(Number)
 for(let i of ids)b[i]=g.r[t[i]]
 return {b,ids,m:check(b,ids)}
}
function render(note){
 save()
 let {b,ids,m}=preview(),busy=g.wait||g.end
 $('p').textContent=g.p;$('c').textContent=g.c
 $('round').innerHTML=g.end?'Final':(g.wait?'Ivy’s':'Your')+' turn<br>'+g.turn+' / 10'
 $('board').replaceChildren(...cells.map(i=>{
 let k=bonus(i),a=b[i]||(k==5?'✦':k?'◆':'')
 return tile(a,b[i]?'tile '+(i in t||g.last?.includes(i)?'fresh':''):k==5?'b':k?'a':'',()=>{
 if(busy)return
 if(i in t){sel=t[i];delete t[i]}
 else if(!b[i]&&sel>=0){t[i]=sel;sel=-1}
 else return
 tone();render()
 },String.fromCharCode(65+i%11)+(1+Math.floor(i/11))+' '+(b[i]||'empty +'+k))
 }))
 $('rack').replaceChildren(...[...g.r].map((a,i)=>tile(a,Object.values(t).includes(i)?'used':sel==i?'selected':'',()=>{
 if(busy)return
 for(let j in t)if(t[j]==i)delete t[j]
 sel=sel==i?-1:i;tone(510);render()
 })))
 $('msg').textContent=note||(g.end?result():g.wait?'Ivy is thinking…':sel>=0?'Tap a square for '+g.r[sel]:ids.length?m.n?m.w+'  +'+m.n:m:g.log.length?'Ivy: '+g.log.at(-1):'Tap a tile, then build off CLUB.')
 $('play').textContent=g.end?'New game':g.wait?'…':m.n?'Play +'+m.n:ids.length?'Check':'Swap'
 $('sound').innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M2 9H6L12 4V20L6 15H2Z '+(data.mute?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 4Q26 12 19 20')+'"/></svg>'
}
function result(){return g.p==g.c?'Honours even!':g.p>g.c?'Paul wins!':'Ivy wins!'}
function submit(swap=false){
 let {m,b}=preview()
 if(!swap&&!m.n)return render(m)
 if(!swap){g.b=b;g.p+=m.n}
 g.log.push(swap?'Swapped':m.w+' +'+m.n)
 g.r=fill(swap?'':[...g.r].filter((_,i)=>!Object.values(t).includes(i)).join(''))
 reset();g.wait=true;g.last=[];D.close();tone(720);render();setTimeout(reply,550)
}
function reply(){
 if(!g.wait)return
 let move=search(g.bot,g.level)
 if(move){g.b=move.b;g.last=move.ids;g.c+=move.n}
 g.bot=fill(move?.left);g.log.push(move?move.w+' +'+move.n:'Swapped')
 g.wait=false
 if(g.turn==10){
 g.end=true;data.past.unshift(new Date().toLocaleDateString()+' · '+g.level+' · '+g.p+' – '+g.c)
 show(result(),'Paul '+g.p+' · Ivy '+g.c+'<p>Ivy: '+g.log.at(-1)+'</p>',{'New game':choose})
 }else g.turn++
 tone(290);render()
}
function show(title,html,buttons={}){
 let a=document.querySelector('article');a.innerHTML='<h2>'+title+'</h2>'+html
 for(let [label,fn] of Object.entries(buttons))a.append(tile(label,'',fn))
 D.showModal()
}
function choose(){show('New game',g.end?'Choose Ivy’s level.':'Choosing a level replaces this match.',Object.fromEntries(['Easy','Club','Expert'].map(l=>[l,()=>start(l)])))}
function historyView(){show('Scorebook','<b>Paul vs Ivy · '+g.level+'</b><p>'+g.log.map((l,i)=>(i%2?'Ivy':'Paul')+' · '+l).join('<br>')+'</p><b>Finished matches · Paul – Ivy</b><p>'+(data.past.join('<br>')||'No results yet.')+'</p>')}
$('close').onclick=()=>D.close()
$('history').onclick=historyView
$('menu').onclick=()=>show('Paul’s Word Club','Opponent: Ivy · '+g.level,{'Resume board':()=>D.close(),'New game':choose,Scorebook:historyView,Hint:()=>{
 if(g.wait||g.end)return D.close()
 let m=search(g.r,'Expert');reset()
 if(m)for(let i of m.ids)t[i]=[...g.r].findIndex((a,j)=>a==m.b[i]&&!Object.values(t).includes(j))
 D.close();render(m?null:'No play found. Swap your tiles.')
}})
$('help').onclick=()=>show('How to play','Outscore Ivy in ten turns each. Start from CLUB. Tap a letter, then a square. Tap a placed letter to lift it or Recall to clear your draft.<p>Build across or down in one unbroken line touching old letters. Every new word must be listed, including side words.</p>Earn 2 per letter in each word, even old letters. Each extra word adds 4. Cover ◆ for 3 or ✦ for 5 extra, once per square.<p>Shuffle freely. Swap a whole rack instead of playing. Find a hint or change difficulty with ☰. Turns save locally.</p>English list: an-array-of-english-words (Letterpress), 2–11 letters. Includes uncommon words. <a href="license.txt">MIT license</a>')
$('sound').onclick=()=>{data.mute=!data.mute;tone();render()}
$('undo').onclick=()=>{reset();render()}
$('shuffle').onclick=()=>{
 if(g.wait||g.end)return
 reset();let a=[...g.r];for(let i=5;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 g.r=a.join('');tone();render()
}
$('play').onclick=()=>g.end?choose():g.wait?null:Object.keys(t).length?submit():show('Swap all six?','This uses your turn.',{'Swap rack':()=>submit(true)})
fetch('words.txt').then(r=>r.text()).then(s=>{
 words=new Set(s.trim().split(' '));if(!words.has('CLUB'))throw Error()
 prefix=new Set(['']);for(let w of words)for(let i=1;i<w.length;i++)prefix.add(w.slice(0,i))
 if(data.game){g=data.game;render();if(g.wait)reply()}else start('Club',true)
}).catch(()=>{$('msg').textContent='Could not open game. Reload to retry.'})
