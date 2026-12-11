import {useEffect,useState} from 'react';
import {X,ArrowLeft,Printer,FilePlus2,Scissors,Undo2,Search,ArrowRight,ChevronsRight} from 'lucide-react';
import {http} from '../services/http';
import {money} from './LiveUI';
import {useLive} from './live';
import {CustomerBill,usePaybill} from '../components/Paybill';

/*
 * Bill screens that open on top of the waiter till, so a waiter never leaves it:
 * All Bills (open and closed), one bill with its actions, printing, splitting and change requests.
 */

// One date and time format for the whole till: day first, 24-hour clock, Kenya time.
const parse=s=>new Date(s&&(/[Z+]\d*:?\d*$/.test(s)?s:s+'Z'));
export const tillDate=(s=new Date())=>parse(s).toLocaleDateString('en-GB',{timeZone:'Africa/Nairobi'});
const tillTime=s=>parse(s).toLocaleTimeString('en-GB',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit'});
export const opened=s=>tillDate(s)===tillDate()?tillTime(s):tillDate(s)+' '+tillTime(s);
export const place=b=>b.table_number?'Table '+b.table_number:b.order_type==='takeaway'?'Takeaway'+(b.customer?' · '+b.customer:''):'No table';
const STATUS={pending:'Sent',printed:'In kitchen',ready:'Ready',payment_pending:'Waiting for payment',cleared:'Paid',completed:'Paid',cancelled:'Cancelled'};
export const statusLabel=s=>STATUS[s]||s;
const itemCount=b=>(b.items||[]).reduce((n,i)=>n+Math.max(0,i.quantity),0);

export function Sheet({title,onClose,children,wide=false}){
 useEffect(()=>{const key=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[onClose]);
 return <div className="till-sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
  <div className={'till-sheet'+(wide?' wide':'')} role="dialog" aria-modal="true" aria-label={title}>
   <div className="till-sheet-head"><h2>{title}</h2><button type="button" className="btn" aria-label="Close" onClick={onClose}><X/></button></div>
   {children}
  </div>
 </div>;
}

/** A list of bills to choose from, used by Add to Bill, View/Print Bills and Split Bill. */
export function BillList({bills,onPick,disabled=()=>false,note=()=>null}){
 if(!bills.length)return <p>You have no open bills.</p>;
 return <div className="till-bill-list">{bills.map(b=><button type="button" key={b.id} disabled={disabled(b)} onClick={()=>onPick(b)}>
  <strong>{b.order_number}</strong><span>{place(b)}</span><span>{money(b.total)}</span>{note(b)&&<small>{note(b)}</small>}
 </button>)}</div>;
}

/** View All Bills: a full-screen list inside the till, with the open bills and the closed ones. */
export function AllBills({open,onClose,onAddItems,onSplit,onDone}){
 const [tab,setTab]=useState('open'),[search,setSearch]=useState(''),[selected,setSelected]=useState(null);
 const closed=useLive(tab==='closed'?'/api/orders?active=false&sort=newest&limit=100':null);
 const source=tab==='open'?open:closed;
 const rows=(Array.isArray(source.data)?source.data:[]).filter(b=>{
  const q=search.trim().toLowerCase();
  return !q||[b.order_number,place(b),...(b.items||[]).map(i=>i.name)].join(' ').toLowerCase().includes(q);
 });
 useEffect(()=>{const key=e=>{if(e.key==='Escape'&&!selected)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[onClose,selected]);
 return <div className="till-overlay" role="dialog" aria-modal="true" aria-label="All Bills">
  <header className="till-overlay-head">
   <button type="button" className="till-back" onClick={onClose}><ArrowLeft/>Back to Till</button>
   <h2>All Bills</h2>
   <div className="till-tabs" role="tablist" aria-label="Which bills">
    <button type="button" role="tab" aria-selected={tab==='open'} onClick={()=>{setTab('open');setSelected(null)}}>Open{Array.isArray(open.data)?' ('+open.data.length+')':''}</button>
    <button type="button" role="tab" aria-selected={tab==='closed'} onClick={()=>{setTab('closed');setSelected(null)}}>Paid and closed</button>
   </div>
   <label className="till-overlay-search"><Search/><input type="search" aria-label="Find a bill" placeholder="Bill number, table or item" value={search} onChange={e=>setSearch(e.target.value)}/></label>
  </header>
  <div className="till-overlay-body">
   {source.error&&<p role="alert">The bills could not load: {source.error} <button type="button" className="btn" onClick={source.reload}>Retry</button></p>}
   {source.data===null&&!source.error&&<p role="status">Loading bills…</p>}
   {Array.isArray(source.data)&&<table className="till-all-bills">
    <thead><tr><th>Bill #</th><th>Table</th><th>Opened</th><th>Items</th><th>Amount</th><th>Status</th></tr></thead>
    <tbody>{rows.map(b=><tr key={b.id} tabIndex={0} aria-label={'Bill '+b.order_number} onClick={()=>setSelected(b.id)} onKeyDown={e=>{if(e.key==='Enter')setSelected(b.id)}}>
     <td><strong>{b.order_number}</strong></td><td>{place(b)}</td><td>{opened(b.created_at)}</td><td>{itemCount(b)}</td><td>{money(b.total)}</td><td><span className={'till-status-tag s-'+b.status}>{statusLabel(b.status)}</span></td>
    </tr>)}</tbody>
   </table>}
   {Array.isArray(source.data)&&!rows.length&&<p className="till-empty">{search?'No bill matches “'+search+'”.':tab==='open'?'You have no open bills.':'No paid or closed bills yet.'}</p>}
  </div>
  {selected&&<BillDetail id={selected} onClose={()=>setSelected(null)}
   onAddItems={b=>{onAddItems(b);onClose()}} onSplit={b=>{setSelected(null);onSplit(b)}}
   onChanged={text=>{open.reload();if(tab==='closed')closed.reload();setSelected(null);onDone(text)}}/>}
 </div>;
}

/** One bill: its items, and what the waiter can do with it. */
function BillDetail({id,onClose,onAddItems,onSplit,onChanged}){
 const [bill,setBill]=useState(null),[error,setError]=useState(''),[mode,setMode]=useState(null);
 useEffect(()=>{http.get('/api/orders/'+id).then(setBill).catch(e=>setError(e.message))},[id]);
 const title=bill?'Bill '+bill.order_number+' · '+place(bill):'Bill';
 return <Sheet title={title} onClose={onClose} wide>
  {error&&<p role="alert">{error}</p>}
  {!bill&&!error&&<p role="status">Loading the bill…</p>}
  {bill&&mode==='print'&&<PrintOne bill={bill} onBack={()=>setMode(null)}/>}
  {bill&&mode==='change'&&<ChangeRequest bill={bill} onBack={()=>setMode(null)} onDone={onChanged}/>}
  {bill&&!mode&&<>
   <p className="till-detail-meta">Opened {opened(bill.created_at)} · {statusLabel(bill.status)}{bill.customer&&bill.table_number?' · '+bill.customer:''}</p>
   <ul className="till-print-lines">{bill.items.filter(i=>i.quantity>0).map(i=><li key={i.id}><span>{i.quantity} × {i.name}</span><strong>{money(i.subtotal)}</strong></li>)}</ul>
   <p className="till-print-total">Total <strong>{money(bill.total)}</strong></p>
   {bill.change_requests?.length>0&&<div className="till-changes"><h3>Change requests</h3>{bill.change_requests.map(r=><p key={r.id}>{r.kind==='cancel'?'Cancel the bill':'Remove items'}: {r.reason} · <strong>{r.status==='pending'?'Waiting for the manager':r.status==='approved'?'Approved':r.status==='rejected'?'Not approved':r.status}</strong>{r.decision_reason&&' · '+r.decision_reason}</p>)}</div>}
   <div className="till-detail-actions">
    <button type="button" onClick={()=>setMode('print')}><Printer/>Print Bill</button>
    {!bill.locked&&<button type="button" disabled={!!bill.addition_block_reason} onClick={()=>onAddItems(bill)}><FilePlus2/>Add Items</button>}
    {!bill.locked&&<button type="button" onClick={()=>onSplit(bill)}><Scissors/>Split Bill</button>}
    {!bill.locked&&<button type="button" onClick={()=>setMode('change')}><Undo2/>Remove Items / Cancel</button>}
   </div>
   {bill.addition_block_reason&&!bill.locked&&<p className="till-hint">{bill.addition_block_reason}</p>}
  </>}
 </Sheet>;
}

export function PrintBills({bills,onClose}){
 const [bill,setBill]=useState(null),[error,setError]=useState('');
 async function pick(b){setError('');try{setBill(await http.get('/api/orders/'+b.id))}catch(e){setError(e.message)}}
 return <Sheet title={bill?'Bill '+bill.order_number:'View/Print Bills'} onClose={onClose}>
  {bill?<PrintOne bill={bill} onBack={()=>setBill(null)}/>:<BillList bills={bills} onPick={pick}/>}
  {error&&<p role="alert">{error}</p>}
 </Sheet>;
}
function PrintOne({bill,onBack}){
 const {details}=usePaybill({order_id:bill.id});
 return <div className="till-print">
  <ul className="till-print-lines">{bill.items.filter(i=>i.quantity>0).map(i=><li key={i.id}><span>{i.quantity} × {i.name}</span><strong>{money(i.subtotal)}</strong></li>)}</ul>
  <p className="till-print-total">Total <strong>{money(bill.total)}</strong></p>
  {details?.paybill&&<p>Paybill {details.paybill} · Account {details.account}</p>}
  <div className="till-print-actions"><button type="button" className="btn" onClick={onBack}>Back</button><CustomerBill bill={bill} details={details}/></div>
 </div>;
}

/**
 * Split a bill in two columns: tap an item on the bill to move one to the new bill,
 * tap it on the new bill to move it back. Both totals update as you go.
 */
export function SplitBill({bills,start,onDone,onClose}){
 const [bill,setBill]=useState(null),[moves,setMoves]=useState({}),[customer,setCustomer]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function pick(b){setError('');try{setBill(await http.get('/api/orders/'+b.id));setMoves({})}catch(e){setError(e.message)}}
 useEffect(()=>{if(start)pick(start)},[start?.id]);// eslint-disable-line react-hooks/exhaustive-deps
 const lines=(bill?.items||[]).filter(i=>i.quantity>0);
 const moved=i=>moves[i.id]||0;
 const unit=i=>Number(i.unit_price)||0;
 const stayTotal=lines.reduce((n,i)=>n+(i.quantity-moved(i))*unit(i),0);
 const newTotal=lines.reduce((n,i)=>n+moved(i)*unit(i),0);
 const movedCount=lines.reduce((n,i)=>n+moved(i),0);
 const allMoved=lines.length>0&&lines.every(i=>moved(i)===i.quantity);
 const set=(i,q)=>{setError('');setMoves(m=>({...m,[i.id]:Math.max(0,Math.min(i.quantity,q))}))};
 async function split(){
  if(!movedCount){setError('Tap the items that go on the new bill.');return}
  if(allMoved){setError('Leave at least one item on this bill.');return}
  setBusy(true);setError('');
  const items=lines.filter(i=>moved(i)>0).map(i=>({order_item_id:i.id,quantity:moved(i)}));
  try{const r=await http.post('/api/orders/'+bill.id+'/split',{expected_version:bill.version,items,customer:customer.trim()||null});onDone('Bill split · new bill '+(r.new?.order_number||r.order_number||''))}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <Sheet title={bill?'Split bill '+bill.order_number:'Split which bill?'} onClose={onClose} wide={!!bill}>
  {!bill?<BillList bills={bills} onPick={pick}/>:<>
   <p className="till-hint">Tap an item to move one to the new bill. Tap it on the new bill to move it back.</p>
   <div className="till-split-columns">
    <section aria-label={'Stays on bill '+bill.order_number}>
     <h3>Stays on {bill.order_number}</h3>
     <ul>{lines.filter(i=>i.quantity-moved(i)>0).map(i=><li key={i.id}>
      <button type="button" className="till-split-item" aria-label={'Move one '+i.name+' to the new bill'} onClick={()=>set(i,moved(i)+1)}><span>{i.quantity-moved(i)} × {i.name}</span><strong>{money((i.quantity-moved(i))*unit(i))}</strong><ArrowRight/></button>
      {i.quantity-moved(i)>1&&<button type="button" className="till-split-all" aria-label={'Move all '+i.name+' to the new bill'} onClick={()=>set(i,i.quantity)}><ChevronsRight/>All</button>}
     </li>)}</ul>
     <p className="till-split-total">Total <strong>{money(stayTotal)}</strong></p>
    </section>
    <section aria-label="New bill">
     <h3>New bill</h3>
     <ul>{lines.filter(i=>moved(i)>0).map(i=><li key={i.id}>
      <button type="button" className="till-split-item back" aria-label={'Move one '+i.name+' back'} onClick={()=>set(i,moved(i)-1)}><ArrowLeft/><span>{moved(i)} × {i.name}</span><strong>{money(moved(i)*unit(i))}</strong></button>
     </li>)}</ul>
     {!movedCount&&<p className="till-empty">Nothing yet. Tap items on the left.</p>}
     <p className="till-split-total">Total <strong>{money(newTotal)}</strong></p>
     <label className="till-customer">Name on the new bill (optional)<input maxLength={120} value={customer} onChange={e=>setCustomer(e.target.value)}/></label>
    </section>
   </div>
   <div className="till-print-actions">{!start&&<button type="button" className="btn" onClick={()=>setBill(null)}>Choose another bill</button>}<button type="button" className="btn primary" disabled={busy||!movedCount||allMoved} onClick={split}>{busy?'Splitting…':movedCount?'Make new bill · '+money(newTotal):'Make new bill'}</button></div>
  </>}
  {error&&<p role="alert">{error}</p>}
 </Sheet>;
}

/** Ask the manager to remove items from a sent bill, or to cancel it. */
function ChangeRequest({bill,onBack,onDone}){
 const [kind,setKind]=useState('remove'),[reason,setReason]=useState(''),[remove,setRemove]=useState({});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const lines=bill.items.filter(i=>i.quantity>0);
 async function send(){
  const items=kind==='cancel'?[]:Object.entries(remove).filter(([,q])=>q>0).map(([id,q])=>({order_item_id:Number(id),quantity:q}));
  if(kind==='remove'&&!items.length){setError('Choose the items to remove.');return}
  if(reason.trim().length<3){setError('Write the reason for the manager.');return}
  setBusy(true);setError('');
  try{await http.post('/api/orders/'+bill.id+'/change-requests',{expected_version:bill.version,kind,reason:reason.trim(),items});onDone('Sent to the manager for approval · Bill '+bill.order_number)}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="till-change">
  <div className="till-tabs" role="radiogroup" aria-label="Change">
   <button type="button" role="radio" aria-checked={kind==='remove'} onClick={()=>setKind('remove')}>Remove items</button>
   <button type="button" role="radio" aria-checked={kind==='cancel'} onClick={()=>setKind('cancel')}>Cancel the whole bill</button>
  </div>
  {kind==='remove'&&<div className="till-split">{lines.map(i=>{const q=remove[i.id]||0;return <div key={i.id} className="till-split-row"><span>{i.name} <small>({i.quantity} on bill)</small></span>
   <button type="button" aria-label={'Remove one less '+i.name} disabled={!q} onClick={()=>setRemove({...remove,[i.id]:q-1})}>−</button>
   <output aria-label={i.name+' to remove'}>{q}</output>
   <button type="button" aria-label={'Remove one more '+i.name} disabled={q>=i.quantity} onClick={()=>setRemove({...remove,[i.id]:q+1})}>+</button></div>})}</div>}
  <label className="till-customer">Reason for the manager<input maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)} placeholder="For example: customer changed their mind"/></label>
  {error&&<p role="alert">{error}</p>}
  <div className="till-print-actions"><button type="button" className="btn" onClick={onBack}>Back</button><button type="button" className="btn primary" disabled={busy} onClick={send}>{busy?'Sending…':'Send to manager'}</button></div>
 </div>;
}
