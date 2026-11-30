import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Car,Boxes,ChefHat,Smartphone,Printer,ShieldCheck,Building2,UserCog,Users,LineChart,Receipt,UtensilsCrossed,Check} from 'lucide-react';
import {useAuth} from '../auth/AuthContext';
import {homeFor} from './PublicPages';
import './landing.css';

/* The public front page. Every claim on it describes something the app does today. */

const TILE_COLOURS=['#d63fd6','#14c2ad','#3550e8','#a046f0','#ff6a3d','#ee3f5b'];
const CATEGORIES=['Boba Tea','Chicken','Cold Drinks','Extras','Foods','Hot Drinks'];
const ITEMS=[['BBQ Chicken Wings',600,1],['Lotus Biscoff Shake',450,1],['Strawberry Mojito',400,2]];

function TillPreview(){
 const total=ITEMS.reduce((n,[,p,q])=>n+p*q,0);
 return <figure className="lp-till" aria-label="Preview of the waiter till">
  <div className="lp-till-bar"><span/><span/><span/><b>Till · Table 4</b></div>
  <div className="lp-till-body">
   <div className="lp-till-bill">
    <dl><div><dt>Bill #</dt><dd>New</dd></div><div><dt>Served by</dt><dd>Shiko</dd></div></dl>
    <ul>{ITEMS.map(([n,p,q])=><li key={n}><span>{q} × {n}</span><b>{(p*q).toLocaleString('en-KE')}</b></li>)}</ul>
    <p className="lp-till-total"><span>Bill amount</span><b>KES {total.toLocaleString('en-KE')}</b></p>
    <span className="lp-till-send">Send Order</span>
   </div>
   <div className="lp-till-tiles">{CATEGORIES.map((c,i)=><span key={c} style={{'--c':TILE_COLOURS[i]}}>{c}</span>)}</div>
  </div>
  <figcaption className="lp-chip lp-chip-pay"><Smartphone/><span><b>Paybill on the bill</b><small>Customer pays, cashier confirms</small></span></figcaption>
  <div className="lp-chip lp-chip-kitchen" aria-hidden="true"><Printer/><span><b>Ticket printed</b><small>Kitchen · Barista</small></span></div>
 </figure>;
}

export default function Landing(){
 const {user}=useAuth();
 const target=user?homeFor(user):'/login';
 return <div className="lp">
  <header className="lp-nav">
   <Link to="/" className="lp-brand" aria-label="Biashara360 home">Biashara<span>360</span></Link>
   <nav aria-label="Public navigation"><a href="#flow">How it works</a><a href="#roles">Who uses it</a><a href="#more">Car wash & stock</a></nav>
   <div className="lp-nav-actions"><Link className="lp-btn" to={target}>{user?'My workspace':'Sign in'}<ArrowRight/></Link></div>
  </header>

  <main>
   <section className="lp-hero">
    <div className="lp-hero-copy">
     <p className="lp-kicker">Restaurant · Car wash · Stock</p>
     <h1>One business.<br/>Every bill <em>accounted for.</em></h1>
     <p className="lp-lede">Waiters take orders on a fast touch till, the kitchen gets its ticket, and the cashier closes every bill against cash or M-Pesa. The owner sees all of it, branch by branch.</p>
     <div className="lp-hero-actions">
      <Link className="lp-btn lp-btn-lg" to={target}>{user?'Open my workspace':'Sign in to your workspace'}<ArrowRight/></Link>
     </div>
     <ul className="lp-facts" aria-label="Built for Kenya">
      <li><b>KES</b><span>Prices include 16% VAT</span></li>
      <li><b>M-Pesa</b><span>Paybill and QR on every bill</span></li>
      <li><b>Branches</b><span>One menu, each branch's own records</span></li>
     </ul>
    </div>
    <TillPreview/>
   </section>

   <section id="flow" className="lp-section lp-flow" aria-labelledby="flow-title">
    <div className="lp-section-head"><p className="lp-kicker">How a bill moves</p><h2 id="flow-title">From the table to the till, with nothing lost on the way.</h2></div>
    <ol className="lp-steps">
     {[[UtensilsCrossed,'Order','The waiter taps the table and the items on the till, adds chef\'s notes and sends.'],
       [ChefHat,'Prepare','Each department\'s printer gets its own ticket. Ingredients are held for the order.'],
       [Receipt,'Bill','The guest bill prints with the Paybill number, account and a QR code.'],
       [Smartphone,'Pay','The customer pays cash or M-Pesa. The cashier confirms it and the bill closes.'],
       [LineChart,'Report','Sales, VAT and food cost show up in the reports for that day and branch.']].map(([Icon,title,copy],i)=>
      <li key={title}><span className="lp-step-no">{String(i+1).padStart(2,'0')}</span><Icon/><h3>{title}</h3><p>{copy}</p></li>)}
    </ol>
   </section>

   <section id="roles" className="lp-section lp-roles" aria-labelledby="roles-title">
    <div className="lp-section-head"><p className="lp-kicker">Who uses it</p><h2 id="roles-title">Everyone sees their own job.<br/>The owner sees the whole business.</h2></div>
    <div className="lp-chain">
     <article className="lp-role lp-role-owner"><Building2/><h3>Director</h3><p>The owner. Sets up branches, creates the managers, and reads every dashboard and report.</p></article>
     <article className="lp-role"><UserCog/><h3>Manager</h3><p>Runs the branch: staff accounts and till PINs, menu, tables, stock approvals and bill changes.</p></article>
     <article className="lp-role lp-role-team"><Users/><h3>The team</h3><ul><li><Check/>Waiters on the till</li><li><Check/>Cashiers and shifts</li><li><Check/>Store manager</li><li><Check/>Car wash manager</li></ul></article>
    </div>
   </section>

   <section id="more" className="lp-section lp-more" aria-labelledby="more-title">
    <h2 id="more-title" className="sr-only">Car wash and stock</h2>
    <article className="lp-panel lp-panel-wash"><Car/><h3>Car wash, side by side.</h3><p>Plate, amount, cash or M-Pesa. Bays, services and attendants when you need them, on the same reports as the restaurant.</p></article>
    <article className="lp-panel lp-panel-stock"><Boxes/><h3>Stock that follows sales.</h3><p>Deliveries by the pack, expiry dates, counts checked by a second person, and ingredients that leave stock when the bill is paid.</p></article>
    <article className="lp-panel lp-panel-safe"><ShieldCheck/><h3>Every change on record.</h3><p>Bill changes need a manager's approval, and staff, menu and money changes go into the audit log.</p></article>
   </section>

   <section className="lp-cta" aria-labelledby="cta-title">
    <h2 id="cta-title">Ready for today's service?</h2>
    <div><Link className="lp-btn lp-btn-lg lp-btn-light" to={target}>{user?'Open my workspace':'Sign in'}<ArrowUpRight/></Link></div>
   </section>
  </main>

  <footer className="lp-footer">
   <div className="lp-footer-top">
    <div><span className="lp-brand">Biashara<span>360</span></span><p>Restaurant, car wash and stock in one system, made for Kenyan businesses.</p></div>
    <nav aria-label="Footer navigation"><a href="#flow">How it works</a><a href="#roles">Who uses it</a><a href="#more">Car wash & stock</a><Link to={target}>{user?'My workspace':'Sign in'}</Link></nav>
   </div>
   <p className="lp-footer-bottom">© {new Date().getFullYear()} Biashara360 · Prices in KES, VAT inclusive</p>
  </footer>
 </div>;
}
