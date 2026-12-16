/* Salary slip rendering: private signature supplied by authorized salary RPC only. */
window.PortalSalary=(()=>{
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'₹ '+Number(n||0).toFixed(2), month=r=>new Date(r.month+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
 const signatureTitle='Signature of Nazim + Salary Manager';
 const managerName='Salman Shamsi Madani';
 const majlisName='Majlis Jamia Tul Madina India';
 const accountantTitle='Signature of Accountant';
 // Salary month November 2026 -> 01/12/2026 (first of following month).
 function signatureDate(r){
   const m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(r.month??''));
   if(!m)throw Error('Invalid salary month');
   let year=Number(m[1]), next=Number(m[2])+1;
   if(next===13){next=1;year++;}
   return '01/'+String(next).padStart(2,'0')+'/'+String(year).padStart(4,'0');
 }
 // The image is never stored in the published JavaScript or public assets.
 function signatureData(r){
   const value=String(r.managerSignature??'');
   if(!value)return '';
   if(value.length>250000||!/^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value))throw Error('Invalid signature image');
   return value;
 }
 function signatureURL(r){const data=signatureData(r);return data?'data:image/png;base64,'+data:'';}
 function loadSignature(r){const url=signatureURL(r);if(!url)return Promise.resolve(null);
   return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Signature could not be loaded'));image.src=url;});
 }
 function signatureHTML(r){
   return '<section class="signatures"><div><div class="sigbox"><div class="sigheading">'+escape(signatureTitle)+'</div><div class="sigspace">'+(signatureURL(r)?'<img alt="Nazim signature" src="'+signatureURL(r)+'">':'')+'</div><div class="sigdate">Date :- <strong>'+escape(signatureDate(r))+'</strong></div></div><div class="sigperson">'+escape(managerName)+'</div><div class="sigmajlis">('+escape(majlisName)+')</div></div><div><div class="sigbox"><div class="sigheading">'+escape(accountantTitle)+'</div><div class="sigspace"></div><div class="sigdate">Date :-</div></div></div></section>';
 }
 const file=r=>[r.username,r.nameEn||r.name,r.classEn||r.class,'Salary Slip For The Month Of '+month(r),'Salary Slip'].map(s=>String(s||'N-A').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim().replace(/[. ]+$/,'')).join(' - ');
 function sections(r){return [
 ['Student details',[['Code',r.username],['Student',r.nameEn||r.name],['Father’s name',r.fatherNameEn||r.fatherName],['Class',r.classEn||r.class],...(['aadhar','bank','account','ifsc'].filter(k=>Object.hasOwn(r,k)).map(k=>[{aadhar:'Aadhaar',bank:'Bank',account:'Account',ifsc:'IFSC'}[k],r[k]||'—']))]],
 ['Attendance summary',[['Calendar days',r.workingDays],['Present',r.presentDays],['Leave',r.leaveDays],['Absent',r.absentDays],['Qafila',r.qafilaDays],['Short minutes',r.lateMins]]],
 ['Deduction details',[['Leave deduction',money(r.leaveDeduction)],['Absent deduction',money(r.absentDeduction)],['Short minutes deduction',money(r.lateDeduction)],['Precaution',money(r.precaution)],['Total deduction',money(r.totalDeduction)]]],
 ['Salary summary',[['Basic salary',money(r.basicSalary)],['Per day',money(r.perDay)],['Net salary',money(r.netSalary)]]]
 ];}
 function html(r){return '<!doctype html><html><meta charset="utf-8"><style>body{font:15px system-ui;color:#163c39;padding:18px;margin:0}h1{text-align:center;font-size:22px;margin:0}p{text-align:center}h2{background:#e4eeec;font-size:15px;padding:8px;margin:14px 0 0}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:6px;overflow-wrap:anywhere}td:last-child{text-align:right;font-weight:600}.signatures{margin-top:24px;display:grid;grid-template-columns:minmax(0,1.8fr) minmax(0,1fr);gap:9%;align-items:start;color:#111;font-family:Georgia,serif;break-inside:avoid}.sigbox{border:1px solid #111}.sigheading{font-size:14px;font-weight:bold;text-align:center;min-height:44px;padding:4px 6px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-bottom:1px solid #111}.sigspace{height:64px;display:flex;align-items:center;justify-content:center}.sigspace img{max-height:60px;max-width:90%;object-fit:contain}.sigdate{border-top:1px solid #111;padding:5px;font-weight:bold;font-size:13px;min-height:18px}.sigdate strong{margin-left:12px}.sigperson{text-align:center;font:600 12px system-ui;margin-top:5px}.sigmajlis{text-align:center;font-size:13px;font-weight:bold;margin-top:6px}</style><h1>FAZAN-E-MADINA BHARUCH</h1><p>Salary Slip For The Month Of '+escape(month(r))+'</p>'+sections(r).map(([t,rows])=>'<h2>'+escape(t)+'</h2><table>'+rows.map(([k,v])=>'<tr><td>'+escape(k)+'</td><td dir="auto">'+escape(v)+'</td></tr>').join('')+'</table>').join('')+signatureHTML(r)+'</html>';}
 const enc=new TextEncoder(); const bytes=s=>enc.encode(s); const concat=parts=>{const out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));let i=0;for(const b of parts){out.set(b,i);i+=b.length;}return out;};
 const base64=b=>{let out='';for(let i=0;i<b.length;i+=16384)out+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(out);};
 function pdf(r,signature){
 const c=document.createElement('canvas');c.width=1240;c.height=1754;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 const text=(s,a,b,size=26,color='#163c39',align='left',max=1080)=>{x.font='600 '+size+'px Arial, sans-serif';x.fillStyle=color;x.textAlign=align;x.fillText(String(s??'—'),a,b,max);};
 text('FAZAN-E-MADINA BHARUCH',620,90,39,'#163c39','center');text('Salary Slip For The Month Of '+month(r),620,137,29,'#365955','center');
 let y=183;for(const [title,rows] of sections(r)){x.fillStyle='#e4eeec';x.fillRect(65,y,1110,44);text(title,82,y+31,28);y+=52;for(const [label,value] of rows){text(label,82,y+29,24,'#435653','left',450);text(value,1157,y+29,25,'#163c39','right',640);x.fillStyle='#dfe5e3';x.fillRect(80,y+40,1080,1);y+=48;}y+=15;}
 // Signature boxes: blank spaces for actual handwritten signatures.
 const top=y+14, head=44, blank=64, footer=35, h=head+blank+footer;
 x.strokeStyle='#111';x.lineWidth=2;
 const signBox=(left,width,title,date)=>{
   x.strokeRect(left,top,width,h);
   x.beginPath();x.moveTo(left,top+head);x.lineTo(left+width,top+head);
   x.moveTo(left,top+head+blank);x.lineTo(left+width,top+head+blank);x.stroke();
   text(title,left+width/2,top+29,24,'#111','center',width-20);
   text(date,left+12,top+h-10,23,'#111','left',width-24);
 };
 signBox(65,660,signatureTitle,'Date :-       '+signatureDate(r));
 signBox(845,330,accountantTitle,'Date :-');
 if(signature){const scale=Math.min(640/signature.width,60/signature.height),w=signature.width*scale,h=signature.height*scale;
 x.drawImage(signature,65+(660-w)/2,top+head+(blank-h)/2,w,h);}

 text(managerName,395,top+h+30,24,'#111','center',650);
 text('('+majlisName+')',395,top+h+60,24,'#111','center',650);
 const img=Uint8Array.from(atob(c.toDataURL('image/jpeg',.94).split(',')[1]),ch=>ch.charCodeAt(0));
 const cmds='q 595 0 0 842 0 0 cm /Im0 Do Q\n';
 const objects=[bytes('<< /Type /Catalog /Pages 2 0 R >>'),bytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),bytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'),concat([bytes('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n'),img,bytes('\nendstream')]),bytes('<< /Length '+bytes(cmds).length+' >>\nstream\n'+cmds+'endstream')];
 const parts=[bytes('%PDF-1.4\n')];let offset=parts[0].length;const offsets=[0];objects.forEach((o,i)=>{offsets.push(offset);const p=concat([bytes((i+1)+' 0 obj\n'),o,bytes('\nendobj\n')]);parts.push(p);offset+=p.length;});parts.push(bytes('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'));return concat(parts);
 }
 const u16=n=>new Uint8Array([n&255,(n>>>8)&255]),u32=n=>new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]);
 function crc(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
 function zip(files){let offset=0;const local=[],central=[];for(const [name,value] of Object.entries(files)){const n=bytes(name),b=value instanceof Uint8Array?value:bytes(value),sum=crc(b);const common=[u16(20),u16(0),u16(0),u16(0),u16(33),u32(sum),u32(b.length),u32(b.length),u16(n.length),u16(0)];const l=concat([u32(0x04034b50),...common,n,b]);central.push(concat([u32(0x02014b50),u16(20),...common,u16(0),u16(0),u16(0),u32(0),u32(offset),n]));local.push(l);offset+=l.length;}const cd=concat(central);return concat([...local,cd,u32(0x06054b50),u16(0),u16(0),u16(central.length),u16(central.length),u32(cd.length),u32(offset),u16(0)]);}
 function xlsx(r){
 const rows=[['FAZAN-E-MADINA BHARUCH'],['Salary Slip For The Month Of '+month(r)],...sections(r).flatMap(([title,items])=>[[title],...items])];
 const normal=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>').join('')+'</row>').join('');
 const n=rows.length+2;
 const cell=(col,row,value,style)=>'<c r="'+col+row+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+escape(value)+'</t></is></c>';
 const sigRow=(row,height,left,right,style)=>'<row r="'+row+'" ht="'+height+'" customHeight="1">'+cell('A',row,left,style)+cell('B',row,'',style)+cell('D',row,right,style)+'</row>';
 const sig= sigRow(n,34,signatureTitle,accountantTitle,1)+sigRow(n+1,54,'','',1)+sigRow(n+2,22,'Date :-       '+signatureDate(r),'Date :-',2)+
 '<row r="'+(n+3)+'" ht="20" customHeight="1">'+cell('A',n+3,managerName,3)+'</row>'+
 '<row r="'+(n+4)+'" ht="22" customHeight="1">'+cell('A',n+4,'('+majlisName+')',3)+'</row>';
 const refs=rows.flatMap((r,i)=>r.length>1?['B'+(i+1)+':D'+(i+1)]:[]);
 for(let i=0;i<5;i++)refs.push('A'+(n+i)+':B'+(n+i));
 const merges='<mergeCells count="'+refs.length+'">'+refs.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>';
 const sheet=normal+sig;
 const styles='<?xml version="1.0"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF111111"/><name val="Cambria"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF111111"/></left><right style="thin"><color rgb="FF111111"/></right><top style="thin"><color rgb="FF111111"/></top><bottom style="thin"><color rgb="FF111111"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

 const image=signatureData(r);
 const files={'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Salary Slip" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
 'xl/styles.xml':styles,
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="2" width="23" customWidth="1"/><col min="3" max="3" width="8" customWidth="1"/><col min="4" max="4" width="24" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData>'+merges+(image?'<drawing r:id="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/>':'')+'</worksheet>'};
 if(image){
   files['[Content_Types].xml']=files['[Content_Types].xml'].replace('</Types>','<Default Extension="png" ContentType="image/png"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>');
   files['xl/media/signature.png']=Uint8Array.from(atob(image),c=>c.charCodeAt(0));
   files['xl/worksheets/_rels/sheet1.xml.rels']='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>';
   files['xl/drawings/_rels/drawing1.xml.rels']='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/signature.png"/></Relationships>';
   // The blank signature row is n+1 in one-based numbering, so its drawing anchor row is n.
   files['xl/drawings/drawing1.xml']='<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>1381125</xdr:colOff><xdr:row>'+n+'</xdr:row><xdr:rowOff>38100</xdr:rowOff></xdr:from><xdr:ext cx="990600" cy="624068"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="1" name="Nazim signature"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="990600" cy="624068"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';
 }
 return zip(files);
 }
 return {html,download:async(r,type)=>{try{const result=type==='pdf'?pdf(r,await loadSignature(r)):xlsx(r);return {ok:true,filename:file(r)+(type==='pdf'?'.pdf':'.xlsx'),data:base64(result)};}catch(e){return {ok:false,msg:e.message||'Salary export failed'};}}};
})();
