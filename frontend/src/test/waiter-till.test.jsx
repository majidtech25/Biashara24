import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
const logout=vi.hoisted(()=>vi.fn());
vi.mock('../auth/AuthContext',()=>({AuthProvider:({children})=>children,useAuth:()=>({user:{id:7,role:'waiter',username:'waiter@example.com',full_name:'Shiko'},status:'authenticated',logout})}));
const response=(data,status=200)=>({ok:status<400,status,headers:{get:()=> 'application/json'},json:async()=>data});
let mock,bill,posts;
beforeEach(()=>{
 localStorage.clear();posts=[];logout.mockClear();
 bill={id:11,order_number:'B-11',table_number:3,version:4,total:150,status:'pending',items:[{id:21,name:'Tea',menu_item_id:1,quantity:3,subtotal:150}]};
 mock=vi.fn(async(url,options={})=>{
  const path=new URL(url).pathname;
  if(options.method==='POST'){posts.push({path,body:JSON.parse(options.body),headers:options.headers});return response(path.endsWith('/split')?{original:bill,new:{...bill,order_number:'B-12'}}:bill,201)}
  if(path==='/api/menu')return response([{id:1,name:'Tea',price:50,category:'Hot Drinks'},{id:2,name:'BBQ Chicken Wings',price:600,category:'Chicken'},{id:3,name:'Strawberry Mojito',price:400,category:'Cold Drinks'}]);
  if(path==='/api/tables')return response([{id:1,number:1,is_active:true,occupied:false},{id:2,number:2,is_active:true,occupied:true,owner:'Marie',mine:false},{id:3,number:3,is_active:true,occupied:true,mine:true,order_id:11}]);
  if(path==='/api/orders/11')return response(bill);
  if(path==='/api/orders')return response([bill]);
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
 for(const label of ['Send Order','View/Print Bills','Add to Bill','Clear Order','Dine In','Split Bill',"Chef's Notes",'Search By Code','Log Off'])expect(screen.getByRole('button',{name:label})).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'View All Bills'})).toHaveAttribute('href','/waiter/bills');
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
 fireEvent.click(await screen.findByRole('button',{name:/B-11/}));
 tap('Hot Drinks');tap('Add Tea');tap('Send Order');
 expect(await screen.findByText('Order sent · Bill B-11')).toBeInTheDocument();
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
 fireEvent.click(await screen.findByRole('button',{name:/B-11/}));
 const sheet=await screen.findByRole('dialog',{name:'Bill B-11'});
 expect(await within(sheet).findByText('Paybill 625625 · Account B11')).toBeInTheDocument();
 expect(within(sheet).getByRole('button',{name:/Print bill/})).toBeInTheDocument();
});

it('splits items onto a new bill',async()=>{
 open();await ready();tap('Split Bill');
 fireEvent.click(await screen.findByRole('button',{name:/B-11/}));
 fireEvent.click(await screen.findByRole('button',{name:'Move one more Tea'}));
 tap('Split bill');
 expect(await screen.findByText('Bill split · new bill B-12')).toBeInTheDocument();
 expect(posts[0]).toMatchObject({path:'/api/orders/11/split',body:{expected_version:4,items:[{order_item_id:21,quantity:1}]}});
});

it('logs off after sending when Keep Me Logged In is off',async()=>{
 open();await ready();fireEvent.click(screen.getByLabelText('Keep Me Logged In'));
 tap('Dine In');tap('Hot Drinks');tap('Add Tea');tap('Send Order');
 await screen.findByText('Order sent · Takeaway');
 expect(logout).toHaveBeenCalled();
});
