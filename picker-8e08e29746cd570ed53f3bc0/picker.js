const host=location.hostname, buttons=[...document.querySelectorAll('button')], result=document.querySelector('output')
document.querySelector('b').textContent=host
const users=buttons.slice(0,2).map((button,i)=>{
 const name=button.firstChild.data.trim()
 return {name,displayName:name,id:new TextEncoder().encode('polarity-picker-v1-'+i)}
})
const fresh=()=>crypto.getRandomValues(new Uint8Array(32))
function lock(flag){buttons.forEach(b=>b.disabled=flag)}
async function run(i){
 lock(true)
 result.textContent='Waiting for your password manager…'
 try{
 const base={challenge:fresh(),timeout:60000}
 if(i<2){
 await navigator.credentials.create({publicKey:{...base,rp:{id:host,name:'Polarity Demo'},user:users[i],pubKeyCredParams:[-7,-257].map(alg=>({type:'public-key',alg})),attestation:'none',authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',requireResidentKey:true,userVerification:'required'}}})
 buttons[i].querySelector('span').textContent='Saved ✓'
 buttons[i].dataset.saved='yes'
 result.textContent='Saved: '+users[i].name
 }else{
 const c=await navigator.credentials.get({publicKey:{...base,rpId:host,userVerification:'required'}})
 const bytes=new Uint8Array(c.response.userHandle)
 const found=users.find(u=>bytes.length===u.id.length&&u.id.every((v,k)=>bytes[k]===v))
 result.textContent=found?'Returned: '+found.name:'Not a recognized demo passkey.'
 }
 }catch{result.textContent='Not completed. Check your provider and try again.'}
 finally{buttons.forEach(b=>b.disabled=!!b.dataset.saved)}
}
if(self===top&&isSecureContext&&window.PublicKeyCredential&&navigator.credentials){
 buttons.forEach((b,i)=>b.onclick=()=>run(i))
 lock(false)
}else result.textContent='Open directly in a passkey browser over HTTPS.'
