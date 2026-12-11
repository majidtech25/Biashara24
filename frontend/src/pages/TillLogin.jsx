import {useEffect,useState} from 'react';
import {Link,Navigate} from 'react-router-dom';
import {Delete,LoaderCircle} from 'lucide-react';
import {useAuth} from '../auth/AuthContext';
import {SessionGate,homeFor} from './PublicPages';
import './till-login.css';

/** The till's PIN pad, like the old till: tap your PIN, then ENTER. */
export default function TillLogin(){
 const auth=useAuth();
 const [pin,setPin]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const press=d=>{if(!busy&&pin.length<6){setPin(p=>p+d);setError('')}};
 async function enter(){
  if(busy)return;
  if(pin.length<4){setError('Enter your 4 to 6 digit PIN.');return}
  setBusy(true);setError('');
  try{await auth.pinLogin(pin)}
  catch(e){setPin('');setError(e.status===401?'Wrong PIN. Try again.':e.status===429?'Too many wrong PINs. Wait a few minutes, then try again.':e instanceof TypeError?'We couldn’t reach the server. Check the connection.':e.message||'Unable to sign in.')}
  finally{setBusy(false)}
 }
 useEffect(()=>{
  const key=e=>{if(/^[0-9]$/.test(e.key))press(e.key);else if(e.key==='Enter')enter();else if(e.key==='Backspace')setPin(p=>p.slice(0,-1));else if(e.key==='Escape')setPin('')};
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 if(auth.status==='checking'||auth.status==='unavailable')return <SessionGate/>;
 if(auth.user)return <Navigate to={auth.user.role==='waiter'?'/waiter/till':homeFor(auth.user)} replace/>;
 return <div className="pin-page">
  <main className="pin-pad" aria-label="Till sign-in">
   <h1>Enter your PIN</h1>
   <output className="pin-dots" aria-label={'PIN, '+pin.length+' digits entered'}>{Array.from({length:Math.max(4,pin.length)},(_,i)=><span key={i} className={i<pin.length?'filled':''}/>)}</output>
   {error&&<p role="alert" className="pin-error">{error}</p>}
   <div className="pin-keys">
    <Link className="pin-side" to="/login?staff">Exit</Link>
    <div className="pin-digits">{['1','2','3','4','5','6','7','8','9','0'].map(d=><button type="button" key={d} disabled={busy} onClick={()=>press(d)}>{d}</button>)}</div>
    <button type="button" className="pin-side" disabled={busy} onClick={()=>{setPin('');setError('')}}>Cancel</button>
   </div>
   <div className="pin-bottom">
    <button type="button" className="pin-back" aria-label="Delete last digit" disabled={busy||!pin} onClick={()=>setPin(p=>p.slice(0,-1))}><Delete/></button>
    <button type="button" className="pin-enter" disabled={busy} onClick={enter}>{busy?<><LoaderCircle className="spin"/>Checking…</>:'ENTER'}</button>
   </div>
   <p className="pin-help">Managers and other staff: <Link to="/login?staff">sign in with email</Link>.</p>
  </main>
  <footer className="pin-brand">Biashara<span>360</span> POS</footer>
 </div>;
}
