"""Fast coordinate-based importer for the supplied PREP HSK PDFs.
Run: python scripts/import_vocab.py (requires PyMuPDF: pip install pymupdf)
"""
from pathlib import Path
import json,re,unicodedata,fitz
ROOT=Path(__file__).resolve().parents[1]; SRC=ROOT/'data'/'source'; OUT=ROOT/'public'/'vocabulary.json'
FILES=[(SRC/'tu_vung_hsk_4_6_trung_cap_prep_0550168ed1.pdf','HSK4-6 PDF'),(SRC/'tu_vung_hsk_5_prep_8ff8e54f06.pdf','HSK5 PDF')]
def norm(s): return re.sub(r'\s+',' ',unicodedata.normalize('NFC',s or '')).strip()
def extract(path,label):
 doc=fitz.open(path); result=[]; level=None
 for page_no,page in enumerate(doc,1):
  text=page.get_text("text")
  heading=re.search(r"(?m)^\s*HSK\s*([456])\s*$",text)
  if heading: level="HSK "+heading.group(1)
  if label=="HSK5 PDF": level="HSK 5"
  # PyMuPDF table extraction follows the actual table cell boundaries, including wrapped meanings.
  for table in page.find_tables().tables:
   for row in table.extract():
    if not row or len(row)<5: continue
    serial=norm(row[0]); hanzi=norm(row[1]); pinyin=norm(row[2]); pos=norm(row[3]); meaning=norm(row[4])
    if not serial.isdigit() or not hanzi or not pinyin or not meaning: continue
    result.append({"id":f"{label}:{page_no}:{serial}","hanzi":hanzi,"pinyin":pinyin,"part_of_speech":pos,"meaning_vi":meaning,"level":level or "Chưa xác định","source":label,"source_page":page_no,"source_row":int(serial)})
 return result,len(doc)
def main():
 rows=[]; report=[]
 for path,label in FILES:
  if not path.exists(): print('MISSING',path); continue
  data,pages=extract(path,label); rows+=data; report.append({'file':path.name,'pages':pages,'extracted_rows':len(data)})
 merged={}
 for r in rows:
  key=(r['hanzi'],r['pinyin'],r['level'],r['meaning_vi'])
  if key not in merged:
   merged[key]=dict(r); merged[key]['sources']=[{'file':r['source'],'page':r['source_page'],'row':r['source_row']}]
  else: merged[key]['sources'].append({'file':r['source'],'page':r['source_page'],'row':r['source_row']})
 byword={}
 for r in merged.values(): byword.setdefault((r['hanzi'],r['level']),set()).add(r['meaning_vi'])
 conflicts=[{'hanzi':k[0],'level':k[1],'meanings':sorted(v)} for k,v in byword.items() if len(v)>1]
 out=sorted(merged.values(),key=lambda r:(r['level'],r['source_row'],r['hanzi']))
 OUT.parent.mkdir(parents=True,exist_ok=True); OUT.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
 audit={'inputs':report,'total_extracted_rows':len(rows),'unique_exact_rows':len(out),'meaning_conflicts_for_review':conflicts}
 (ROOT/'data'/'import_audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'inputs':report,'rows_written':len(out),'conflicts_for_review':len(conflicts),'output':str(OUT)},ensure_ascii=False,indent=2))
if __name__=='__main__': main()
