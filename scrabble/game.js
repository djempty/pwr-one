const $=id=>document.getElementById(id), D=document.querySelector('dialog'), cells=Array.from({length:225},(_,i)=>i)
let words,prefix,ac,sel=-1,t={},data={past:[],mute:false},g
try{data=JSON.parse(localStorage.club3)||data}catch{}
function save(){try{localStorage.club3=JSON.stringify(data)}catch{$('msg').textContent='Storage unavailable · session only'}}
function tone(h=380){
 if(data.mute)return
 try{ac??=new AudioContext();ac.resume();let o=ac.createOscillator(),v=ac.createGain();o.frequency.value=h;o.connect(v).connect(ac.destination);v.gain.value=.065;v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);o.start();o.stop(ac.currentTime+.16)}catch{}
}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const pool=[9,2,2,4,12,2,3,2,9,1,1,4,2,6,8,2,1,6,4,6,4,2,2,1,2,1].map((n,i)=>alphabet[i].repeat(n)).join('')+'??'
// Lowercase board letters are assigned blanks. Racks and bag use ?.
const physical=a=>/[a-z]/.test(a)?'?':a
let assigned={}
function shuffle(s){
 let a=[...s]
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a.join('')
}
function fill(s=''){
 let take=7-s.length
 let out=s+g.bag.slice(0,take)
 g.bag=g.bag.slice(take)
 return out
}
function exchange(r){
 if(g.bag.length<r.length||!r.length)return r
 let next=fill()
 g.bag=shuffle(g.bag+r)
 return next
}
function canSwap(r){return r.length>0&&g.bag.length>=r.length}
let ivyTimer
function start(level){
 let b=Array(225).fill('')
 data.game=g={starter:Math.random()<.5?'Paul':'Ivy',b,bag:shuffle(pool),level,p:0,c:0,log:[],turn:1}
 g.r=fill();g.bot=fill()
 D.close();reset();advance()
}
function reset(){assigned={};sel=-1;t={}}
function step(i,d){let j=i+d;return i<0||j<0||j>=225||Math.abs(d)==1&&Math.floor(i/15)!=Math.floor(j/15)?-1:j}
const names={DL:'Double letter score',TL:'Triple letter score',DW:'Double word score',TW:'Triple word score'}
const points=a=>physical(a)=="?"?0:[1,3,3,2,1,4,2,4,1,8,5,1,3,1,1,3,10,1,1,1,1,4,4,8,4,10][a.charCodeAt(0)-65]
function bonus(i){
 let x=Math.abs(i%15-7),y=Math.abs(Math.floor(i/15)-7)
 if(x<y)[x,y]=[y,x]
 if(x==7&&(y==7||!y))return 'TW'
 if(x==y&&(x>=3||!x))return 'DW'
 if((x==6&&(y==6||y==2))||(x==2&&y==2))return 'TL'
 if(x==7&&y==4||x==5&&y==1||x==4&&(y==4||!y)||x==1&&y==1)return 'DL'
 return ''
}
function line(b,i,d){
 while(b[step(i,-d)])i=step(i,-d)
 let w='',ids=[]
 while(b[i]){ids.push(i);w+=b[i].toUpperCase();i=step(i,d)}
 return {w,ids}
}
function check(b,ids){
 if(!ids.length)return 'Choose a tile, then tap a square.'
 let d=ids.every(i=>i%15==ids[0]%15)?15:1
 let main=line(b,ids[0],d)
 if(ids.some(i=>!main.ids.includes(i)))return 'One straight line, with no gaps.'
 let lines=[main,...ids.map(i=>line(b,i,16-d))].filter(l=>l.ids.length>1)
 if(!g.b.some(Boolean)){
  if(ids.length<2||!ids.includes(112))return 'Cover ★ with at least two letters.'
 }else if(!lines.some(l=>l.ids.some(i=>g.b[i])))return 'Touch an existing letter.'
 let bad=lines.find(l=>!words.has(l.w))
 if(bad)return bad.w+' isn’t in the club list.'
 let n=ids.length===7?50:0
 for(let l of lines){
  let total=0,mult=1
  for(let i of l.ids){
   let k=ids.includes(i)?bonus(i):''
   total+=points(b[i])*(k=='DL'?2:k=='TL'?3:1)
   mult*=k=='DW'?2:k=='TW'?3:1
  }
  n+=total*mult
 }
 return {w:lines.map(l=>l.w).join(' · '),n}
}
// Grow dictionary prefixes, pruning illegal perpendicular words immediately.
function search(r,level){
 let b=g.b.slice(),best=null,rank=-1,ids=[]
 const empty=!b.some(Boolean)
 const anchors=cells.map(i=>empty?i===112:[1,-1,15,-15].some(d=>b[step(i,d)]))
 for(let d of [1,15])for(let i of cells){
  if(b[step(i,-d)])continue
  let k=i,room=r.length
  while(k>=0&&!anchors[k]&&room){if(!b[k])room--;k=step(k,d)}
  if(k<0||!room)continue
  function grow(j,w,left,touch){
   if(touch&&ids.length&&!b[j]&&words.has(w)){
    let m=check(b,ids)
    let v=level=='Expert'?m.n:Math.random()*(level=='Easy'?1:m.n**2)
    if(m.n!=null&&v>rank&&!m.w.split(" · ").some(w=>g.rejected?.includes(w))){rank=v;best={...m,b:b.slice(),left,ids:ids.slice()}}
   }
   if(j<0||!prefix.has(w))return
   let next=step(j,d)
   if(b[j])return grow(next,w+b[j].toUpperCase(),left,true)
   for(let token of new Set(left))for(let a of token=='?'?alphabet:token){
    if(!prefix.has(w+a)&&!words.has(w+a))continue
    b[j]=token=="?"?a.toLowerCase():a
    let cross=line(b,j,16-d).w
    if(cross.length==1||words.has(cross)){
     ids.push(j);grow(next,w+a,left.replace(token,''),touch||j===112||cross.length>1);ids.pop()
    }
    b[j]=''
   }
  }
  grow(i,'',r,false)
 }
 return best
}
function tile(a,cls,fn,label){
 let e=document.createElement('button');e.className=cls;e.textContent=a;e.onclick=fn;e.ariaLabel=label||a
 if(/^[A-Za-z?]$/.test(a)&&!cls.includes('choice')){
  if(physical(a)=='?'){
   e.classList.add('blank')
   e.textContent=a=='?'?'◇':a.toUpperCase()
   e.ariaLabel=a=='?'?'Blank':e.ariaLabel.toUpperCase()+' blank'
  }
  e.dataset.points=points(a)
  e.ariaLabel+=' · '+points(a)+(points(a)==1?' point':' points')
 }
 return e
}
function preview(){
 let b=g.b.slice(),ids=Object.keys(t).map(Number)
 for(let i of ids)b[i]=assigned[i]||g.r[t[i]]
 return {b,ids,m:check(b,ids)}
}
function render(note){
 cancelDrag()
 save()
 let {b,ids,m}=preview(),busy=g.wait||g.end
 $('p').textContent=g.p;$('c').textContent=g.c
 $('round').innerHTML=g.end?'Final':(g.wait?'Ivy’s':'Your')+' turn<br>'+g.bag.length+' in bag'
 $('board').replaceChildren(...cells.map(i=>{
 let k=bonus(i),a=b[i]||(i===112?'★':k)
 return tile(a,b[i]?'tile '+(i in t||g.last?.includes(i)?'fresh':''):k,()=>{
 if(busy)return
 if(i in t){sel=t[i];delete t[i];delete assigned[i]}
 else if(!b[i]&&sel>=0){if(g.r[sel]=='?'){
   show('Blank tile','Choose a letter · 0 points<div class="letters"></div>')
   for(let a of alphabet)D.querySelector('.letters').append(tile(a,'choice',()=>{
    assigned[i]=a.toLowerCase();t[i]=sel;sel=-1;D.close();tone();render()
   }))
   return
  }
  t[i]=sel;sel=-1}
 else return
 tone();render()
 },String.fromCharCode(65+i%15)+(1+Math.floor(i/15))+' '+(b[i]||names[k]||'empty'))
 }))
 $('rack').replaceChildren(...[...g.r].map((a,i)=>tile(a,Object.values(t).includes(i)?'used':sel==i?'selected':'',()=>{
 if(busy)return
 for(let j in t)if(t[j]==i){delete t[j];delete assigned[j]}
 sel=sel==i?-1:i;tone(510);render()
 })))
 $('msg').textContent=note||(g.end?result():g.wait?(g.log.length?'Ivy is thinking…':'Ivy goes first…'):sel>=0?'Tap a square for '+(g.r[sel]=='?'?'your blank':g.r[sel]):ids.length?m.n!=null?m.w+'  +'+m.n:m:g.log.length?(g.log.length===1?'Ivy opened: ':'Ivy: ')+g.log.at(-1):'Paul starts · Cover ★ with 2+ tiles.')
 if(!note&&!busy&&sel<0){
  if(ids.length&&m.n!=null) $('msg').innerHTML=linkedMove(m.w+' +'+m.n)
  else if(!ids.length&&g.log.length) $('msg').innerHTML='<span>'+(g.log.length===1?'Ivy opened: ':'Ivy: ')+linkedMove(g.log.at(-1))+'</span>'
 }
 if(!note&&available()){
  const msg=$('msg')
  msg.innerHTML=(g.end?'<strong>'+result()+'</strong>':'')+'<div class="ivyMove"><span>Ivy: '+linkedMove(g.log.at(-1))+'</span></div>'
  msg.lastChild.append(challengeButton())
 }
 $('play').textContent=g.end?'New game':g.wait?'…':m.n!=null?'Play +'+m.n:ids.length?'Check':g.bag.length?'Swap':'Pass'
 $('sound').innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2"><path d="M2 9H6L12 4V20L6 15H2Z '+(data.mute?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 4Q26 12 19 20')+'"/></svg>'
}
function result(){
 let diff=g.p-g.c||g.before?.[0]-g.before?.[1]||0
 return !diff?'Honours even!':diff>0?'Paul wins!':'Ivy wins!'
}
function submit(swap=null){
 let {m,b}=preview()
 if(!swap&&m.n==null)return render(m)
 delete g.challenge
 if(!swap){g.b=b;g.p+=m.n}
 g.log.push(swap?(swap.size?'Swapped':'Passed'):m.w+' +'+m.n)
 if(swap){
  let out=[...g.r].filter((_,i)=>swap.has(i)).join('')
  g.r=fill([...g.r].filter((_,i)=>!swap.has(i)).join(''))
  if(out)g.bag=shuffle(g.bag+out)
 }else g.r=fill([...g.r].filter((_,i)=>!Object.values(t).includes(i)).join(''))
 reset();g.last=[];D.close();tone(720);advance()
}
function reply(){
 if(!g.wait)return
 let move=search(g.bot,g.level)
 delete g.challenge
 if(move)g.challenge={version:1,before:structuredClone(g),past:data.past.slice()}
 if(move){g.b=move.b;g.last=move.ids;g.c+=move.n}
 g.bot=move?fill(move.left):exchange(g.bot);g.log.push(move?move.w+' +'+move.n:canSwap(g.bot)?'Swapped':'Passed')
 tone(290);advance(g.challenge)
}
function player(i){return (i%2===0)===(g.starter==='Ivy')?'Ivy':'Paul'}
function advance(fresh){
 clearTimeout(ivyTimer)
 const n=g.log.length
 g.turn=1+Math.floor(n/2)
 const stalled=n>=6&&g.log.slice(-6).every(x=>x==='Passed'||x==='Swapped')
 const done=stalled||(!g.bag.length&&(!g.r||!g.bot))
 g.wait=!done&&player(n)==='Ivy'
 if(done&&!g.end){
 const sum=r=>[...r].reduce((n,a)=>n+points(a),0)
 let p=sum(g.r),c=sum(g.bot)
 g.before=[g.p,g.c]
 g.p+=(!g.r?c:0)-p;g.c+=(!g.bot?p:0)-c
 g.summary=(stalled?'Stalled':'Played out')+' · Before adjustment: '+g.before.join(' – ')+'<br>Unplayed: Paul '+p+' · Ivy '+c
 g.end=true;data.past.unshift(new Date().toLocaleDateString()+' · '+g.level+' · '+g.p+' – '+g.c)
 show(result(),'Paul '+g.p+' · Ivy '+g.c+'<p>'+player(n-1)+': '+linkedMove(g.log.at(-1))+'</p>'+g.summary,{'New game':choose})
 }
 if(fresh&&fresh===g.challenge)fresh.after=position(g)
 if(done&&available()&&D.open)D.querySelector('article').prepend(challengeButton())
 render()
 if(g.wait)ivyTimer=setTimeout(reply,550)
}
function show(title,html,buttons={}){
 let a=document.querySelector('article');a.innerHTML='<h2>'+title+'</h2>'+html
 for(let [label,fn] of Object.entries(buttons))a.append(tile(label,'',fn))
 D.showModal()
}
function choose(){show('New game',g.end?'Choose Ivy’s level.':'Choosing a level replaces this match.',Object.fromEntries(['Easy','Club','Expert'].map(l=>[l,()=>start(l)])))}
function historyView(){show('Scorebook','<b>Paul vs Ivy · '+g.level+'</b><p>'+g.log.map((l,i)=>player(i)+' · '+linkedMove(l)).join('<br>')+'</p>'+(g.summary||'')+'<p><b>Finished matches · Paul – Ivy</b><p>'+(data.past.join('<br>')||'No results yet.')+'</p>')}
$('close').onclick=()=>D.close()
$('history').onclick=historyView
$('menu').onclick=()=>show('Paul’s Word Club','Opponent: Ivy · '+g.level,{'Resume board':()=>D.close(),'New game':choose,Scorebook:historyView,Hint:()=>{
 if(g.wait||g.end)return D.close()
 let m=search(g.r,'Expert');reset()
 if(m)for(let i of m.ids){
 if(physical(m.b[i])=="?")assigned[i]=m.b[i]
 t[i]=[...g.r].findIndex((a,j)=>a==physical(m.b[i])&&!Object.values(t).includes(j))}
 D.close();render(m?null:'No play found. '+$('play').textContent+' this turn.')
}})
$('help').onclick=()=>show('How to play','A coin flip picks who starts. Cover the pink ★ (double word) with at least two letters. Drag letters along your tray to rearrange them. Tap a letter, then a square. Tap a placed letter to lift it or Recall to clear your draft.<p>Build across or down in one unbroken line touching old letters. Every new word must be listed, including side words.</p><b>DL</b> Double letter score · <b>TL</b> Triple letter score<br><b>DW</b> Double word score · <b>TW</b> Triple word score<p>Add tile values for each word, including side words. Only new tiles activate bonuses, in every word they form. Apply letter bonuses first, then multiply the word by each word bonus.</p><p>100 tiles: 98 letters and two blanks. Each player draws seven. Tap ◇ and a square to choose a letter. Blue blanks always score zero. Shuffle freely. Play seven tiles for 50 extra points. Instead of playing, pass or exchange up to the bag count. Six consecutive passes or exchanges end a stalled game. Otherwise play until the bag and one rack are empty.</p><p>Subtract each rack’s value. Whoever went out also collects the other rack’s value. Ties go to the higher pre-adjustment score. Find a hint or change difficulty with ☰. Turns save locally.</p>Challenge Ivy’s latest play before taking your turn. Recall any draft first. Check the disputed word manually, then reject it to undo the whole move and have Ivy try again.<p>English list: an-array-of-english-words (Letterpress), 2–11 letters. Excludes VAE and SED. Word links open Merriam-Webster’s Scrabble Finder; this local list is not the official dictionary and can differ. <a href="license.txt">MIT license</a>')
$('sound').onclick=()=>{data.mute=!data.mute;tone();render()}
$('undo').onclick=()=>{reset();render()}
$('shuffle').onclick=()=>{
 if(g.wait||g.end)return
 reset();g.r=shuffle(g.r);tone();render()
}
function swapMenu(){
 let chosen=new Set()
 show('Exchange or pass',g.bag.length+' in bag · Uses your turn.<div class="exchange"></div>',{'Exchange':()=>submit(chosen),'Pass':()=>submit(new Set())})
 const confirm=D.querySelector('article > button')
 confirm.disabled=true
 for(let [i,a] of [...g.r].entries()){
  const e=tile(a=='?'?'◇':a,'choice',()=>{
   if(chosen.has(i))chosen.delete(i)
   else if(chosen.size<g.bag.length)chosen.add(i)
   e.classList.toggle('picked',chosen.has(i));confirm.disabled=!chosen.size
  })
  D.querySelector('.exchange').append(e)
 }
}
$('play').onclick=()=>g.end?choose():g.wait?null:Object.keys(t).length?submit():swapMenu()
fetch('words.txt',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.text()}).then(s=>{
 words=new Set(s.trim().split(/\s+/))
 // Verified Finder exceptions to the bundled Letterpress list.
 words.delete('SED');words.delete('VAE')
 if(!words.has('CLUB')||!words.has('TE')||[...words].some(w=>!/^[A-Z]{2,15}$/.test(w)))throw Error()
 prefix=new Set(['']);for(let w of words)for(let i=1;i<w.length;i++)prefix.add(w.slice(0,i))
 if(!Array.isArray(data?.past))data={past:[],mute:false}
 if(data.game&&(typeof data.game.bag!='string'||data.game.b?.length!==225)){data.legacyGame=data.game;delete data.game}
 if(data.game){g=data.game;g.starter??='Paul';advance()}else start('Club')
}).catch(()=>{$('msg').textContent='Could not open game. Reload to retry.'})

