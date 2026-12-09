import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
const logout=vi.hoisted(()=>vi.fn());
vi.mock('../auth/AuthContext',()=>({AuthProvider:({children})=>children,useAuth:()=>({user:{id:7,role:'waiter',username:'waiter@example.com',full_name:'Shiko'},status:'authenticated',logout})}));
const response=(data,status=200)=>({ok:status<400,status,headers:{get:()=> 'application/json'},json:async()=>data});
let mock,bill,paid,posts;
beforeEach(()=>{
 localStorage.clear();posts=[];logout.mockClear();
 bill={id:11,order_number:'B11',table_number:3,version:4,total:150,status:'printed',created_at:'2026-12-09T08:05:00Z',change_requests:[],batches:[{id:1,kind:'original',items:[],deliveries:[{department:'Kitchen',status:'not_configured'}]}],items:[{id:21,name:'Tea',menu_item_id:1,quantity:3,unit_price:50,subtotal:150},{id:22,name:'Mandazi',menu_item_id:4,quantity:1,unit_price:30,subtotal:30}]};
 paid={id:9,order_number:'B9',table_number:null,order_type:'takeaway',version:2,total:400,status:'cleared',created_at:'2026-12-09T07:00:00Z',change_requests:[],batches:[],items:[{id:30,name:'Strawberry Mojito',menu_item_id:3,quantity:1,unit_price:400,subtotal:400}]};
 mock=vi.fn(async(url,options={})=>{
  const path=new URL(url).pathname;
  if(options.method==='POST'){posts.push({path,body:JSON.parse(options.body),headers:options.headers});return response(path.endsWith('/split')?{original:bill,new:{...bill,order_number:'B12'}}:bill,201)}
  if(path==='/api/menu')return response([{id:1,name:'Tea',price:50,category:'Hot Drinks'},{id:2,name:'BBQ Chicken Wings',price:600,category:'Chicken'},{id:3,name:'Strawberry Mojito',price:400,category:'Cold Drinks'}]);
  if(path==='/api/tables')return response([{id:1,number:1,is_active:true,occupied:false},{id:2,number:2,is_active:true,occupied:true,owner:'Marie',mine:false},{id:3,number:3,is_active:true,occupied:true,mine:true,order_id:11}]);
  if(path==='/api/orders/11')return response(bill);
  if(path==='/api/orders/9')return response(paid);
  if(path==='/api/orders')return response(new URL(url).searchParams.get('active')==='false'?[paid]:[bill]);
  if(path==='/api/paybill/bill')return response({paybill:'625625',account:'B11',amount:150});
  return response({});
 });vi.stubGlobal('fetch',mock);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const open=(path='/waiter/till')=>render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);
const ready=()=>screen.findByRole('button',{name:'Hot Drinks'});
const tap=name=>fireEvent.click(screen.getByRole('button',{name}));

it('opens the till first, full screen, with the old till layout',async()=>{
 const {container}=open('/waiter');
 expect(await screen.findByRole('button',{name:'Chicken'})).toBeInTheDocument();
 expect(container.querySelector('.app.till-mode')).not.toBeNull();
 for(const label of ['Send Order','View/Print Bills','Add to Bill','View All Bills','Clear Order','Dine In','Split Bill',"Chef's Notes",'Search By Code','Log Off'])expect(screen.getByRole('button',{name:label})).toBeInTheDocument();
 expect(screen.queryByRole('link',{name:/My bills|New order|History/})).not.toBeInTheDocument();
 expect(within(screen.getByRole('region',{name:'Bill'})).getByText('Shiko')).toBeInTheDocument();
});

it('builds a bill from category and item tiles and sends it to the chosen table',async()=>{
 open();
 await ready();tap('Choose');
 fireEvent.click(screen.getByRole('button',{name:/^1\s*Free/}));
 expect(screen.getByRole('button',{name:'1'})).toBeInTheDocument();
 tap('Chicken');tap('Add BBQ Chicken Wings');tap('Add BBQ Chicken Wings');
 tap('Cold Drinks');tap('Add Strawberry Mojito');
 expect(screen.getByLabelText('Item count')).toHaveTextContent('3');
 expect(screen.getByLabelText('Bill amount')).toHaveTextContent('1,600');
 tap("Chef's Notes");fireEvent.change(screen.getByLabelText("Chef's notes"),{target:{value:'Extra sauce'}});tap('Done');
 tap('Send Order');
 expect(await screen.findByText('Order sent · Table 1')).toBeInTheDocument();
 expect(posts).toEqual([{path:'/api/orders',headers:expect.objectContaining({'Idempotency-Key':expect.any(String)}),body:{items:[{menu_item_id:2,quantity:2},{menu_item_id:3,quantity:1}],notes:'Extra sauce',table_id:1}}]);
 expect(screen.getByLabelText('Item count')).toHaveTextContent('0');
 expect(logout).not.toHaveBeenCalled();
});

it('changes the selected line with the + − ✕ buttons',async()=>{
 open();await ready();tap('Hot Drinks');
 tap('Add Tea');
 tap('Add one of the selected item');tap('Add one of the selected item');
 expect(screen.getByLabelText('Item count')).toHaveTextContent('3');
 tap('Remove one of the selected item');
 expect(screen.getByLabelText('Item count')).toHaveTextContent('2');
 tap('Delete the selected item');
 expect(screen.getByLabelText('Item count')).toHaveTextContent('0');
});

it('will not send without a table, and sends a takeaway without one',async()=>{
 open();await ready();tap('Hot Drinks');tap('Add Tea');
 tap('Send Order');
 expect(screen.getByRole('alert')).toHaveTextContent('Choose a table');
 expect(posts).toHaveLength(0);
 tap('Dine In');tap('Send Order');
 expect(await screen.findByText('Order sent · Takeaway')).toBeInTheDocument();
 expect(posts[0].body).toMatchObject({order_type:'takeaway',items:[{menu_item_id:1,quantity:1}]});
});

it('adds items to an open bill with its current version',async()=>{
 open();await ready();tap('Add to Bill');
 fireEvent.click(await screen.findByRole('button',{name:/B11/}));
 tap('Hot Drinks');tap('Add Tea');tap('Send Order');
 expect(await screen.findByText('Order sent · Bill B11')).toBeInTheDocument();
 expect(posts[0]).toMatchObject({path:'/api/orders/11/items',body:{expected_version:4,items:[{menu_item_id:1,quantity:1}]}});
});

it('finds an item by name or code', async()=>{
 open();await ready();tap('Search By Code');
 fireEvent.change(screen.getByLabelText('Search by name or code'),{target:{value:'3'}});
 expect(screen.getByRole('button',{name:'Add Strawberry Mojito'})).toBeInTheDocument();
 fireEvent.change(screen.getByLabelText('Search by name or code'),{target:{value:'wings'}});
 expect(screen.getByRole('button',{name:'Add BBQ Chicken Wings'})).toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Add Tea'})).not.toBeInTheDocument();
});

it('shows a bill with its Paybill details for printing',async()=>{
 open();await ready();tap('View/Print Bills');
 fireEvent.click(await screen.findByRole('button',{name:/B11/}));
 const sheet=await screen.findByRole('dialog',{name:'Bill B11'});
 expect(await within(sheet).findByText('Paybill 625625 · Account B11')).toBeInTheDocument();
 expect(within(sheet).getByRole('button',{name:/Print bill/})).toBeInTheDocument();
});

it('splits a bill by tapping items across to the new bill, with both totals',async()=>{
 open();await ready();tap('Split Bill');
 fireEvent.click(await screen.findByRole('button',{name:/B11/}));
 const dialog=await screen.findByRole('dialog',{name:'Split bill B11'});
 fireEvent.click(await within(dialog).findByRole('button',{name:'Move one Tea to the new bill'}));
 fireEvent.click(within(dialog).getByRole('button',{name:'Move one Tea to the new bill'}));
 const newBill=within(dialog).getByRole('region',{name:'New bill'});
 expect(within(newBill).getByText('2 × Tea')).toBeInTheDocument();
 expect(within(newBill).getByText('KES 100',{selector:'.till-split-total strong'})).toBeInTheDocument();
 fireEvent.click(within(newBill).getByRole('button',{name:'Move one Tea back'}));
 fireEvent.click(within(dialog).getByRole('button',{name:/Make new bill · KES 50/}));
 expect(await screen.findByText('Bill split · new bill B12')).toBeInTheDocument();
 expect(posts[0]).toMatchObject({path:'/api/orders/11/split',body:{expected_version:4,items:[{order_item_id:21,quantity:1}]}});
});

it('will not split every item off a bill',async()=>{
 open();await ready();tap('Split Bill');fireEvent.click(await screen.findByRole('button',{name:/B11/}));
 const dialog=await screen.findByRole('dialog',{name:'Split bill B11'});
 fireEvent.click(await within(dialog).findByRole('button',{name:'Move all Tea to the new bill'}));
 fireEvent.click(within(dialog).getByRole('button',{name:'Move one Mandazi to the new bill'}));
 expect(within(dialog).getByRole('button',{name:/Make new bill/})).toBeDisabled();
});

it('shows All Bills inside the till, with open and closed bills, one date format and Takeaway',async()=>{
 const {container}=open();await ready();tap('View All Bills');
 const all=await screen.findByRole('dialog',{name:'All Bills'});
 expect(container.querySelector('.app.till-mode')).not.toBeNull();
 const row=within(all).getByRole('row',{name:'Bill B11'});
 expect(within(row).getByText('Table 3')).toBeInTheDocument();
 expect(within(row).getByText('In kitchen')).toBeInTheDocument();
 expect(within(row).getByText(/^\d{2}:\d{2}$|^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();
 expect(all.textContent).not.toMatch(/Not configured|Kitchen:|Barista:/);
 fireEvent.click(within(all).getByRole('tab',{name:'Paid and closed'}));
 const closed=await within(all).findByRole('row',{name:'Bill B9'});
 expect(within(closed).getByText('Takeaway')).toBeInTheDocument();
 expect(within(closed).getByText('Paid')).toBeInTheDocument();
 fireEvent.click(within(all).getByRole('button',{name:'Back to Till'}));
 expect(screen.queryByRole('dialog',{name:'All Bills'})).not.toBeInTheDocument();
});

it('opens a bill from All Bills and adds items to it on the till',async()=>{
 open();await ready();tap('View All Bills');
 fireEvent.click(within(await screen.findByRole('dialog',{name:'All Bills'})).getByRole('row',{name:'Bill B11'}));
 const detail=await screen.findByRole('dialog',{name:'Bill B11 · Table 3'});
 expect(within(detail).getByText('3 × Tea')).toBeInTheDocument();
 fireEvent.click(within(detail).getByRole('button',{name:'Add Items'}));
 expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 expect(within(screen.getByRole('region',{name:'Bill'})).getByText('B11')).toBeInTheDocument();
 tap('Hot Drinks');tap('Add Tea');tap('Send Order');
 expect(await screen.findByText('Order sent · Bill B11')).toBeInTheDocument();
});

it('asks the manager to remove items from a sent bill',async()=>{
 open();await ready();tap('View All Bills');
 fireEvent.click(within(await screen.findByRole('dialog',{name:'All Bills'})).getByRole('row',{name:'Bill B11'}));
 const detail=await screen.findByRole('dialog',{name:'Bill B11 · Table 3'});
 fireEvent.click(within(detail).getByRole('button',{name:'Remove Items / Cancel'}));
 fireEvent.click(within(detail).getByRole('button',{name:'Remove one more Tea'}));
 fireEvent.change(within(detail).getByLabelText('Reason for the manager'),{target:{value:'Customer changed their mind'}});
 fireEvent.click(within(detail).getByRole('button',{name:'Send to manager'}));
 expect(await screen.findByText('Sent to the manager for approval · Bill B11')).toBeInTheDocument();
 expect(posts[0]).toMatchObject({path:'/api/orders/11/change-requests',body:{expected_version:4,kind:'remove',reason:'Customer changed their mind',items:[{order_item_id:21,quantity:1}]}});
});

it('logs off after sending when Keep Me Logged In is off',async()=>{
 open();await ready();fireEvent.click(screen.getByLabelText('Keep Me Logged In'));
 tap('Dine In');tap('Hot Drinks');tap('Add Tea');tap('Send Order');
 await screen.findByText('Order sent · Takeaway');
 expect(logout).toHaveBeenCalled();
});
