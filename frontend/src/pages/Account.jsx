import {useState} from 'react';
import {Link,useSearchParams,useNavigate} from 'react-router-dom';
import {api} from '../services/api';
import {useAuth} from '../store/auth';
export function Profile(){
 const {user,setMe,clearAuth}=useAuth(); const navigate=useNavigate();
 const [name,setName]=useState(user.name),[phone,setPhone]=useState(user.phone||''),[currentPassword,setCurrent]=useState(''),[password,setPassword]=useState(''),[message,setMessage]=useState('');
 async function save(e){e.preventDefault();try{const r=await api.patch('/auth/profile',{name,phone});setMe(r.data);setMessage('Profile saved');}catch(e){setMessage(e.response?.data?.message||'Unable to save');}}
 async function change(e){e.preventDefault();try{await api.post('/auth/change-password',{currentPassword,password});clearAuth();navigate('/login');}catch(e){setMessage(e.response?.data?.message||'Unable to change password');}}
 return <><h1 className="page-title">My profile</h1><p className="page-subtitle">{user.role.replaceAll('_',' ')} · {user.email}</p><p className="my-4" role="status">{message}</p><div className="grid gap-6 md:grid-cols-2"><form className="panel p-6 space-y-4" onSubmit={save}><h2 className="font-bold">Personal details</h2><label>Name<input className="input-field" value={name} onChange={e=>setName(e.target.value)} required/></label><label>Phone<input className="input-field" value={phone} onChange={e=>setPhone(e.target.value)}/></label><button className="primary-button">Save profile</button></form><form className="panel p-6 space-y-4" onSubmit={change}><h2 className="font-bold">Change password</h2><input className="input-field" type="password" placeholder="Current password" value={currentPassword} onChange={e=>setCurrent(e.target.value)} required/><input className="input-field" type="password" placeholder="New password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary-button">Change password</button></form></div></>;
}
export function PasswordRecovery({reset=false}){
 const [params]=useSearchParams();const [value,setValue]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e){e.preventDefault();setBusy(true);try{const r=await api.post(reset?'/auth/reset-password':'/auth/forgot-password',reset?{token:params.get('token'),password:value}:{email:value});setMessage(r.data.message);}catch(e){setMessage(e.response?.data?.message||'Request failed');}finally{setBusy(false);}}
 return <div className="min-h-screen grid place-items-center bg-slate-100 p-5"><form onSubmit={submit} className="panel p-8 w-full max-w-md space-y-5"><h1 className="page-title">{reset?'Choose a new password':'Forgot password'}</h1><input className="input-field" type={reset?'password':'email'} placeholder={reset?'New password':'Email address'} minLength={reset?8:undefined} required value={value} onChange={e=>setValue(e.target.value)}/><button disabled={busy} className="primary-button w-full">{busy?'Please wait':reset?'Reset password':'Send reset link'}</button><p role="status">{message}</p><Link to="/login">Back to sign in</Link></form></div>;
}