// One checkpoint per Ivy play. Rack order can change without ending a turn.
function position(game){
 const {challenge,r,...state}=game
 return JSON.stringify([state,[...r].sort().join(''),data.past])
}
function available(){
 const x=g.challenge
 return x?.version===1&&!g.wait&&player(g.log.length-1)==='Ivy'&&
  x.after===position(g)&&x.before?.wait&&x.before.log?.length===g.log.length-1&&
  Array.isArray(x.before.b)&&x.before.b.length===225&&typeof x.before.bot==="string"&&typeof x.before.bag==="string"&&typeof x.before.r==="string"&&/^([A-Z]+ · )*[A-Z]+ \+\d+$/.test(g.log.at(-1))&&Array.isArray(x.past)&&!Object.keys(t).length&&sel<0
}
function challengeButton(){
 const button=document.createElement('button')
 button.className='challenge'
 button.textContent='Challenge'
 button.onclick=dispute
 return button
}
function dispute(){
 if(!available())return
 const x=g.challenge
 const choices=[...new Set(g.log.at(-1).split(' +')[0].split(' · '))]
 show('Challenge Ivy','Choose the word you dispute. Check it yourself in Merriam-Webster’s Scrabble Finder.')
 const article=D.querySelector('article')
 for(const word of choices){
  const pick=document.createElement('button')
  pick.textContent=word
  pick.onclick=()=>{
   show('Check '+word,'<p><a target="_blank" rel="noopener noreferrer" href="https://scrabble.merriam.com/finder/'+word.toLowerCase()+'">Open '+word+' in Scrabble Finder ↗</a></p>No automatic check. If the word is not playable, undo Ivy’s entire move ('+linkedMove(g.log.at(-1))+'). Ivy will try again without '+word+' for the rest of this match.',{
    'Cancel':()=>D.close(),
    ['Reject '+word+' & replay']:()=>{
     if(!D.open||g.challenge!==x||!available())return
     data.game=g=x.before
     data.past=x.past
     g.rejected=[...(g.rejected||[]),word]
     reset();D.close();advance()
    }
   })
   article.querySelector('button').className='quiet'
  }
  article.append(pick)
 }
 const cancel=document.createElement('button')
 cancel.className='quiet';cancel.textContent='Cancel';cancel.onclick=()=>D.close()
 article.append(cancel)
}

