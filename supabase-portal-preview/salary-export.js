/* Standalone, offline salary slip rendering and export: real PDF and XLSX. */
window.PortalSalary=(()=>{
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'₹ '+Number(n||0).toFixed(2), month=r=>new Date(r.month+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
 const file=r=>[r.username,r.nameEn||r.name,r.classEn||r.class,'Salary Slip For The Month Of '+month(r),'Salary Slip'].map(s=>String(s||'N-A').replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim().replace(/[. ]+$/,'')).join(' - ');
 function sections(r){return [
 ['Student details',[['Code',r.username],['Student',r.nameEn||r.name],['Father’s name',r.fatherNameEn||r.fatherName],['Class',r.classEn||r.class],...(['aadhar','bank','account','ifsc'].filter(k=>Object.hasOwn(r,k)).map(k=>[{aadhar:'Aadhaar',bank:'Bank',account:'Account',ifsc:'IFSC'}[k],r[k]||'—']))]],
 ['Attendance summary',[['Calendar days',r.workingDays],['Present',r.presentDays],['Leave',r.leaveDays],['Absent',r.absentDays],['Qafila',r.qafilaDays],['Short minutes',r.lateMins]]],
 ['Deduction details',[['Leave deduction',money(r.leaveDeduction)],['Absent deduction',money(r.absentDeduction)],['Short minutes deduction',money(r.lateDeduction)],['Precaution',money(r.precaution)],['Total deduction',money(r.totalDeduction)]]],
 ['Salary summary',[['Basic salary',money(r.basicSalary)],['Per day',money(r.perDay)],['Net salary',money(r.netSalary)]]]
 ];}
 function html(r){return '<!doctype html><html><meta charset="utf-8"><style>body{font:15px system-ui;color:#163c39;padding:18px;margin:0}h1{text-align:center;font-size:22px;margin:0}p{text-align:center}h2{background:#e4eeec;font-size:15px;padding:8px;margin:14px 0 0}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #ddd;padding:6px;overflow-wrap:anywhere}td:last-child{text-align:right;font-weight:600}</style><h1>FAZAN-E-MADINA BHARUCH</h1><p>Salary Slip For The Month Of '+escape(month(r))+'</p>'+sections(r).map(([t,rows])=>'<h2>'+escape(t)+'</h2><table>'+rows.map(([k,v])=>'<tr><td>'+escape(k)+'</td><td dir="auto">'+escape(v)+'</td></tr>').join('')+'</table>').join('')+'</html>';}
 const enc=new TextEncoder(); const bytes=s=>enc.encode(s); const concat=parts=>{const out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));let i=0;for(const b of parts){out.set(b,i);i+=b.length;}return out;};
 const base64=b=>{let out='';for(let i=0;i<b.length;i+=16384)out+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(out);};
 function pdf(r){
 const c=document.createElement('canvas');c.width=1240;c.height=1754;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
 const text=(s,a,b,size=26,color='#163c39',align='left',max=1080)=>{x.font='600 '+size+'px Arial, sans-serif';x.fillStyle=color;x.textAlign=align;x.fillText(String(s??'—'),a,b,max);};
 text('FAZAN-E-MADINA BHARUCH',620,90,39,'#163c39','center');text('Salary Slip For The Month Of '+month(r),620,137,29,'#365955','center');
 let y=183;for(const [title,rows] of sections(r)){x.fillStyle='#e4eeec';x.fillRect(65,y,1110,44);text(title,82,y+31,28);y+=52;for(const [label,value] of rows){text(label,82,y+29,24,'#435653','left',450);text(value,1157,y+29,25,'#163c39','right',640);x.fillStyle='#dfe5e3';x.fillRect(80,y+40,1080,1);y+=48;}y+=15;}
 const img=Uint8Array.from(atob(c.toDataURL('image/jpeg',.94).split(',')[1]),ch=>ch.charCodeAt(0));
 const cmds='q 595 0 0 842 0 0 cm /Im0 Do Q\n';
 const objects=[bytes('<< /Type /Catalog /Pages 2 0 R >>'),bytes('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),bytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'),concat([bytes('<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n'),img,bytes('\nendstream')]),bytes('<< /Length '+bytes(cmds).length+' >>\nstream\n'+cmds+'endstream')];
 const parts=[bytes('%PDF-1.4\n')];let offset=parts[0].length;const offsets=[0];objects.forEach((o,i)=>{offsets.push(offset);const p=concat([bytes((i+1)+' 0 obj\n'),o,bytes('\nendobj\n')]);parts.push(p);offset+=p.length;});parts.push(bytes('xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'));return concat(parts);
 }
 const u16=n=>new Uint8Array([n&255,(n>>>8)&255]),u32=n=>new Uint8Array([n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]);
 function crc(b){let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
 function zip(files){let offset=0;const local=[],central=[];for(const [name,value] of Object.entries(files)){const n=bytes(name),b=bytes(value),sum=crc(b);const common=[u16(20),u16(0),u16(0),u16(0),u16(33),u32(sum),u32(b.length),u32(b.length),u16(n.length),u16(0)];const l=concat([u32(0x04034b50),...common,n,b]);central.push(concat([u32(0x02014b50),u16(20),...common,u16(0),u16(0),u16(0),u32(0),u32(offset),n]));local.push(l);offset+=l.length;}const cd=concat(central);return concat([...local,cd,u32(0x06054b50),u16(0),u16(0),u16(central.length),u16(central.length),u32(cd.length),u32(offset),u16(0)]);}
 function xlsx(r){
 const rows=[['FAZAN-E-MADINA BHARUCH'],['Salary Slip For The Month Of '+month(r)],...sections(r).flatMap(([title,items])=>[[title],...items])];
 const sheet=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>').join('')+'</row>').join('');
 return zip({'[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Salary Slip" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="2" width="55" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData></worksheet>'});
 }
 return {html,download:(r,type)=>({ok:true,filename:file(r)+(type==='pdf'?'.pdf':'.xlsx'),data:base64(type==='pdf'?pdf(r):xlsx(r))})};
})();
