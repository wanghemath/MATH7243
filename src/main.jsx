import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BookOpen,Box,ChevronRight,ArrowLeft,ArrowRight,Menu,X,ExternalLink} from 'lucide-react';
import book from './data/book.json';
import Lab,{labDefinitions} from './Labs';
import {loadBookDocument} from './bookDocument';
import 'katex/dist/katex.min.css';
import './style.css';

const examples=book.chapters.flatMap(c=>c.examples.map(e=>({...e,chapter:c})));
const parseRoute=()=>{const [type,id]=location.hash.slice(2).split('/');return type==='book'&&examples.some(e=>e.id===id)?{type,id}:type==='lab'&&labDefinitions.some(e=>e.id===id)?{type,id}:{type:'lab',id:'projection'};};
function App(){
  const [route,setRoute]=useState(parseRoute),[navOpen,setNavOpen]=useState(false),[view,setView]=useState('example');
  const activeLab=route.type==='lab'?labDefinitions.find(l=>l.id===route.id):null;
  const activeExample=examples.find(e=>e.id===(activeLab?.example||route.id));
  const [chapterId,setChapterId]=useState(activeExample.chapter.number);
  useEffect(()=>{const listen=()=>{const r=parseRoute();setRoute(r);setView('example');setNavOpen(false);window.scrollTo(0,0);};window.addEventListener('hashchange',listen);return()=>window.removeEventListener('hashchange',listen);},[]);
  useEffect(()=>{setChapterId(activeExample.chapter.number);document.title=`${activeLab?.title||activeExample.title.replace(/Interactive example \d+: /i,'')} | ML1 Section Lab`;},[route.id]);
  const navigate=(type,id)=>{location.hash=`/${type}/${id}`;};
  const index=examples.findIndex(e=>e.id===activeExample.id);
  return <div className="app"><header className="topbar"><button className="icon-button mobile-menu" aria-label="Open chapter navigation" onClick={()=>setNavOpen(!navOpen)}>{navOpen?<X size={20}/>:<Menu size={20}/>}</button><a href="#/lab/projection" className="brand"><span className="brand-mark">M1</span><span>Machine Learning 1<small>SECTION LAB</small></span></a><span className="edition">28 chapters <span>/</span> 83 book examples</span><a className="source-link" href="https://maal-machine-learning-one.wanghemath.chatgpt.site" target="_blank" rel="noreferrer">Full book <ExternalLink size={15}/></a></header>{navOpen&&<button className="nav-backdrop" aria-label="Close chapter navigation" onClick={()=>setNavOpen(false)}/>}
  <aside className={`sidebar ${navOpen?'open':''}`} aria-label="Chapter navigation"><div className="sidebar-heading"><Box size={17}/><h2>3D studies</h2></div><nav aria-label="3D studies">{labDefinitions.map(l=><a key={l.id} href={`#/lab/${l.id}`} className={`lab-link ${activeLab?.id===l.id?'selected':''}`}><span>{l.title}<small>Book §{l.number}</small></span><ChevronRight size={16}/></a>)}</nav><div className="sidebar-heading book-heading"><BookOpen size={17}/><h2>Book sections</h2></div><nav aria-label="Book sections">{book.parts.map(part=><div className="chapter-group" key={part.id}><div className="part-label">{part.title.replace(/^Part [IVX]+\. /,'')}</div>{book.chapters.filter(c=>c.partId===part.id).map(c=><div key={c.number}><button className={`chapter-button ${chapterId===c.number?'expanded-chapter':''}`} onClick={()=>setChapterId(chapterId===c.number?null:c.number)} aria-expanded={chapterId===c.number}><span>{c.title}</span><ChevronRight size={15}/></button>{chapterId===c.number&&<div className="section-links">{c.examples.map(e=><a key={e.id} href={`#/book/${e.id}`} className={route.id===e.id?'selected':''}><small>§{e.number}{e.original3d?' · 3D':''}</small>{e.title.replace(/Interactive example \d+: /i,'')}</a>)}</div>}</div>)}</div>)}</nav><footer className="sidebar-footer">He Wang · Machine Learning 1</footer></aside>
  <main className="main"><div className="breadcrumbs">{activeExample.chapter.title}</div><div className="page-heading"><div><div className="eyebrow">{activeLab?'3D EXTENSION':'BOOK EXAMPLE'} <span>·</span> §{activeLab?.number||activeExample.number}</div><h1>{activeLab?.title||activeExample.title.replace(/Interactive example \d+: /i,'')}</h1>{activeLab&&<p>{activeLab.subtitle}</p>}</div><span className="section-marker">§{activeLab?.number||activeExample.number}</span></div>
  <div className="view-tabs" role="tablist" aria-label="Section view"><button role="tab" aria-selected={view==='example'} onClick={()=>setView('example')}>{activeLab?'3D exploration':'Original example'}</button><button role="tab" aria-selected={view==='context'} onClick={()=>setView('context')}>Book mathematics{(activeLab?.contextNumber||activeExample.contextNumber)&&<small> §{activeLab?.contextNumber||activeExample.contextNumber}</small>}</button>{activeLab&&<button role="tab" aria-selected={view==='original'} onClick={()=>setView('original')}>Original example <small>§{activeExample.number}</small></button>}</div>
  {view==='example'&&activeLab?<Lab id={activeLab.id}/>:<BookFrame key={`${activeExample.id}-${view}`} id={view==='context'&&activeLab?activeLab.id:activeExample.id} context={view==='context'} title={view==='context'?`Book mathematics §${activeLab?.contextNumber||activeExample.contextNumber}`:activeExample.title}/>}
  {!activeLab&&labDefinitions.filter(l=>l.chapter===activeExample.chapter.number).map(l=><a key={l.id} className="related-lab" href={`#/lab/${l.id}`}><Box size={20}/><span>3D extension: {l.title}</span><ArrowRight size={18}/></a>)}
  <footer className="section-footer"><button className="text-button" disabled={index===0} onClick={()=>navigate('book',examples[index-1].id)}><ArrowLeft size={16}/>Previous example</button><a href={activeExample.chapter.chapterUrl} target="_blank" rel="noreferrer">Book source <ExternalLink size={13}/></a><button className="text-button" disabled={index===examples.length-1} onClick={()=>navigate('book',examples[index+1].id)}>Next example<ArrowRight size={16}/></button></footer></main></div>;
}
function BookFrame({id,context,title}){
  const frame=useRef(null),[height,setHeight]=useState(700),[loading,setLoading]=useState(true);
  const [document,setDocument]=useState(''),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;setLoading(true);setError(false);setDocument('');
    loadBookDocument(id,context).then(html=>{if(active)setDocument(html);}).catch(()=>{if(active){setError(true);setLoading(false);}});
    return()=>{active=false;};
  },[id,context,attempt]);
  useEffect(()=>{const listener=e=>{if(e.source!==frame.current?.contentWindow||e.data?.source!=='ml1-section-book')return;const h=Number(e.data.height);if(Number.isFinite(h))setHeight(Math.max(380,Math.min(18000,h+4)));};window.addEventListener('message',listener);return()=>window.removeEventListener('message',listener);},[]);
  return <div className="book-frame-wrap">{loading&&<div className="loading" role="status">Loading section…</div>}{error&&<div className="book-load-error" role="alert"><p>This section could not be loaded. Check your connection and try again.</p><button className="text-button" onClick={()=>setAttempt(value=>value+1)}>Try again</button></div>}{document&&<iframe ref={frame} title={title} srcDoc={document} sandbox="allow-scripts allow-downloads" style={{height}} onLoad={()=>setLoading(false)}/>}</div>;
}
createRoot(document.getElementById('root')).render(<App/>);