function linkedMove(entry){
 if(entry==='Passed'||entry==='Swapped')return entry
 if(!/^[A-Z]+(?:\s*·\s*[A-Z]+)*\s+\+\d+$/.test(entry))return 'Unknown move'
 const line=document.createElement('span')
 for(const part of entry.split(/([A-Z]+)/)){
  if(!/^[A-Z]+$/.test(part)){line.append(part);continue}
  const link=document.createElement('a')
  link.textContent=part
  link.href='https://scrabble.merriam.com/finder/'+part.toLowerCase()
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.title='Check '+part+' in the Scrabble Word Finder (new tab)'
  line.append(link)
 }
 return line.outerHTML
}

const rack=$('rack')
let drag
function cancelDrag(){
 if(!drag)return
 rack.classList.remove('sorting')
 for(const button of drag.tiles){
  button.style.removeProperty('translate')
  button.classList.remove('lifted')
 }
 drag=null
}
rack.onpointerdown=e=>{
 const button=e.target.closest('button')
 if(!button||drag||!e.isPrimary||e.button!==0||g.wait||g.end||button.matches('.used'))return
 const tiles=[...rack.children],from=tiles.indexOf(button)
 if(tiles.length<2)return
 button.setPointerCapture(e.pointerId)
 drag={tiles,from,to:from,x:e.clientX,id:e.pointerId,step:tiles[1].offsetLeft-tiles[0].offsetLeft}
}
rack.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {tiles,from,x,step}=drag,dx=e.clientX-x
 if(!drag.active&&Math.abs(dx)<7)return
 drag.active=true
 rack.classList.add('sorting')
 const to=drag.to=Math.max(0,Math.min(tiles.length-1,from+Math.round(dx/step)))
 tiles.forEach((button,i)=>{
  const shift=i>from&&i<=to?-step:i<from&&i>=to?step:0
  button.classList.toggle('lifted',i===from)
  if(i!==from)button.style.translate=shift+'px'
 })
 rack.style.setProperty('--slot',tiles[to].offsetLeft+'px')
 tiles[from].style.translate=Math.max(-from*step,Math.min(dx,(tiles.length-1-from)*step))+'px -22px'
}
rack.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {from,to,tiles,active}=drag
 cancelDrag()
 if(!active)return
 // Map indices, not letters: identical tiles can have different assignments.
 const order=tiles.map((_,i)=>i)
 order.splice(to,0,...order.splice(from,1))
 g.r=order.map(i=>g.r[i]).join('')
 sel=order.indexOf(sel)
 for(const cell in t)t[cell]=order.indexOf(t[cell])
 // Replace the captured button before its synthetic click can select it.
 render()
}
rack.onlostpointercapture=rack.onpointercancel=e=>{
 if(drag?.id===e.pointerId)cancelDrag()
}
