import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
window.__CABINET_MANUAL_MOUNT__=true;
Promise.all([import('./main.jsx'),import('./main-ar.jsx')]).then(([fr,ar])=>{
 function Preview(){
  const [lang,setLang]=useState('fr');
  useEffect(()=>{const update=e=>{const next=e.detail==='ar'?'ar':'fr';document.documentElement.lang=next+'-MA';document.documentElement.dir=next==='ar'?'rtl':'ltr';setLang(next);window.scrollTo(0,0);};window.addEventListener('cabinet-language',update);return()=>window.removeEventListener('cabinet-language',update);},[]);
  const Page=lang==='ar'?ar.App:fr.App;
  return <Page key={lang}/>;
 }
 createRoot(document.getElementById('root')).render(<Preview/>);
});
