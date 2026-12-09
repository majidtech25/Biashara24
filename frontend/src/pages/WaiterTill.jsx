import {useEffect,useMemo,useState} from 'react';
import {Plus,Minus,X,Send,Printer,FilePlus2,List,Eraser,Scissors,NotebookPen,Search,LogOut,UtensilsCrossed,ShoppingBag} from 'lucide-react';
import {useAuth} from '../auth/AuthContext';
import {request,http} from '../services/http';
import {money} from './LiveUI';
import {useLive} from './live';
import {Sheet,BillList,AllBills,PrintBills,SplitBill,tillDate} from './TillBills';
import './waiter-till.css';

/*
 * The waiter till. It follows the restaurant's current till (teLISOft POS at Kaffe 007):
 * the bill on the left, coloured category tiles and item tiles on the right,
 * and large touch buttons for each job underneath the bill.
 */

// Category tile colours, in the order the old till uses them.
const PALETTE=['#c03fc0','#1fb3a3','#2b3fc4','#9b3fd1','#e2553a','#d64545','#e0761f','#c9372c','#3b8f3b','#1f7fc0','#a35a1f','#5d6b7a'];
const storageKey=user=>'b360_waiter_till:'+user.id;
const empty=()=>({billId:null,billNumber:null,tableId:null,tableNumber:null,takeaway:false,customer:'',lines:[],notes:'',key:crypto.randomUUID()});

