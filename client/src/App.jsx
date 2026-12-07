import { useEffect, useMemo, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, BarChart3, Check, ChevronRight, Clock3, Coffee, CreditCard, MapPin, PackageCheck, Plus, QrCode, Search, ShoppingBag, Star, Store, Trash2, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { io } from 'socket.io-client';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { api } from './api';
import { useAuth } from './context/AuthContext';
import { DashboardLayout, Logo, Navbar, PageLoader } from './components';

function Protected({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function Landing() {
  const [shops, setShops] = useState([]);
  useEffect(() => { api('/catalog/shops').then(setShops).catch(() => setShops([])); }, []);
  return <>
    <Navbar />
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /><b>Made for campus life</b></div>
          <h1>Skip the Queue.<br/><em>Savor Your Break!</em></h1>
          <p>Pre-order from your favorite university cafeteria, choose the perfect collection time, and get back to class on time.</p>
          <div className="hero-actions"><NavLink to="/register" className="btn btn-primary btn-large">Order now <ArrowRight size={19}/></NavLink><a href="#how" className="btn btn-ghost btn-large">See how it works</a></div>
          <div className="hero-proof"><div className="faces">A K S</div><div><div className="stars"><Star/><Star/><Star/><Star/><Star/></div><span>Trusted by 2,000+ campus students</span></div></div>
        </div>
        <div className="hero-visual">
          <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
          <div className="food-plate"><img src="https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=900&q=85" alt="Campus meal"/></div>
          <div className="float-card float-time"><span className="float-icon"><Clock3/></span><div><small>Collection in</small><b>15 minutes</b></div></div>
          <div className="float-card float-ready"><span className="float-icon green"><BadgeCheck/></span><div><small>Order status</small><b>Ready to collect</b></div></div>
          <div className="float-token"><QrCode/><span>CBT-8F2A1</span></div>
        </div>
      </section>
      <section id="how" className="how-section"><div className="section-heading"><span>Simple & smart</span><h2>From hungry to happy in minutes</h2></div><div className="steps">
        {[['1','Browse & choose','Explore menus from multiple campus cafés.'],['2','Schedule pickup','Select a smart slot that fits your break.'],['3','Pay securely','Complete checkout with trusted Razorpay.'],['4','Collect & enjoy','Scan your digital token and skip the queue.']].map(([n,t,d])=> <div className="step" key={n}><div className="step-number">{n}</div><h3>{t}</h3><p>{d}</p></div>)}
      </div></section>
      <section id="shops" className="shops-section"><div className="section-heading"><span>Explore campus</span><h2>Featured cafeteria shops</h2></div><div className="shop-grid">
        {(shops.length ? shops : [
          {name:'Main Food Court',description:'Comfort food and daily meals',location:'Block A'}, {name:'Fresh Juice Centre',description:'Fresh juices and smoothies',location:'Garden Wing'}, {name:'Fast Food Corner',description:'Burgers, pizzas and wraps',location:'Sports Complex'}
        ]).slice(0,6).map((shop,i)=><article className="shop-card" key={shop._id || shop.name}><div className="shop-image"><img src={shop.image || `https://images.unsplash.com/photo-${[1520201163981,1622597467836,1568901346375][i%3]}?auto=format&fit=crop&w=700&q=80`} alt={shop.name}/><span className="open-badge">Open</span></div><div className="shop-content"><h3>{shop.name}</h3><p>{shop.description}</p><div><MapPin size={15}/>{shop.location || 'Campus cafeteria'}</div></div></article>)}
      </div></section>
      <section className="benefit-section"><div><span className="section-kicker">Built for everyone</span><h2>One platform. Better breaks.</h2></div><div className="benefit-grid"><div><Users/><h3>For students</h3><p>Save time, track every order, and never miss a break schedule.</p></div><div><Store/><h3>For shop owners</h3><p>Manage preparation capacity and serve customers more efficiently.</p></div><div><BarChart3/><h3>For administrators</h3><p>Monitor sales, activity and food operations across the campus.</p></div></div></section>
    </main>
    <footer><Logo light/><p>Skip the Queue. Savor Your Break!</p><div>© 2026 CampusBite</div></footer>
  </>;
}

function AuthPage({ mode, roleHint }) {
  const { login, register, registerWorker, loading, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', phone:'', shopId:'', password:'', department:'Computer Science', year:'2nd Year', section:'A', registerNumber:'' });
  const [shops, setShops] = useState([]);
  const [error, setError] = useState('');
  const isWorker = roleHint === 'worker';
  const isWorkerRegistration = isWorker && mode === 'register';
  useEffect(() => {
    if (isWorkerRegistration) api('/catalog/shops').then(setShops).catch(err => setError(err.message));
  }, [isWorkerRegistration]);
  if (user) return <Navigate to={user.role === 'owner' ? '/owner' : user.role === 'admin' ? '/admin' : '/student'} />;
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const logged = mode === 'login'
        ? await login(isWorker ? { phone: form.phone, password: form.password } : { email: form.email, password: form.password })
        : isWorker
          ? await registerWorker({ name: form.name, shopId: form.shopId, phone: form.phone, password: form.password })
          : await register({...form, role:'student'});
      if (isWorker && logged.role !== 'owner') {
        setError('This login is for cafeteria workers. Use your worker phone number and password.');
        return;
      }
      navigate(logged.role === 'owner' ? (roleHint === 'worker' ? '/worker' : '/owner') : logged.role === 'admin' ? '/admin' : '/student');
    } catch (err) { setError(err.message); }
  }
  return <div className="auth-page"><div className="auth-brand"><Logo/><div><div className="auth-art"><img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=85" alt="Fresh campus meal"/></div><h2>{isWorker ? 'Prepare faster.' : 'Good food.'}<br/>{isWorker ? 'Serve smarter.' : 'Better breaks.'}</h2></div></div><div className="auth-form-wrap"><div className="auth-form"><NavLink to="/" className="auth-back">← Back to home</NavLink><span className="section-kicker">{isWorker ? 'Cafeteria worker portal' : mode === 'login' ? 'Welcome back' : 'Join CampusBite'}</span><h1>{isWorkerRegistration ? 'Create worker account' : mode === 'login' ? (isWorker ? 'Worker login' : 'Log in to your account') : 'Create student account'}</h1><p>{isWorkerRegistration ? 'Register your shop and start managing incoming orders.' : mode === 'login' ? (isWorker ? 'Use your phone number to view and manage your shop orders.' : 'Continue to your campus food dashboard.') : 'Pre-order food and save time on every break.'}</p>
    {error && <div className="alert">{error}</div>}
    <form onSubmit={submit}>
      {mode === 'register' && <label>{isWorker ? 'Worker name' : 'Full name'}<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}
      {isWorkerRegistration && <label>Shop name<select required value={form.shopId} onChange={e=>setForm({...form,shopId:e.target.value})}><option value="">Select your cafeteria shop</option>{shops.map(shop=><option key={shop._id} value={shop._id}>{shop.name}</option>)}</select></label>}
      {isWorker ? <label>Phone number<input type="tel" required placeholder="+91 98765 43210" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label> : mode === 'register' ? <><div className="form-row"><label>Register number<input required value={form.registerNumber} onChange={e=>setForm({...form,registerNumber:e.target.value})}/></label><label>Department<select value={form.department} onChange={e=>setForm({...form,department:e.target.value})}><option>Computer Science</option><option>Mechanical</option><option>Electrical</option><option>Commerce</option></select></label></div><div className="form-row"><label>Year<select value={form.year} onChange={e=>setForm({...form,year:e.target.value})}><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select></label><label>Section<input value={form.section} onChange={e=>setForm({...form,section:e.target.value})}/></label></div><label>University email<input type="email" required placeholder="name@campusbite.edu" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label></> : <label>University email<input type="email" required placeholder="name@campusbite.edu" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>}
      <label>Password<input type="password" required minLength={8} placeholder="Minimum 8 characters" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
      <button className="btn btn-primary btn-block" disabled={loading || (isWorkerRegistration && shops.length === 0)}>{loading ? 'Please wait…' : isWorkerRegistration ? 'Create worker account' : mode === 'login' ? 'Log in' : 'Create account'}<ArrowRight size={18}/></button>
    </form><p className="auth-switch">{isWorker ? (mode === 'login' ? 'New cafeteria worker?' : 'Already registered?') : mode === 'login' ? 'New to CampusBite?' : 'Already have an account?'} <NavLink to={isWorker ? (mode === 'login' ? '/worker-register' : '/worker-login') : mode === 'login' ? '/register' : '/login'}>{isWorker ? (mode === 'login' ? 'Create worker account' : 'Worker login') : mode === 'login' ? 'Create account' : 'Log in'}</NavLink></p>
  </div></div></div>;
}

function StudentDashboard() {
  const { user } = useAuth();
  const [shops,setShops]=useState([]); const [orders,setOrders]=useState([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{Promise.all([api('/catalog/shops'),api('/orders/my')]).then(([s,o])=>{setShops(s);setOrders(o)}).catch(()=>{}).finally(()=>setLoading(false))},[]);
  const active=orders.filter(o=>o.status!== 'Collected');
  return <DashboardLayout title={`Good morning, ${user.name.split(' ')[0]} 👋`} role="student"><div className="search-banner"><Search/><input placeholder="Search shops or food…"/><button>Search</button></div>
    {loading ? <PageLoader/> : <>
      <div className="metric-grid"><div className="metric-card"><span className="metric-icon orange"><ShoppingBag/></span><div><small>Active orders</small><b>{active.length}</b></div></div><div className="metric-card"><span className="metric-icon blue"><Clock3/></span><div><small>Upcoming</small><b>{active.filter(o=>o.collectionDate).length}</b></div></div><div className="metric-card"><span className="metric-icon green"><PackageCheck/></span><div><small>Completed</small><b>{orders.filter(o=>o.status==='Collected').length}</b></div></div></div>
      <div className="section-row"><h2>Available cafeterias</h2><NavLink to="/shops">View all <ChevronRight/></NavLink></div><div className="shop-grid compact">{shops.slice(0,4).map(s=><NavLink to={`/shop/${s._id}`} className="shop-card" key={s._id}><div className="shop-image"><img src={s.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=700&q=80'} alt={s.name}/><span className="open-badge">Open</span></div><div className="shop-content"><h3>{s.name}</h3><p>{s.description}</p></div></NavLink>)}</div>
      <div className="section-row"><h2>Current orders</h2></div>{active.length ? <div className="order-list">{active.slice(0,3).map(o=><OrderCard order={o} key={o._id}/>)}</div>:<div className="empty-state"><ShoppingBag/><h3>No active orders</h3><p>Your confirmed orders will appear here.</p><NavLink className="btn btn-primary" to="/shops">Browse food</NavLink></div>}
    </>}
  </DashboardLayout>;
}

function Shops() {
  const [shops,setShops]=useState([]); const [q,setQ]=useState('');
  useEffect(()=>{api('/catalog/shops').then(setShops).catch(()=>setShops([]))},[]);
  const filtered=shops.filter(s=>`${s.name} ${s.description}`.toLowerCase().includes(q.toLowerCase()));
  return <DashboardLayout title="Cafeteria shops" role="student"><div className="toolbar"><div className="search-inline"><Search/><input placeholder="Search cafeterias" value={q} onChange={e=>setQ(e.target.value)}/></div></div><div className="shop-grid">{filtered.map(s=><NavLink to={`/shop/${s._id}`} className="shop-card" key={s._id}><div className="shop-image"><img src={s.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=700&q=80'} alt={s.name}/><span className="open-badge">Open</span></div><div className="shop-content"><h3>{s.name}</h3><p>{s.description}</p><div><Clock3 size={15}/>{s.openingTime} – {s.closingTime}</div></div></NavLink>)}</div></DashboardLayout>;
}

function MenuPage() {
  const { shopId }=useParams(); const [data,setData]=useState(null); const [category,setCategory]=useState('All'); const [sort,setSort]=useState('popular'); const [cart,setCart]=useState([]);
  useEffect(()=>{api(`/catalog/shops/${shopId}/menu`).then(setData).catch(()=>setData(null))},[shopId]);
  const categories=['All','Breakfast','Lunch','Snacks','Beverages','Fast Food','Desserts'];
  let items=data?.items?.filter(i=>category==='All'||i.category===category)||[];
  if(sort==='low') items=[...items].sort((a,b)=>a.price-b.price); if(sort==='high') items=[...items].sort((a,b)=>b.price-a.price);
  function add(item){setCart(v=>{const found=v.find(x=>x.foodId===item._id); return found?v.map(x=>x.foodId===item._id?{...x,quantity:Math.min(x.quantity+1,item.quantity)}:x):[...v,{foodId:item._id,quantity:1}]})}
  async function goCart(){localStorage.setItem('campusbite_pending_cart',JSON.stringify({shopId,items:cart}));window.location.href='/cart'}
  if(!data) return <DashboardLayout title="Menu" role="student"><PageLoader/></DashboardLayout>;
  return <DashboardLayout title={data.shop.name} role="student"><div className="menu-hero"><img src={data.shop.image || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80'} alt=""/><div><span className="open-badge">Open</span><h2>{data.shop.name}</h2><p>{data.shop.description}</p><small><MapPin/> {data.shop.location} · <Clock3/> {data.shop.openingTime}–{data.shop.closingTime}</small></div></div>
    <div className="toolbar"><div className="category-pills">{categories.map(c=><button className={category===c?'active':''} onClick={()=>setCategory(c)} key={c}>{c}</button>)}</div><select value={sort} onChange={e=>setSort(e.target.value)}><option value="popular">Most popular</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div>
    <div className="food-grid">{items.map(item=><article className="food-card" key={item._id}><img src={item.image || 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=700&q=80'} alt={item.name}/><div className="food-info"><span className="category">{item.category}</span><h3>{item.name}</h3><p>{item.description}</p><div className="food-bottom"><div><b>₹{item.price}</b><small className={item.quantity<5?'limited':'available'}>{item.quantity<5?'Limited stock':`${item.quantity} available`}</small></div><button className="add-button" disabled={!item.available||item.quantity===0} onClick={()=>add(item)}><Plus/> Add</button></div></div></article>)}</div>
    {cart.length>0&&<button className="cart-float" onClick={goCart}><span>{cart.reduce((n,x)=>n+x.quantity,0)} items</span><b>View cart <ChevronRight/></b></button>}
  </DashboardLayout>;
}

function CartPage(){
  const navigate=useNavigate(); const [pending,setPending]=useState(()=>{try{return JSON.parse(localStorage.getItem('campusbite_pending_cart'))}catch{return null}});
  const [detail,setDetail]=useState(null); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [time,setTime]=useState('11:05'); const [slots,setSlots]=useState([]); const [loading,setLoading]=useState(false); const [error,setError]=useState('');
  useEffect(()=>{if(pending){api(`/catalog/shops/${pending.shopId}/menu`).then(setDetail).catch(()=>setError('Unable to load cart'));api(`/slots/${pending.shopId}?date=${date}`).then(setSlots).catch(()=>setSlots([]));}},[pending,date]);
  const total=useMemo(()=>detail?.items?.filter(i=>pending?.items.some(x=>x.foodId===i._id)).reduce((n,i)=>n+i.price*(pending.items.find(x=>x.foodId===i._id)?.quantity||0),0)||0,[detail,pending]);
  const tax=total*.05;
  async function checkout(){
    if(!pending||!pending.items.length)return setError('Your cart is empty');
    setLoading(true);setError('');
    try{
      await api('/cart',{method:'PUT',body:JSON.stringify({shopId:pending.shopId,items:pending.items,collectionDate:date,collectionTime:time})});
      if (!import.meta.env.VITE_RAZORPAY_KEY_ID) {
        const order = await api('/orders/demo-checkout', { method: 'POST', body: '{}' });
        localStorage.removeItem('campusbite_pending_cart');
        navigate('/student/orders', { state: { order, demoPayment: true } });
        return;
      }
      const payment=await api('/orders/create-payment',{method:'POST',body:'{}'});
      await loadRazorpay();
      const rzp=new window.Razorpay({key:payment.keyId,amount:payment.amount,currency:payment.currency,name:'CampusBite',description:`Collection at ${time}`,order_id:payment.razorpayOrderId,handler:async response=>{
        try{const order=await api('/orders/verify-payment',{method:'POST',body:JSON.stringify(response)});localStorage.removeItem('campusbite_pending_cart');navigate('/student/orders',{state:{order}})}catch(e){setError(e.message)}
      },prefill:{},theme:{color:'#FF6B35'},modal:{ondismiss:()=>{api('/orders/cancel-payment',{method:'POST',body:JSON.stringify({razorpayOrderId:payment.razorpayOrderId})}).catch(e=>setError(e.message));setLoading(false)} }});
      rzp.open();
    }catch(e){setError(e.message)}finally{setLoading(false)}
  }
  function remove(id){const next={...pending,items:pending.items.filter(i=>i.foodId!==id)};setPending(next);localStorage.setItem('campusbite_pending_cart',JSON.stringify(next))}
  if(!pending)return <DashboardLayout title="Shopping cart" role="student"><div className="empty-state"><ShoppingBag/><h3>Your cart is empty</h3><NavLink to="/shops" className="btn btn-primary">Browse shops</NavLink></div></DashboardLayout>;
  return <DashboardLayout title="Shopping cart" role="student"><div className="checkout-layout"><div className="checkout-main"><section className="panel"><h2>Order items</h2>{detail?.items?.filter(i=>pending.items.some(x=>x.foodId===i._id)).map(item=>{const row=pending.items.find(x=>x.foodId===item._id);return <div className="cart-row" key={item._id}><img src={item.image} alt={item.name}/><div><h3>{item.name}</h3><span>₹{item.price}</span></div><div className="quantity">Qty {row.quantity}</div><b>₹{item.price*row.quantity}</b><button className="icon-button" onClick={()=>remove(item._id)}><Trash2/></button></div>})}</section><section className="panel"><h2>Collection schedule</h2><div className="form-row"><label>Collection date<input type="date" min={new Date().toISOString().slice(0,10)} value={date} onChange={e=>setDate(e.target.value)}/></label><label>Break-time collection<select value={time} onChange={e=>setTime(e.target.value)}>{slots.map(s=><option disabled={!s.available} key={s.time} value={s.time}>{s.time} · {s.available?`${s.capacity-s.booked} spots left`:'Full'}</option>)}</select></label></div><div className="break-note"><Clock3/><div><b>Smart break-time suggestion</b><small>Based on Computer Science, 2nd Year · 11:00–11:15 AM</small></div></div></section></div><aside className="order-summary"><h2>Order summary</h2><div className="summary-shop"><Store/><div><small>Selected shop</small><b>{detail?.shop?.name}</b></div></div><div className="summary-lines"><div><span>Subtotal</span><b>₹{total.toFixed(2)}</b></div><div><span>Tax & charges (5%)</span><b>₹{tax.toFixed(2)}</b></div><div className="summary-total"><span>Total</span><b>₹{(total+tax).toFixed(2)}</b></div></div>{error&&<div className="alert">{error}</div>}<button className="btn btn-primary btn-block" disabled={loading} onClick={checkout}>{loading?'Processing payment…':<>Pay ₹{(total+tax).toFixed(2)} <CreditCard/></>}</button><small className="secure-note">{import.meta.env.VITE_RAZORPAY_KEY_ID?'Secured by Razorpay Test Mode':'Demo online payment · order appears in worker dashboard before payment confirmation'}</small></aside></div></DashboardLayout>;
}

function loadRazorpay(){return new Promise((resolve,reject)=>{if(window.Razorpay)return resolve();const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=resolve;s.onerror=()=>reject(new Error('Razorpay checkout could not be loaded'));document.body.appendChild(s)})}

function OrderCard({order}){const steps=['Payment Successful','Order Received','Preparing','Ready for Collection','Collected'];const index=steps.indexOf(order.status);return <article className="order-card"><div className="order-card-head"><div><small>{order.orderId}</small><h3>{order.shop?.name}</h3></div><span className="status-pill">{order.status}</span></div><div className="progress-track">{steps.map((s,i)=><div className={i<=index?'done':''} key={s}><span>{i<=index?<Check/>:i+1}</span><small>{i===3?'Ready':i===4?'Collected':s.replace('Payment Successful','Paid')}</small></div>)}</div><div className="order-meta"><span><Clock3/> {order.collectionDate} · {order.collectionTime}</span><b>₹{order.totalAmount}</b></div></article>}

function StudentOrders(){
  const [orders,setOrders]=useState([]);const [socket,setSocket]=useState(null);const {user}=useAuth();
  useEffect(()=>{api('/orders/my').then(setOrders).catch(()=>setOrders([]));const s=io(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000');s.emit('room:join',{role:'student',id:user.id});s.on('order:update',updated=>setOrders(v=>v.map(o=>o._id===updated._id?updated:o)));setSocket(s);return()=>{s.disconnect()}},[user.id]);
  return <DashboardLayout title="My orders" role="student"><div className="order-list">{orders.length?orders.map(o=><article className="order-card" key={o._id}><div className="order-card-head"><div><small>{o.orderId}</small><h3>{o.shop?.name}</h3></div><span className="status-pill">{o.status}</span></div><OrderCard order={o}/><div className="receipt-row"><div className="qr-box"><QRCodeSVG value={o.token} size={72}/></div><div><small>Digital collection token</small><b>{o.token}</b><p>{o.items?.map(i=>`${i.quantity}× ${i.name}`).join(', ')}</p></div></div></article>):<div className="empty-state"><PackageCheck/><h3>No order history</h3><p>Your receipts and digital tokens will appear here.</p></div>}</div></DashboardLayout>
}

function upsertOrder(orders, incoming){
  return orders.some(order=>order._id===incoming._id)
    ? orders.map(order=>order._id===incoming._id?incoming:order)
    : [incoming,...orders];
}

function PaymentBadge({status}){
  const label=status==='paid'?'Done':status==='failed'?'Failed':'Pending';
  return <span className={`payment-badge ${status||'pending'}`}>Payment: {label}</span>;
}

function OwnerOrderDetails({order}){
  return <div className="worker-order-details">
    <div className="worker-order-heading"><b>{order.orderId}</b><PaymentBadge status={order.paymentStatus}/></div>
    <p><b>Student ID:</b> {order.student?.registerNumber || 'Not provided'}</p>
    <p><b>Student:</b> {order.student?.name || 'Student'}</p>
    <p><b>Order:</b> {order.items?.map(item=>`${item.quantity}× ${item.name}`).join(', ')}</p>
    <p><b>Collection:</b> {order.collectionDate} · {order.collectionTime}</p>
    <p><b>Total:</b> ₹{Number(order.totalAmount||0).toFixed(2)}</p>
  </div>;
}

function OwnerDashboard(){
  const {user}=useAuth();const [orders,setOrders]=useState([]);const [loading,setLoading]=useState(true);
  useEffect(()=>{
    api('/orders/shop').then(setOrders).catch(()=>setOrders([])).finally(()=>setLoading(false));
    const socket=io(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000');
    socket.emit('room:join',{role:'owner',shop:user.shop});
    socket.on('order:new',order=>setOrders(current=>upsertOrder(current,order)));
    socket.on('order:update',order=>setOrders(current=>upsertOrder(current,order)));
    return()=>socket.disconnect();
  },[user.shop]);
  async function status(id,status){const updated=await api(`/orders/${id}/status`,{method:'PATCH',body:JSON.stringify({status})});setOrders(v=>v.map(o=>o._id===id?updated:o))}
  const pending=orders.filter(o=>o.status!=='Collected');
  return <DashboardLayout title="Shop overview" role="owner">{loading?<PageLoader/>:<><div className="metric-grid"><div className="metric-card"><span className="metric-icon orange"><ShoppingBag/></span><div><small>Total orders</small><b>{orders.length}</b></div></div><div className="metric-card"><span className="metric-icon blue"><Clock3/></span><div><small>Pending</small><b>{pending.length}</b></div></div><div className="metric-card"><span className="metric-icon green"><CreditCard/></span><div><small>Today's revenue</small><b>₹{orders.filter(o=>o.paymentStatus==='paid').reduce((n,o)=>n+o.totalAmount,0).toFixed(0)}</b></div></div></div><div className="section-row"><h2>Incoming orders</h2><NavLink to="/owner/orders">View all <ChevronRight/></NavLink></div><div className="owner-orders">{orders.slice(0,5).map(o=><article className="owner-order" key={o._id}><OwnerOrderDetails order={o}/><div><span className="status-pill">{o.status}</span>{o.paymentStatus==='paid'&&['Payment Successful','Order Received'].includes(o.status)&&<button onClick={()=>status(o._id,'Preparing')}>Start preparing</button>}{o.paymentStatus==='paid'&&o.status==='Preparing'&&<button onClick={()=>status(o._id,'Ready for Collection')}>Mark ready</button>}{o.paymentStatus==='paid'&&o.status==='Ready for Collection'&&<button onClick={()=>status(o._id,'Collected')}>Mark collected</button>}</div></article>)}</div></>}</DashboardLayout>
}

function OwnerOrders(){const {user}=useAuth();const [orders,setOrders]=useState([]);const [token,setToken]=useState('');const [error,setError]=useState('');
useEffect(()=>{
  api('/orders/shop').then(setOrders).catch(e=>setError(e.message));
  const socket=io(import.meta.env.VITE_SOCKET_URL||'http://localhost:5000');
  socket.emit('room:join',{role:'owner',shop:user.shop});
  socket.on('order:new',order=>setOrders(current=>upsertOrder(current,order)));
  socket.on('order:update',order=>setOrders(current=>upsertOrder(current,order)));
  return()=>socket.disconnect();
},[user.shop]);
async function collect(e){e.preventDefault();try{const o=await api(`/orders/collect/${encodeURIComponent(token)}`,{method:'POST'});setOrders(v=>v.map(x=>x._id===o._id?o:x));setToken('')}catch(e){alert(e.message)}}
return <DashboardLayout title="Incoming orders" role="owner">{error&&<div className="alert">{error}</div>}{orders.some(order=>order.paymentStatus==='paid'&&order.status!=='Collected')&&<form className="scan-box" onSubmit={collect}><QrCode/><input placeholder="Enter or scan collection token" value={token} onChange={e=>setToken(e.target.value)}/><button className="btn btn-primary">Verify & collect</button></form>}<div className="owner-orders">{orders.map(o=><article className="owner-order" key={o._id}><OwnerOrderDetails order={o}/><span className="status-pill">{o.status}</span></article>)}</div>{orders.length===0&&!error&&<div className="empty-state"><ShoppingBag/><h3>No incoming orders</h3><p>New orders will appear here with payment status and pickup details.</p></div>}</DashboardLayout>
}

function OwnerMenu(){
 const {user}=useAuth();const [items,setItems]=useState([]);const [form,setForm]=useState({name:'',description:'',price:'',quantity:'',category:'Snacks'});
 useEffect(()=>{if(user.shop)api(`/catalog/shops/${user.shop}/menu`).then(d=>setItems(d.items)).catch(()=>{})},[user.shop]);
 async function add(e){e.preventDefault();if(!user.shop)return;const item=await api(`/catalog/shops/${user.shop}/menu`,{method:'POST',body:JSON.stringify({...form,price:Number(form.price),quantity:Number(form.quantity)})});setItems(v=>[...v,item]);setForm({name:'',description:'',price:'',quantity:'',category:'Snacks'})}
 async function toggle(item){const updated=await api(`/catalog/menu/${item._id}`,{method:'PATCH',body:JSON.stringify({available:!item.available})});setItems(v=>v.map(i=>i._id===item._id?updated:i))}
 return <DashboardLayout title="Menu management" role="owner"><div className="menu-admin"><form className="panel" onSubmit={add}><h2>Add menu item</h2><div className="form-row"><label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Breakfast</option><option>Lunch</option><option>Snacks</option><option>Beverages</option><option>Fast Food</option><option>Desserts</option></select></label></div><label>Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><div className="form-row"><label>Price<input type="number" required min="1" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>Quantity<input type="number" required min="0" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label></div><button className="btn btn-primary">Add item</button></form><div className="menu-table">{items.map(i=><article key={i._id}><img src={i.image||'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=300&q=80'} alt={i.name}/><div><h3>{i.name}</h3><p>₹{i.price} · {i.quantity} in stock</p></div><button className={`toggle ${i.available?'on':''}`} onClick={()=>toggle(i)}><span/></button></article>)}</div></div></DashboardLayout>
}

function AdminDashboard(){
 const [data,setData]=useState(null);
 useEffect(()=>{api('/admin/overview').then(setData).catch(()=>setData(null))},[]);
 const chart=[{name:'Mon',sales:4200},{name:'Tue',sales:6800},{name:'Wed',sales:5100},{name:'Thu',sales:7600},{name:'Fri',sales:9200},{name:'Sat',sales:6100},{name:'Sun',sales:3900}];
 return <DashboardLayout title="Admin overview" role="admin">{!data?<PageLoader/>:<><div className="metric-grid four"><div className="metric-card"><span className="metric-icon orange"><Users/></span><div><small>Students</small><b>{data.students}</b></div></div><div className="metric-card"><span className="metric-icon blue"><Store/></span><div><small>Active shops</small><b>{data.shops}</b></div></div><div className="metric-card"><span className="metric-icon green"><ShoppingBag/></span><div><small>Total orders</small><b>{data.orders}</b></div></div><div className="metric-card"><span className="metric-icon purple"><CreditCard/></span><div><small>Platform revenue</small><b>₹{data.revenue.toFixed(0)}</b></div></div></div><div className="analytics-grid"><section className="panel"><h2>Weekly revenue</h2><ResponsiveContainer width="100%" height={260}><LineChart data={chart}><XAxis dataKey="name"/><YAxis/><Tooltip/><Line type="monotone" dataKey="sales" stroke="#FF6B35" strokeWidth={3}/></LineChart></ResponsiveContainer></section><section className="panel"><h2>Shop-wise sales</h2><ResponsiveContainer width="100%" height={260}><BarChart data={Object.entries(data.shopSales||{}).map(([name,sales])=>({name:name.replace('Shop',''),sales}))}><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="sales" fill="#172554" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></section></div></>}
 </DashboardLayout>
}

function AdminUsers(){const [users,setUsers]=useState([]);useEffect(()=>{api('/admin/users').then(setUsers).catch(()=>{})},[]);async function toggle(u){const updated=await api(`/admin/users/${u._id}`,{method:'PATCH',body:JSON.stringify({active:!u.active})});setUsers(v=>v.map(x=>x._id===u._id?updated:x))}return <DashboardLayout title="User management" role="admin"><div className="table-panel"><table><thead><tr><th>User</th><th>Role</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><b>{u.name}</b></td><td><span className="role-tag">{u.role}</span></td><td>{u.email}</td><td><span className={`status-dot ${u.active?'':'off'}`}>{u.active?'Active':'Inactive'}</span></td><td><button className="small-button" onClick={()=>toggle(u)}>{u.active?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div></DashboardLayout>}
function AdminOrders(){const [orders,setOrders]=useState([]);useEffect(()=>{api('/admin/orders').then(setOrders).catch(()=>{})},[]);return <DashboardLayout title="All orders" role="admin"><div className="table-panel"><table><thead><tr><th>Order</th><th>Student</th><th>Shop</th><th>Collection</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map(o=><tr key={o._id}><td><b>{o.orderId}</b></td><td>{o.student?.name}</td><td>{o.shop?.name}</td><td>{o.collectionDate} · {o.collectionTime}</td><td>₹{o.totalAmount}</td><td><span className="status-pill">{o.status}</span></td></tr>)}</tbody></table></div></DashboardLayout>}
function AdminShops(){const [shops,setShops]=useState([]);useEffect(()=>{api('/catalog/shops').then(setShops).catch(()=>{})},[]);async function toggle(s){const updated=await api(`/catalog/shops/${s._id}`,{method:'PATCH',body:JSON.stringify({active:!s.active})});setShops(v=>v.map(x=>x._id===s._id?updated:x))}return <DashboardLayout title="Cafeteria shops" role="admin"><div className="shop-grid">{shops.map(s=><article className="shop-card" key={s._id}><div className="shop-image"><img src={s.image||'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=700&q=80'} alt={s.name}/><span className={s.active?'open-badge':'closed-badge'}>{s.active?'Active':'Inactive'}</span></div><div className="shop-content"><h3>{s.name}</h3><p>{s.location}</p><button className="small-button" onClick={()=>toggle(s)}>{s.active?'Deactivate':'Activate'}</button></div></article>)}</div></DashboardLayout>}

export default function App(){
 return <Routes>
  <Route path="/" element={<Landing/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/>
  <Route path="/worker-login" element={<AuthPage mode="login" roleHint="worker"/>}/><Route path="/worker-register" element={<AuthPage mode="register" roleHint="worker"/>}/>
  <Route path="/student" element={<Protected roles={['student']}><StudentDashboard/></Protected>}/><Route path="/shops" element={<Protected roles={['student']}><Shops/></Protected>}/><Route path="/shop/:shopId" element={<Protected roles={['student']}><MenuPage/></Protected>}/><Route path="/cart" element={<Protected roles={['student']}><CartPage/></Protected>}/><Route path="/student/orders" element={<Protected roles={['student']}><StudentOrders/></Protected>}/>
  <Route path="/owner" element={<Protected roles={['owner']}><OwnerDashboard/></Protected>}/><Route path="/owner/orders" element={<Protected roles={['owner']}><OwnerOrders/></Protected>}/><Route path="/owner/menu" element={<Protected roles={['owner']}><OwnerMenu/></Protected>}/>
  <Route path="/worker" element={<Protected roles={['owner']}><OwnerDashboard/></Protected>}/><Route path="/worker/orders" element={<Protected roles={['owner']}><OwnerOrders/></Protected>}/><Route path="/worker/menu" element={<Protected roles={['owner']}><OwnerMenu/></Protected>}/>
  <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard/></Protected>}/><Route path="/admin/users" element={<Protected roles={['admin']}><AdminUsers/></Protected>}/><Route path="/admin/orders" element={<Protected roles={['admin']}><AdminOrders/></Protected>}/><Route path="/admin/shops" element={<Protected roles={['admin']}><AdminShops/></Protected>}/>
  <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>
}
