import {Portal32} from './Office32'
import {connect,role,demo} from './utils/cloud';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

void connect().then(()=>createRoot(document.getElementById('root')!).render(role==='blocked'?<Portal32/>:!demo&&['blocked','unavailable'].includes(role)?<div className='p-8'>Ekip erişimi doğrulanamadı. Oturumunuzu ve erişim yetkinizi kontrol edin. <button className='underline' onClick={()=>location.reload()}>Yeniden dene</button></div>:<App />));
