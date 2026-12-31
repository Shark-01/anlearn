import { useEffect, useState } from 'react';

type Word={hanzi:string;pinyin:string;meaning_vi:string;level:string};
const shuffle=<T,>(a:T[])=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[b[i],b[j]]=[b[j],b[i]]}return b};
const say=(t:string)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';speechSynthesis.speak(u)};
const NAMES:Record<string,string>={nghe:'Luyện nghe',dich:'Luyện dịch Việt → Trung',thi:'Đề thi từ vựng'};

export function Stats({days,known}:{days:{day:string;reviews:number}[];known:[string,number][]}){
  const last=[...Array(7)].map((_,i)=>new Date(Date.now()-(6-i)*864e5).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}));
  const of=(d:string)=>days.find(x=>x.day===d)?.reviews??0, max=Math.max(1,...last.map(of));
  return <><h1>Thống kê</h1><section className="box"><h3>Lượt ôn 7 ngày qua</h3>{last.map(d=><div key={d}><p className="line">{d.slice(8)}/{d.slice(5,7)}<b>{of(d)}</b></p><div className="bar pink"><i style={{width:of(d)*100/max+'%'}}/></div></div>)}</section>
    <section className="box"><h3>Từ đã thuộc theo cấp (%)</h3>{known.map(([l,v])=><p className="line" key={l}>{l}<b>{v}%</b></p>)}</section></>;
}

export function Practice({mode,words,level,setLevel}:{mode:string;words:Word[];level:string;setLevel:(l:string)=>void}){
  const [qs,setQs]=useState<{w:Word;opts:Word[]}[]>([]),[i,setI]=useState(0),[picked,setPicked]=useState<Word|null>(null);
  const [wrong,setWrong]=useState<Word[]>([]),[left,setLeft]=useState(600);
  const levels=[...new Set(words.map(w=>w.level))].sort();
  const exam=mode==='thi', q=qs[i], over=qs.length>0&&(i>=qs.length||(exam&&left<=0));
  function start(){
    const pool=words.filter(w=>w.level===level);
    setQs(shuffle(pool).slice(0,exam?20:10).map(w=>({w,opts:shuffle([w,...shuffle(pool.filter(x=>x.meaning_vi!==w.meaning_vi&&x.hanzi!==w.hanzi)).slice(0,3)])})));
    setI(0);setPicked(null);setWrong([]);setLeft(600);
  }
  useEffect(()=>{setQs([])},[mode,level]);
  useEffect(()=>{if(!exam||!qs.length||over)return;const t=setInterval(()=>setLeft(x=>x-1),1000);return()=>clearInterval(t)},[exam,qs,over]);
  useEffect(()=>{if(mode==='nghe'&&q&&!over)say(q.w.hanzi)},[q]);
  function choose(o:Word){
    if(picked||!q)return;
    if(o!==q.w)setWrong(a=>[...a,q.w]);
    if(exam)setI(i+1);else setPicked(o);
  }
  const right=Math.min(i,qs.length)-wrong.length;
  return <><h1>{NAMES[mode]}</h1>
    <div className="row">{levels.map(l=><button key={l} className={level===l?'chip on':'chip'} onClick={()=>setLevel(l)}>{l}</button>)}</div>
    {!qs.length?<div className="card"><p>{exam?'20 câu, làm trong 10 phút. Đề tự soạn từ kho từ, không phải đề HSK thật.':'10 câu trắc nghiệm.'}</p><button className="solid" onClick={start}>Bắt đầu</button></div>
    :over?<div className="card"><h2>Đúng {right}/{qs.length} câu</h2>{wrong.map(w=><p key={w.hanzi}><b>{w.hanzi}</b> {w.pinyin}: {w.meaning_vi}</p>)}<button className="solid" onClick={start}>Làm lại</button></div>
    :<div className="card"><p>Câu {i+1}/{qs.length}{exam&&` · còn ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`}</p>
      {mode==='nghe'?<button className="chip" onClick={()=>say(q.w.hanzi)}>🔊 Nghe lại</button>:mode==='dich'?<h2>{q.w.meaning_vi}</h2>:<div className="han">{q.w.hanzi}</div>}
      <div className="row">{q.opts.map(o=><button key={o.hanzi+o.pinyin} className={picked&&(o===q.w||o===picked)?'chip on':'chip'} onClick={()=>choose(o)}>{mode==='dich'?o.hanzi:o.meaning_vi}{picked&&o===q.w?' ✓':picked===o?' ✗':''}</button>)}</div>
      {picked&&<><p>{q.w.hanzi} {q.w.pinyin}: {q.w.meaning_vi}</p><button className="solid" onClick={()=>{setPicked(null);setI(i+1)}}>Câu tiếp</button></>}</div>}
  </>;
}