export default function WaiterTill(){
 const {user,logout}=useAuth();
 const menu=useLive('/api/menu'),tables=useLive('/api/tables'),bills=useLive('/api/orders?active=true&sort=oldest&limit=100');
 const [order,setOrder]=useState(()=>{try{return JSON.parse(localStorage.getItem(storageKey(user)))||empty()}catch{return empty()}});
 const [selected,setSelected]=useState(null),[category,setCategory]=useState(null),[search,setSearch]=useState('');
 const [panel,setPanel]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(null);
 const [keepSignedIn,setKeepSignedIn]=useState(true),[splitStart,setSplitStart]=useState(null);
 useEffect(()=>{localStorage.setItem(storageKey(user),JSON.stringify(order))},[order,user]);
 useEffect(()=>{if(message?.type==='ok'){const t=setTimeout(()=>setMessage(null),4000);return()=>clearTimeout(t)}},[message]);

 const items=menu.data||[];
 const categories=useMemo(()=>[...new Set(items.map(m=>m.category).filter(Boolean))].sort(),[items]);
 const colour=c=>PALETTE[Math.max(0,categories.indexOf(c))%PALETTE.length];
 const shown=search.trim()
  ?items.filter(m=>m.name.toLowerCase().includes(search.trim().toLowerCase())||String(m.id)===search.trim())
  :category?items.filter(m=>m.category===category):[];
 const lines=order.lines.map(l=>({...l,item:items.find(m=>m.id===l.menu_item_id)}));
 const count=lines.reduce((n,l)=>n+l.quantity,0);
 const amount=lines.reduce((n,l)=>n+(l.item?.price||0)*l.quantity,0);
 const myBills=Array.isArray(bills.data)?bills.data:[];
 const openBill=order.billId?myBills.find(b=>b.id===order.billId):null;

 const update=values=>setOrder(o=>({...o,...values}));
 function setQuantity(id,quantity){
  update({lines:quantity>0
   ?(order.lines.some(l=>l.menu_item_id===id)?order.lines.map(l=>l.menu_item_id===id?{...l,quantity:Math.min(100,quantity)}:l):[...order.lines,{menu_item_id:id,quantity}])
   :order.lines.filter(l=>l.menu_item_id!==id)});
  if(quantity<=0&&selected===id)setSelected(null);
 }
 function tap(item){const line=order.lines.find(l=>l.menu_item_id===item.id);setQuantity(item.id,(line?.quantity||0)+1);setSelected(item.id)}
 const selectedLine=order.lines.find(l=>l.menu_item_id===selected);
 function clear(){setOrder(empty());setSelected(null);setMessage(null)}

 const sendBlock=busy?'Sending…'
  :!lines.length?'Tap an item to add it to the bill.'
  :lines.some(l=>!l.item)?'An item is no longer on the menu. Remove it with ✕.'
  :!order.billId&&!order.takeaway&&!order.tableId?'Choose a table, or Dine In → Takeaway.'
  :'';
 async function send(){
  if(sendBlock){setMessage({type:'error',text:sendBlock});return}
  setBusy(true);setMessage(null);
  const body={items:order.lines,notes:order.notes};
  try{
   if(order.billId){
    const bill=await http.get('/api/orders/'+order.billId);
    await request('/api/orders/'+order.billId+'/items',{method:'POST',headers:{'Idempotency-Key':order.key},body:JSON.stringify({...body,expected_version:bill.version})});
   }else{
    await request('/api/orders',{method:'POST',headers:{'Idempotency-Key':order.key},body:JSON.stringify({...body,...(order.takeaway?{order_type:'takeaway',customer:order.customer.trim()||null}:{table_id:order.tableId})})});
   }
   const where=order.billId?'Bill '+order.billNumber:order.takeaway?'Takeaway':'Table '+order.tableNumber;
   clear();bills.reload();tables.reload();
   setMessage({type:'ok',text:'Order sent · '+where});
   if(!keepSignedIn)logout();
  }catch(e){
   setMessage({type:'error',text:e.message||'The order was not sent. Try again.'});
   if(e.status&&e.status<500){update({key:crypto.randomUUID()});bills.reload();tables.reload();menu.reload()}
  }finally{setBusy(false)}
 }

 const target=order.billId?'Bill '+order.billNumber:order.takeaway?'Takeaway':order.tableNumber?'Table '+order.tableNumber:'—';
 return <div className="till">
  <section className="till-bill" aria-label="Bill">
   <div className="till-bill-top">
    <dl className="till-facts">
     <div><dt>Bill #:</dt><dd>{order.billId?order.billNumber:'New'}</dd></div>
     <div><dt>Bill Date:</dt><dd className="till-date">{tillDate()}</dd></div>
     <div><dt>Served By:</dt><dd>{user.full_name||user.username}</dd></div>
     <div><dt>Table #:</dt><dd><button type="button" className="till-field-button" disabled={!!order.billId||busy} onClick={()=>setPanel('tables')}>{order.takeaway?'Takeaway':order.tableNumber||(order.billId?openBill?.table_number||'—':'Choose')}</button></dd></div>
    </dl>
    <div className="till-qty">
     <label className="till-keep"><input type="checkbox" checked={keepSignedIn} onChange={e=>setKeepSignedIn(e.target.checked)}/> Keep Me Logged In</label>
     <div className="till-qty-buttons">
      <button type="button" aria-label="Add one of the selected item" disabled={!selectedLine||busy} onClick={()=>setQuantity(selected,selectedLine.quantity+1)}><Plus/></button>
      <button type="button" aria-label="Remove one of the selected item" disabled={!selectedLine||busy} onClick={()=>setQuantity(selected,selectedLine.quantity-1)}><Minus/></button>
      <button type="button" aria-label="Delete the selected item" disabled={!selectedLine||busy} onClick={()=>setQuantity(selected,0)}><X/></button>
     </div>
    </div>
   </div>
   <table className="till-lines">
    <thead><tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead>
    <tbody>{lines.map(l=><tr key={l.menu_item_id} aria-selected={selected===l.menu_item_id} className={selected===l.menu_item_id?'selected':''} onClick={()=>setSelected(l.menu_item_id)}>
     <td>{l.item?.name||'No longer on the menu'}</td><td>{l.quantity}</td><td>{money(l.item?.price||0)}</td><td>{money((l.item?.price||0)*l.quantity)}</td>
    </tr>)}</tbody>
   </table>
   {!lines.length&&<p className="till-empty">{order.billId?'Tap items to add them to bill '+order.billNumber+'.':'Choose a table, then tap items.'}</p>}
   {order.notes&&<p className="till-notes"><strong>Chef's notes:</strong> {order.notes}</p>}
   <div className="till-totals"><span>ITEM COUNT: <output aria-label="Item count">{count}</output></span><span>BILL AMOUNT: <output aria-label="Bill amount">{money(amount)}</output></span></div>
   {message&&<p role={message.type==='error'?'alert':'status'} className={'till-message '+message.type}>{message.text}</p>}
   <div className="till-actions">
    <button type="button" className="till-send" disabled={busy} onClick={send}><Send/>{busy?'Sending…':'Send Order'}</button>
    <button type="button" onClick={()=>setPanel('print')}><Printer/>View/Print Bills</button>
    <button type="button" disabled={busy} onClick={()=>setPanel('add')}><FilePlus2/>Add to Bill</button>
    <button type="button" onClick={()=>setPanel('all')}><List/>View All Bills</button>
    <button type="button" className="till-clear" disabled={busy} onClick={clear}><Eraser/>Clear Order</button>
    <button type="button" disabled={busy||!!order.billId} onClick={()=>{update({takeaway:!order.takeaway,tableId:null,tableNumber:null})}}>{order.takeaway?<ShoppingBag/>:<UtensilsCrossed/>}{order.takeaway?'Takeaway':'Dine In'}</button>
    <button type="button" onClick={()=>{setSplitStart(openBill||null);setPanel('split')}}><Scissors/>Split Bill</button>
    <button type="button" disabled={busy} onClick={()=>setPanel('notes')}><NotebookPen/>Chef's Notes</button>
    <button type="button" onClick={()=>{setPanel('search');setCategory(null)}}><Search/>Search By Code</button>
    <button type="button" onClick={logout}><LogOut/>Log Off</button>
   </div>
  </section>

  <section className="till-menu" aria-label="Menu">
   <div className="till-categories" role="group" aria-label="Categories">
    {categories.map(c=><button type="button" key={c} style={{'--tile':colour(c)}} aria-pressed={category===c} onClick={()=>{setCategory(c);setSearch('');setPanel(null)}}>{c}</button>)}
   </div>
   {panel==='search'&&<label className="till-search"><Search/><input autoFocus type="search" aria-label="Search by name or code" placeholder="Item name or code" value={search} onChange={e=>setSearch(e.target.value)}/></label>}
   {menu.error&&<p role="alert">The menu could not load: {menu.error} <button className="btn" onClick={menu.reload}>Retry</button></p>}
   <div className="till-items">{shown.map(m=>{const q=order.lines.find(l=>l.menu_item_id===m.id)?.quantity;return <button type="button" key={m.id} style={{'--tile':colour(m.category)}} className="till-item" disabled={busy} aria-label={'Add '+m.name} onClick={()=>tap(m)}>
    <span className="till-item-name">{m.name}</span><span className="till-item-price">{money(m.price)}</span>{q>0&&<span className="till-item-count">{q}</span>}
   </button>})}</div>
   {!shown.length&&menu.data&&<p className="till-hint">{search?'No item matches “'+search+'”.':items.length?'Choose a category above.':'There are no items on the menu yet. Ask your manager.'}</p>}
   <p className="till-status">{target} · {order.takeaway?'Takeaway':'Walk In Customer'}</p>
  </section>

  {panel==='tables'&&<Sheet title="Choose a table" onClose={()=>setPanel(null)}>
   <div className="till-tables">{(tables.data||[]).filter(t=>t.is_active).map(t=><button type="button" key={t.id} disabled={t.occupied&&!t.mine} className={order.tableId===t.id?'selected':''} onClick={()=>{
    if(t.mine&&t.order_id){const bill=myBills.find(b=>b.id===t.order_id);update({billId:t.order_id,billNumber:bill?.order_number||'',tableId:null,tableNumber:null,takeaway:false})}
    else update({tableId:t.id,tableNumber:t.number,takeaway:false});
    setPanel(null)}}><strong>{t.number}</strong><small>{t.mine?'Your bill · add to it':t.occupied?'Busy · '+(t.owner||''):'Free'}</small></button>)}</div>
   {tables.data&&!tables.data.some(t=>t.is_active)&&<p>No tables are set up. Ask your manager to add tables.</p>}
  </Sheet>}

  {panel==='add'&&<Sheet title="Add to which bill?" onClose={()=>setPanel(null)}>
   <BillList bills={myBills} onPick={b=>{update({billId:b.id,billNumber:b.order_number,tableId:null,tableNumber:null,takeaway:false});setPanel(null)}} disabled={b=>!!b.addition_block_reason} note={b=>b.addition_block_reason}/>
   {order.billId&&<button type="button" className="btn" onClick={()=>{update({billId:null,billNumber:null});setPanel(null)}}>Start a new bill instead</button>}
  </Sheet>}

  {panel==='print'&&<PrintBills bills={myBills} onClose={()=>setPanel(null)}/>}
  {panel==='split'&&<SplitBill bills={myBills} start={splitStart} onDone={text=>{bills.reload();tables.reload();setPanel(null);setMessage({type:'ok',text})}} onClose={()=>setPanel(null)}/>}
  {panel==='all'&&<AllBills open={bills} onClose={()=>setPanel(null)}
   onAddItems={b=>{update({billId:b.id,billNumber:b.order_number,tableId:null,tableNumber:null,takeaway:false});setMessage({type:'ok',text:'Tap items to add them to bill '+b.order_number+'.'})}}
   onSplit={b=>{setSplitStart(b);setPanel('split')}}
   onDone={text=>{bills.reload();tables.reload();setMessage({type:'ok',text})}}/>}

  {panel==='notes'&&<Sheet title="Chef's Notes" onClose={()=>setPanel(null)}>
   <textarea className="till-notes-input" aria-label="Chef's notes" maxLength={1000} value={order.notes} placeholder="For example: no onions, sauce on the side" onChange={e=>update({notes:e.target.value})}/>
   {order.takeaway&&<label className="till-customer">Customer name (optional)<input maxLength={120} value={order.customer} onChange={e=>update({customer:e.target.value})}/></label>}
   <button type="button" className="btn primary" onClick={()=>setPanel(null)}>Done</button>
  </Sheet>}
 </div>;
}

