import { FormEvent, useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { Practice, Stats } from './Practice';
import { Grammar } from './Grammar';

type Word={hanzi:string;pinyin:string;meaning_vi:string;level:string};
type Mark={box:number;at:string};
type Day={user_id:string;day:string;reviews:number};
type Person={id:string;display_name:string};
const GOAL=10, WAIT=[0,1,3,7,14];
const keyOf=(w:Word)=>`${w.level}|${w.hanzi}|${w.pinyin}`;
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
const before=(d:string)=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);
function streak(days:Set<string>){let d=today(),n=0;if(!days.has(d))d=before(d);while(days.has(d)){n++;d=before(d)}return n}
const say=(t:string,l:string)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=l;speechSynthesis.speak(u)};
const read=<T,>(k:string,d:T):T=>{try{return JSON.parse(localStorage.getItem(k)||'')}catch{return d}};
const KANA='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const ROMA='a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n'.split(' ');
const TABS=['Tổng quan','Tiếng Trung','Tiếng Nhật','Phòng học'];

export default function App(){
  const [uid,setUid]=useState<string|null>(supabase?null:'local');
  const [email,setEmail]=useState(''),[pass,setPass]=useState(''),[msg,setMsg]=useState('');
  const [tab,setTab]=useState(0),[words,setWords]=useState<Word[]>([]),[level,setLevel]=useState(()=>read('al-level','HSK 4'));
  const [marks,setMarks]=useState<Record<string,Mark>>({}),[days,setDays]=useState<Day[]>([]),[people,setPeople]=useState<Person[]>([]);
  const [card,setCard]=useState<Word|null>(null),[open,setOpen]=useState(false),[kata,setKata]=useState(false),[mode,setMode]=useState('nghe'),[ready,setReady]=useState(false);

  useEffect(()=>{fetch('/vocabulary.json').then(r=>r.json()).then((d:Word[])=>setWords([...new Map(d.map(w=>[keyOf(w),w])).values()])).catch(()=>setMsg('Chưa có public/vocabulary.json. Hãy chạy scripts/import_vocab.py.'))},[]);
  useEffect(()=>{if(!supabase)return;const {data}=supabase.auth.onAuthStateChange((_e,s)=>setUid(s?.user.id??null));return()=>data.subscription.unsubscribe()},[]);
  useEffect(()=>{setReady(false);setMarks({});setDays([]);setCard(null);if(!uid)return;load(uid)},[uid]);

  async function load(id:string){
    if(!supabase){setMarks(read('al-marks',{}));setDays(read('al-days',[]));setPeople([{id,display_name:'bạn'}]);setReady(true);return}
    const all:Record<string,Mark>={};
    for(let i=0;;i+=1000){
      const {data,error}=await supabase.from('word_marks').select('word_key,box,updated_at').eq('user_id',id).order('word_key').range(i,i+999);
      if(error){setMsg('Không tải được tiến độ: '+error.message);return}
      data.forEach(r=>{all[r.word_key]={box:r.box,at:r.updated_at}});
      if(data.length<1000)break;
    }
    const d=await supabase.from('study_days').select('user_id,day,reviews').order('day',{ascending:false}).limit(1000);
    const p=await supabase.from('profiles').select('id,display_name');
    if(d.error||p.error){setMsg('Không tải được dữ liệu: '+(d.error||p.error)!.message);return}
    setMarks(all);setDays(d.data);setPeople(p.data);setReady(true);
  }
  async function login(e:FormEvent){e.preventDefault();const r=await supabase!.auth.signInWithPassword({email,password:pass});setMsg(r.error?'Sai email hoặc mật khẩu, hoặc chưa kết nối được.':'');setPass('')}

  const LEVELS=[...new Set(words.map(w=>w.level))].sort();
  useEffect(()=>{localStorage.setItem('al-level',JSON.stringify(level))},[level]);
  const list=words.filter(w=>w.level===level);
  function pick(skip?:string,m=marks){
    const rest=list.filter(w=>keyOf(w)!==skip);
    const due=rest.find(w=>{const x=m[keyOf(w)];return x&&Date.now()-Date.parse(x.at)>=WAIT[x.box]*864e5});
    setCard(due||rest.find(w=>!m[keyOf(w)])||null);setOpen(false);
  }
  useEffect(()=>{if(ready)pick()},[ready,level,words]);

  async function answer(ok:boolean){
    if(!card||!uid)return;
    const k=keyOf(card),box=ok?Math.min((marks[k]?.box??0)+1,4):0,at=new Date().toISOString(),day=today();
    const row={user_id:uid,day,reviews:(days.find(d=>d.user_id===uid&&d.day===day)?.reviews??0)+1};
    const m={...marks,[k]:{box,at}},ds=[row,...days.filter(d=>!(d.user_id===uid&&d.day===day))];
    if(supabase){
      const a=await supabase.from('word_marks').upsert({user_id:uid,word_key:k,box,updated_at:at});
      const b=await supabase.from('study_days').upsert(row);
      if(a.error||b.error){setMsg('Chưa lưu được, thử lại nhé.');return}
    }else{localStorage.setItem('al-marks',JSON.stringify(m));localStorage.setItem('al-days',JSON.stringify(ds))}
    setMarks(m);setDays(ds);setMsg('');pick(k,m);
  }

  if(!uid)return <form className="login" onSubmit={login}><h1>安 AnLearn</h1>
    <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Mật khẩu<input type="password" required value={pass} onChange={e=>setPass(e.target.value)}/></label>
    <button className="solid">Đăng nhập</button><p role="alert">{msg}</p></form>;

  const me=people.find(p=>p.id===uid)?.display_name??'bạn';
  const doneDays=(id:string)=>new Set(days.filter(d=>d.user_id===id&&d.reviews>=GOAL).map(d=>d.day));
  const todayOf=(id:string)=>days.find(d=>d.user_id===id&&d.day===today())?.reviews??0;
  const shared=new Set([...doneDays(uid)].filter(d=>people.every(p=>doneDays(p.id).has(d))));
  const known=Object.values(marks).filter(x=>x.box>=3).length;

  const mine=doneDays(uid), run=streak(mine);
  const pct=(l:string)=>{const all=words.filter(w=>w.level===l);return all.length?Math.round(all.filter(w=>(marks[keyOf(w)]?.box??0)>=3).length*100/all.length):0};
  const monday=(()=>{const d=new Date(today());return Date.parse(today())-((d.getUTCDay()+6)%7)*864e5})();
  const week=['T2','T3','T4','T5','T6','T7','CN'].map((n,i)=>({n,ok:mine.has(new Date(monday+i*864e5).toISOString().slice(0,10))}));
  const bar=(v:number,c:string)=><div className={'bar '+c}><i style={{width:v+'%'}}/></div>;
  const badges:[string,string,boolean][]=[['🔥','Giữ chuỗi 7 ngày',run>=7],['📖','Thuộc 50 từ',known>=50],['🎯','Chuỗi chung 7 ngày',streak(shared)>=7]];

  return <div className="page">
    <nav><b>🌊 AnLearn<small>Học Trung – Học Nhật</small></b>{TABS.map((t,i)=><button key={t} className={tab===i?'on':''} onClick={()=>setTab(i)}>{t}</button>)}
      <span className="fire">🔥 Chuỗi {run} ngày</span>{supabase&&<button onClick={()=>supabase!.auth.signOut()}>Thoát</button>}</nav>
    {tab===0&&<header className="banner"><h1>Chào {me}! 👋</h1><p>Cùng chinh phục tiếng Trung và tiếng Nhật nhé!</p></header>}
    <div className="shell"><aside>{['🏠 Trang chủ','中 Học tiếng Trung','あ Học tiếng Nhật','👥 Phòng học'].map((t,i)=><button key={t} className={tab===i?'on':''} onClick={()=>setTab(i)}>{t}</button>)}<button className={tab===4&&mode==='grammar'?'on':''} onClick={()=>{setMode('grammar');setTab(4)}}>📘 Ngữ pháp</button></aside><main>
    {msg&&<p className="alert" role="alert">{msg}</p>}
    {tab===0&&<div className="grid">
      <button className="box lang zh span4" onClick={()=>setTab(1)}><em>中</em><h2>Tiếng Trung<small>{level}</small></h2>Tiến độ: {pct(level)}%{bar(pct(level),'pink')}</button>
      <button className="box lang ja span4" onClick={()=>setTab(2)}><em>あ</em><h2>Tiếng Nhật<small>Kana → N1</small></h2>Đang học bảng chữ{bar(0,'blue')}</button>
      <section className="box span4"><h3>Chuỗi học tập 🔥</h3><strong>{run} ngày</strong><div className="week">{week.map(d=><span key={d.n}>{d.n}<i className={d.ok?'ok':''}>{d.ok?'✓':''}</i></span>)}</div></section>
      <section className="box span5"><h3>Hôm nay học gì?</h3><p className="line">📘 Ôn {GOAL} lượt từ vựng<b>{Math.min(todayOf(uid),GOAL)}/{GOAL}</b></p><p className="line">🔁 Từ cần ôn lại<b>{Object.values(marks).filter(x=>Date.now()-Date.parse(x.at)>=WAIT[x.box]*864e5).length}</b></p><button className="solid" onClick={()=>setTab(1)}>Học ngay</button></section>
      <section className="box span3"><h3>Tiến độ tổng quan</h3>{LEVELS.map(l=><div key={l}><p className="line">{l}<b>{pct(l)}%</b></p>{bar(pct(l),'pink')}</div>)}</section>
      <section className="box span4"><h3>🏆 Huy hiệu</h3><div className="badges">{badges.map(([i,t,ok])=><span key={t} className={ok?'':'lock'}><i>{i}</i>{t}</span>)}</div></section>
      <section className="box span12"><h3>✨ Tính năng nổi bật</h3><div className="feats">{([['Từ vựng SRS','Thẻ ghi nhớ','the'],['Luyện nghe','Nghe, chọn nghĩa','nghe'],['Ngữ pháp','HSK 1–6','grammar'],['Luyện dịch','Việt → Trung','dich'],['Đề thi','20 câu, 10 phút','thi'],['Thống kê','Xem tiến độ','stats']]).map(([t,d,k])=><div key={t}><button disabled={!k} onClick={()=>{if(k==='the')setTab(1);else{setMode(k);setTab(4)}}}><b>{t}</b><small>{d}</small></button></div>)}</div></section>
      <section className="box span12"><h3>Lộ trình</h3><div className="path">{LEVELS.map(l=><button key={l} className={level===l?'on':''} onClick={()=>{setLevel(l);setTab(1)}}>{l}</button>)}{['N5','N4','N3','N2','N1'].map(n=><span key={n}>{n}</span>)}</div></section>
    </div>}
    {tab===1&&<><h1>Tiếng Trung</h1><div className="row">{LEVELS.map(l=><button key={l} className={level===l?'chip on':'chip'} onClick={()=>setLevel(l)}>{l}</button>)}</div>
      {!ready?<p>Đang tải…</p>:card?<div className="card"><div className="han">{card.hanzi}</div>
        {open?<><p className="pin">{card.pinyin}</p><p>{card.meaning_vi}</p></>:<p className="muted">Nhớ nghĩa rồi mới lật nhé.</p>}
        <div className="row"><button className="chip" onClick={()=>say(card.hanzi,'zh-CN')}>Nghe</button>
        {open?<><button className="chip" onClick={()=>answer(false)}>Chưa nhớ</button><button className="solid" onClick={()=>answer(true)}>Đã nhớ</button></>:<button className="solid" onClick={()=>setOpen(true)}>Lật thẻ</button>}</div></div>
      :<p>{list.length?'Hôm nay không còn từ cần ôn ở cấp này.':'Chưa có từ ở cấp này.'}</p>}</>}
    {tab===2&&<><h1>Tiếng Nhật</h1><button className="chip" onClick={()=>setKata(!kata)}>{kata?'Xem Hiragana':'Xem Katakana'}</button>
      <div className="kana">{[...KANA].map((c,i)=>{const x=kata?String.fromCharCode(c.charCodeAt(0)+96):c;return <button key={c} onClick={()=>say(x,'ja-JP')}>{x}<small>{ROMA[i]}</small></button>})}</div></>}
    {tab===3&&<><h1>Phòng học</h1><p className="muted">Chuỗi chung tăng khi mọi người cùng ôn đủ {GOAL} lượt trong ngày.</p>
      {people.map(p=><div className="person" key={p.id}><b>{p.display_name}</b><span>Hôm nay {todayOf(p.id)}/{GOAL}</span><span>Chuỗi {streak(doneDays(p.id))} ngày</span></div>)}</>}
    {tab===4&&(mode==='grammar'?<Grammar/>:mode==='stats'?<Stats days={days.filter(d=>d.user_id===uid)} known={LEVELS.map(l=>[l,pct(l)])}/>:<Practice mode={mode} words={words} level={level} setLevel={setLevel}/>)}
    </main></div>
  </div>;
}
