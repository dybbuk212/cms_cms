import React from 'react';
import {hydrateRoot} from 'react-dom/client';
import SiteHeader from './SiteHeader.jsx';
import './styles.css';
const lang=document.documentElement.lang.startsWith('ar')?'ar':'fr';
const legalPage=location.pathname.split('/').filter(Boolean).at(-1).replace(/\.html$/,'')+'.html';
hydrateRoot(document.getElementById('legal-menu'),<SiteHeader lang={lang} legalPage={legalPage}/>);
