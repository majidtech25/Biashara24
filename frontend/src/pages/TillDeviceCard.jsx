import {useState} from 'react';
import {MonitorSmartphone} from 'lucide-react';
import {isTillDevice,setTillDevice} from '../config/tillDevice';
import './till-device.css';

/** Lets a manager turn the screen they are using into a waiter till (or back). */
export default function TillDeviceCard(){
 const [on,setOn]=useState(isTillDevice);
 const toggle=()=>{setTillDevice(!on);setOn(!on)};
 return <section className="panel till-device-card" aria-labelledby="till-device-title">
  <MonitorSmartphone/>
  <div>
   <h2 id="till-device-title">This device</h2>
   <p>{on?'This device is a waiter till. When nobody is signed in it opens straight to the PIN pad. Managers sign in from the PIN pad with Exit.':'Use this on the restaurant’s till screen. After that, the device opens straight to the PIN pad for waiters. It changes only this device.'}</p>
  </div>
  <button type="button" className={'btn'+(on?'':' primary')} onClick={toggle}>{on?'Stop using as a till':'Use this device as a till'}</button>
 </section>;
}
