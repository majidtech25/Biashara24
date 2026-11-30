import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import App from '../App';
const auth=vi.hoisted(()=>({user:null,logout:null}));
vi.mock('../auth/AuthContext',()=>({AuthProvider:({children})=>children,useAuth:()=>({user:auth.user,status:auth.user?'authenticated':'anonymous',logout:auth.logout,login:vi.fn(),pinLogin:vi.fn()})}));
const response=data=>({ok:true,status:200,headers:{get:()=>'application/json'},json:async()=>data});
beforeEach(()=>{localStorage.clear();auth.user=null;auth.logout=vi.fn();vi.stubGlobal('fetch',vi.fn(async()=>response([])))});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const open=path=>render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);

it('shows the normal pages and no PIN link on an ordinary device',()=>{
 open('/login');
 expect(screen.getByRole('heading',{name:'Sign in',level:2})).toBeInTheDocument();
 expect(screen.queryByRole('link',{name:/PIN/})).not.toBeInTheDocument();
});

it('opens straight to the PIN pad on a till device, and Exit still reaches staff sign-in',()=>{
 localStorage.setItem('b360_till_device','1');
 open('/');
 expect(screen.getByRole('heading',{name:'Enter your PIN'})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('link',{name:'Exit'}));
 expect(screen.getByRole('heading',{name:'Sign in',level:2})).toBeInTheDocument();
});

it('sends a signed-out workspace page on a till device to the PIN pad',()=>{
 localStorage.setItem('b360_till_device','1');
 open('/manager/staff');
 expect(screen.getByRole('heading',{name:'Enter your PIN'})).toBeInTheDocument();
});

it('lets a manager turn this device into a till and back',async()=>{
 auth.user={id:2,role:'manager',username:'manager@example.com',full_name:'Mary'};
 open('/manager/staff');
 fireEvent.click(await screen.findByRole('button',{name:'Use this device as a till'}));
 expect(localStorage.getItem('b360_till_device')).toBe('1');
 fireEvent.click(screen.getByRole('button',{name:'Stop using as a till'}));
 expect(localStorage.getItem('b360_till_device')).toBeNull();
});

it('always offers Sign in on the landing page, even with a waiter still signed in',()=>{
 auth.user={id:7,role:'waiter',username:'waiter@example.com',full_name:'Shiko'};
 open('/');
 expect(screen.getAllByRole('link',{name:/^Sign in/}).every(a=>a.getAttribute('href')==='/login')).toBe(true);
 expect(screen.queryByRole('link',{name:/my workspace/i})).not.toBeInTheDocument();
 fireEvent.click(screen.getAllByRole('link',{name:/^Sign in/})[0]);
 expect(auth.logout).toHaveBeenCalled();
 expect(screen.getByRole('heading',{name:'Sign in',level:2})).toBeInTheDocument();
});
