'use strict';
// Synthetic image-only PDF with English/Khmer scans and an intentionally unsupported vector page.
const fixtures=require('./ocr-fixtures.cjs');
function scanPdf(){
 const objects=[];
 const add=value=>{objects.push(Buffer.isBuffer(value)?value:Buffer.from(value));return objects.length};
 const stream=(dict,data)=>Buffer.concat([Buffer.from('<< '+dict+' /Length '+data.length+' >>\nstream\n'),data,Buffer.from('\nendstream')]);
 add('<< /Type /Catalog /Pages 2 0 R >>');
 add('<< /Type /Pages /Count 3 /Kids [3 0 R 6 0 R 9 0 R] >>');
 for(const lang of ['eng','khm']){
  const png=Buffer.from(fixtures[lang],'base64'),chunks=[];
  for(let i=8;i<png.length;){const n=png.readUInt32BE(i);if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,i+8+n));i+=12+n}
  const id=objects.length+1;
  add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1000 340] /Resources << /XObject << /Im0 '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>');
  add(stream('',Buffer.from('q\n1000 0 0 340 0 0 cm\n/Im0 Do\nQ')));
  add(stream('/Type /XObject /Subtype /Image /Width 1000 /Height 340 /ColorSpace /DeviceGray /BitsPerComponent 1 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 1 /BitsPerComponent 1 /Columns 1000 >>',Buffer.concat(chunks)));
 }
 add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1000 340] /Resources << >> /Contents 10 0 R >>');
 add(stream('',Buffer.from('0 0 1000 340 re f')));
 return serialize(objects);
}
function serialize(objects){
 const parts=[Buffer.from('%PDF-1.7\n')],offsets=[0];let length=parts[0].length;
 for(const [i,obj] of objects.entries()){offsets.push(length);const part=Buffer.concat([Buffer.from((i+1)+' 0 obj\n'),obj,Buffer.from('\nendobj\n')]);parts.push(part);length+=part.length}
 parts.push(Buffer.from('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+length+'\n%%EOF\n'));
 return Buffer.concat(parts);
}
function colorScanPdf(){
 const bytes=Buffer.from(require('./scan-jpeg-fixture.cjs'),'base64');
 const stream=(dict,data)=>Buffer.concat([Buffer.from('<< '+dict+' /Length '+data.length+' >>\nstream\n'),data,Buffer.from('\nendstream')]);
 return serialize([
  Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
  Buffer.from('<< /Type /Pages /Count 1 /Kids [3 0 R] >>'),
  Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1000 340] /Rotate 270 /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>'),
  stream('',Buffer.from('q\n1000 0 0 340 0 0 cm\n/Im0 Do\nQ')),
  stream('/Type /XObject /Subtype /Image /Width 1000 /Height 340 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',bytes)
 ]);
}
module.exports={scanPdf,colorScanPdf};
