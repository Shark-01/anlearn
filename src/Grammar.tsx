import { useState } from 'react';
// cấp|cấu trúc|cách dùng|câu ví dụ, từ trong [ ] là chỗ điền|pinyin|nghĩa
const DATA=`1|A 是 B|Nói A là B|我[是]学生。|Wǒ shì xuésheng.|Tôi là học sinh.
1|…吗？|Câu hỏi có/không|你好[吗]？|Nǐ hǎo ma?|Bạn khỏe không?
1|不 + động từ|Phủ định hiện tại, thói quen|我[不]喝茶。|Wǒ bù hē chá.|Tôi không uống trà.
1|没有|Không có, chưa|我[没]有钱。|Wǒ méiyǒu qián.|Tôi không có tiền.
1|的|Sở hữu|这是我[的]书。|Zhè shì wǒ de shū.|Đây là sách của tôi.
1|在 + nơi chốn|Làm gì ở đâu|他[在]家看书。|Tā zài jiā kàn shū.|Anh ấy đọc sách ở nhà.
2|正在…呢|Đang làm gì|他[正在]睡觉呢。|Tā zhèngzài shuìjiào ne.|Anh ấy đang ngủ.
2|动词 + 过|Đã từng|我去[过]北京。|Wǒ qùguo Běijīng.|Tôi từng đến Bắc Kinh.
2|比|So sánh hơn|今天[比]昨天热。|Jīntiān bǐ zuótiān rè.|Hôm nay nóng hơn hôm qua.
2|因为…所以…|Vì… nên…|因为下雨，[所以]我不去。|Yīnwèi xià yǔ, suǒyǐ wǒ bú qù.|Vì mưa nên tôi không đi.
2|别|Đừng|[别]说话！|Bié shuōhuà!|Đừng nói chuyện!
3|把 + tân ngữ + động từ|Nhấn việc xử lý đồ vật|请[把]门关上。|Qǐng bǎ mén guānshang.|Làm ơn đóng cửa lại.
3|被|Câu bị động|蛋糕[被]弟弟吃了。|Dàngāo bèi dìdi chī le.|Bánh bị em trai ăn rồi.
3|越…越…|Càng… càng…|雨[越]下越大。|Yǔ yuè xià yuè dà.|Mưa càng lúc càng to.
3|一边…一边…|Vừa… vừa…|他[一边]走一边唱。|Tā yìbiān zǒu yìbiān chàng.|Anh ấy vừa đi vừa hát.
3|除了…以外|Ngoài… ra|[除了]他以外，大家都来了。|Chúle tā yǐwài, dàjiā dōu lái le.|Ngoài anh ấy, mọi người đều đến.
4|不但…而且…|Không những… mà còn…|她不但漂亮，[而且]聪明。|Tā búdàn piàoliang, érqiě cōngming.|Cô ấy không những đẹp mà còn thông minh.
4|即使…也…|Dù… cũng…|[即使]很忙，我也要学习。|Jíshǐ hěn máng, wǒ yě yào xuéxí.|Dù bận tôi cũng phải học.
4|无论…都…|Bất kể… đều…|[无论]多难，他都不放弃。|Wúlùn duō nán, tā dōu bú fàngqì.|Khó đến đâu anh ấy cũng không bỏ.
4|连…也/都…|Ngay cả… cũng…|他忙得[连]饭也没吃。|Tā máng de lián fàn yě méi chī.|Anh ấy bận đến cơm cũng chưa ăn.
5|与其…不如…|Thà… còn hơn…|与其等他，[不如]自己做。|Yǔqí děng tā, bùrú zìjǐ zuò.|Chờ anh ấy chi bằng tự làm.
5|既然…就…|Đã… thì…|[既然]来了，就别走了。|Jìrán lái le, jiù bié zǒu le.|Đã đến thì đừng về nữa.
5|哪怕…也…|Cho dù… cũng…|[哪怕]失败，我也要试。|Nǎpà shībài, wǒ yě yào shì.|Dù thất bại tôi cũng muốn thử.
5|反而|Trái lại|吃了药，病[反而]重了。|Chīle yào, bìng fǎn'ér zhòng le.|Uống thuốc bệnh lại nặng hơn.
6|之所以…是因为…|Sở dĩ… là vì…|他[之所以]成功，是因为努力。|Tā zhī suǒyǐ chénggōng, shì yīnwèi nǔlì.|Sở dĩ anh ấy thành công là nhờ cố gắng.
6|固然…但…|Tuy đúng là… nhưng…|钱[固然]重要，但健康更重要。|Qián gùrán zhòngyào, dàn jiànkāng gèng zhòngyào.|Tiền tuy quan trọng nhưng sức khỏe hơn.
6|宁可…也不…|Thà… chứ không…|我[宁可]走路，也不坐他的车。|Wǒ nìngkě zǒulù, yě bú zuò tā de chē.|Tôi thà đi bộ chứ không ngồi xe anh ta.
6|以免|Để tránh|早点出发，[以免]迟到。|Zǎodiǎn chūfā, yǐmiǎn chídào.|Đi sớm để khỏi muộn.`.split('\n').map(x=>{const [lv,pattern,use,zh,py,vi]=x.split('|');return {lv,pattern,use,zh,py,vi,key:zh.match(/\[(.+)\]/)![1]}});

export function Grammar(){
  const [lv,setLv]=useState('1'),[picks,setPicks]=useState<Record<string,string>>({});
  const list=DATA.filter(g=>g.lv===lv);
  const say=(t:string)=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';speechSynthesis.speak(u)};
  return <><h1>Ngữ pháp</h1><p>Các điểm ngữ pháp trọng tâm. Chọn từ để điền vào chỗ trống.</p>
    <div className="row">{['1','2','3','4','5','6'].map(n=><button key={n} className={lv===n?'chip on':'chip'} onClick={()=>setLv(n)}>HSK {n}</button>)}</div>
    {list.map((g,i)=>{const p=picks[g.zh];
      const opts=[g.key,list[(i+1)%list.length].key,list[(i+2)%list.length].key].sort();
      const full=g.zh.replace(/[\[\]]/g,'');
      return <section className="box" key={g.zh} style={{marginBottom:12}}><h3>{g.pattern}</h3><p>{g.use}</p>
        <h2>{p?full:g.zh.replace(/\[.+\]/,'＿＿')}</h2>
        <div className="row">{opts.map(o=><button key={o} className={p===o?'chip on':'chip'} onClick={()=>setPicks({...picks,[g.zh]:o})}>{o}</button>)}</div>
        {p&&<p role="status">{p===g.key?'✓ Đúng.':`✗ Đáp án: ${g.key}.`} {g.py} {g.vi} <button className="chip" onClick={()=>say(full)}>Nghe</button></p>}</section>})}
  </>;
}
