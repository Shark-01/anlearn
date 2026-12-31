import { useState } from 'react';

export function GreatWall(){
  const wall='M-20 215 C80 205 110 120 200 135 S330 190 400 115 S520 60 620 85';
  const towers=[[195,135],[398,116],[545,73]];
  return <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Vạn Lý Trường Thành">
    <rect width="600" height="260" fill="#e3f3fa"/><circle cx="480" cy="55" r="34" fill="#f8c8d8"/>
    <path d="M0 150 90 70 170 140 270 50 380 150 470 90 600 170V260H0Z" fill="#cde3ee"/>
    <path d="M0 200 120 130 220 175 340 140 430 170 540 95 600 120V260H0Z" fill="#b5d8d6"/>
    <path d={wall} fill="none" stroke="#d9a9b4" strokeWidth="24"/>
    <path d={wall} fill="none" stroke="#f6dfe3" strokeWidth="14" transform="translate(0 -5)"/>
    <path d={wall} fill="none" stroke="#d9a9b4" strokeWidth="7" strokeDasharray="7 7" transform="translate(0 -15)"/>
    {towers.map(([x,y])=><g key={x} transform={`translate(${x} ${y})`}><path d="M-20 14V-30h8v7h8v-7h8v7h8v-7h8v44Z" fill="#eabfc9"/><path d="M-6 14V-2a6 6 0 0 1 12 0v16Z" fill="#a97888"/></g>)}
    <path d="M0 260V215Q130 185 260 235T600 205V260Z" fill="#9fcac9"/>
  </svg>;
}
export function Fuji(){
  const blooms=[[40,40],[75,60],[52,82],[110,45],[530,55],[562,88],[505,30]];
  return <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Núi Phú Sĩ và hoa anh đào">
    <rect width="600" height="260" fill="#fdeef3"/><circle cx="420" cy="80" r="46" fill="#f7bccd"/>
    <path d="M60 215C170 170 235 90 265 48q35-10 70 0C365 90 430 170 540 215Z" fill="#9cc3dc"/>
    <path d="M265 48q35-10 70 0 16 24 34 45l-24-9-18 20-25-17-25 18-19-21-28 9q19-21 35-45Z" fill="#fff"/>
    <path d="M0 210Q150 195 300 210T600 205V260H0Z" fill="#c4e2ee"/>
    <path d="M230 228h140M260 243h80" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
    <path d="M0 20Q60 55 140 40M600 40Q550 75 495 25" stroke="#b08a92" strokeWidth="4" fill="none"/>
    {blooms.map(([x,y])=><g key={x} fill="#f4a9c0" transform={`translate(${x} ${y})`}>{[0,72,144,216,288].map(a=><ellipse key={a} cy="-8" rx="6" ry="9" transform={`rotate(${a})`}/>)}<circle r="4" fill="#fff3c9"/></g>)}
  </svg>;
}
const say=(t:string,lang:string)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=lang;speechSynthesis.speak(u)};

export function ChinesePage({onLevel}:{onLevel:(l:string)=>void}){
  return <><div className="scene">{<GreatWall/>}<div className="scene-title"><h1>中文 · Tiếng Trung</h1><p>Đi từng bậc, rồi sẽ tới đỉnh.</p></div></div>
    <div className="level-grid">{['HSK 4','HSK 5','HSK 6'].map(l=><button key={l} className="level-card" onClick={()=>onLevel(l)}><b>{l}</b><small>Xem từ vựng →</small></button>)}</div></>;
}
const kana='あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん';
const roma='a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n'.split(' ');
export function JapanesePage(){
  const [kata,setKata]=useState(false);
  return <><div className="scene"><Fuji/><div className="scene-title"><h1>日本語 · Tiếng Nhật</h1><p>Bắt đầu từ chữ あ.</p></div></div>
    <p className="path">Kana → N5 → N4 → N3 → N2 → N1 <small>(từ vựng N5–N1 đang chờ bổ sung)</small></p>
    <button className="outline-btn" onClick={()=>setKata(!kata)}>{kata?'Xem Hiragana':'Xem Katakana'}</button>
    <div className="kana-grid">{[...kana].map((c,i)=>{const x=kata?String.fromCharCode(c.charCodeAt(0)+96):c;return <button key={i} onClick={()=>say(x,'ja-JP')}><b>{x}</b><small>{roma[i]}</small></button>})}</div></>;
}
