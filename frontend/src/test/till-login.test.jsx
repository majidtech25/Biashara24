import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
vi.mock('recharts',()=>({ResponsiveContainer:()=>null,Bar:()=>null,BarChart:()=>null,CartesianGrid:()=>null,Cell:()=>null,Pie:()=>null,PieChart:()=>null,Tooltip:()=>null,XAxis:()=>null,YAxis:()=>null}));
const token=`header.${btoa(JSON.stringify({exp:Math.floor(Date.now()/1000)+3600}))}.signature`;
const response=(data,status=200)=>({ok:status<400,status,headers:{get:()=> 'application/json'},json:async()=>data});
let mock;
beforeEach(()=>{localStorage.clear();mock=vi.fn(async(url,options={})=>{
 const path=new URL(url).pathname;
 if(path==='/auth/pin-login')return JSON.parse(options.body).pin==='4821'?response({access_token:token}):response({detail:'Wrong PIN'},401);
 if(path==='/auth/me')return response({id:7,username:'shiko@example.com',full_name:'Shiko',role:'waiter',active:true});
 if(path==='/api/menu')return response([{id:1,name:'Tea',price:50,category:'Hot Drinks'}]);
 return response([]);
});vi.stubGlobal('fetch',mock)});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const open=path=>render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);
const type=pin=>[...pin].forEach(d=>fireEvent.click(screen.getByRole('button',{name:d})));

it('signs a waiter in with the PIN pad and opens the till',async()=>{
 open('/till-login');
 type('4821');
 expect(screen.getByLabelText('PIN, 4 digits entered')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'ENTER'}));
 expect(await screen.findByRole('button',{name:'Send Order'})).toBeInTheDocument();
 expect(mock).toHaveBeenCalledWith(expect.stringContaining('/auth/pin-login'),expect.objectContaining({body:JSON.stringify({pin:'4821'})}));
});

it('clears a wrong PIN and says so',async()=>{
 open('/till-login');type('1111');fireEvent.click(screen.getByRole('button',{name:'ENTER'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Wrong PIN');
 expect(screen.getByLabelText('PIN, 0 digits entered')).toBeInTheDocument();
 expect(localStorage.getItem('b360_token')).toBeNull();
});

it('needs at least four digits, and Cancel clears the PIN',()=>{
 open('/till-login');type('12');fireEvent.click(screen.getByRole('button',{name:'ENTER'}));
 expect(screen.getByRole('alert')).toHaveTextContent('4 to 6 digit');
 fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
 expect(screen.getByLabelText('PIN, 0 digits entered')).toBeInTheDocument();
 expect(mock).not.toHaveBeenCalledWith(expect.stringContaining('/auth/pin-login'),expect.anything());
});

it('sends a signed-out waiter page to the PIN pad',()=>{
 open('/waiter/till');
 expect(screen.getByRole('heading',{name:'Enter your PIN'})).toBeInTheDocument();
});
