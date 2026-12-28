'use strict';
// Deterministic synthetic text PDFs (no user data, images or external sources).
function pdf(pages=['Fixture first page.','Fixture second page.']){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const kids=[];
 for(const text of pages){
  const page=objects.length+1,content=page+1;kids.push(page+' 0 R');
  const escaped=text.split('\n').map(line=>line.replace(/[()\\]/g,'\\$&'));
  const stream=text?'BT /F1 12 Tf 12 TL 40 760 Td '+escaped.map(line=>'('+line+') Tj').join(' T* ')+' ET':'';
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+content+' 0 R >>');
  objects.push('<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream');
 }
 objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+kids.join(' ')+'] >>';
 let body='%PDF-1.4\n',offsets=[0];
 for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(body));body+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(body);body+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n';
 for(const pos of offsets.slice(1))body+=String(pos).padStart(10,'0')+' 00000 n \n';
 body+='trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(body);
}
const expected='--- PDF page 1 ---\nFixture first page.\n--- PDF page 2 ---\nFixture second page.';
// Password-protected synthetic PDF generated with ReportLab, not an external file.
const encrypted=()=>Buffer.from('JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDggMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNyAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDcgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9BdXRob3IgKFwwMTZcMzUySlwzMDFcMzU3XDI3MFwzNzUzPCkgL0NyZWF0aW9uRGF0ZSAoK1wyNzZcMDI3XDIzN1wyNDZcMzQ1XDI0MndcMTc3c21cMDIyXDIzNVwzMTZSXDI2MSJcMjUzUVwxNzdcMzc2XDM0MFwwMjQpIC9DcmVhdG9yIChcMDE2XDM1MkpcMzAxXDM1N1wyNzBcMzc1MzwpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoK1wyNzZcMDI3XDIzN1wyNDZcMzQ1XDI0MndcMTc3c21cMDIyXDIzNVwzMTZSXDI2MSJcMjUzUVwxNzdcMzc2XDM0MFwwMjQpIC9Qcm9kdWNlciAoPVwzNDFVXDMwMFwzNDRcMjQxXDMzNictYlwwMTVmXDM1M1wzMzYuXDM1MGtcMzUxXDAwMCpcMjY3XDM2MFwwMzZcMjI2XDI1MFwyNDdXXDIxMlwwMjFVXDM3NVwwMDRcMzAwXDIyN1BGKSAKICAvU3ViamVjdCAoXDAzMlwzNTJWXDMzN1wzNjNcMjY2XDM3MyAmJzkpIC9UaXRsZSAoXDAzMlwzNTJRXDMwNlwzNDJcMjcxXDM2NyIpIC9UcmFwcGVkIC9GYWxzZQo+PgplbmRvYmoKNiAwIG9iago8PAovRmlsdGVyIC9TdGFuZGFyZCAvTyA8NEQ5ODM3MjczNjY5MzQzMDQ4QkM4Q0IzRkE0NDlDMUYwQjg2NUVBRkZFOTY4OEIxMkI2MTU3NkJFQjNBMkMyQz4gL1AgLTQgL1IgMiAvVSA8MzU2QzAxQjA0RjQ3RTY5MTJFOUVCNjY5REM0MThBNjYwOEI2M0ZCMzQ0NEU3REIxOEJGQTI0QTM3NEY0NDJFRT4gL1YgMQo+PgplbmRvYmoKNyAwIG9iago8PAovQ291bnQgMSAvS2lkcyBbIDMgMCBSIF0gL1R5cGUgL1BhZ2VzCj4+CmVuZG9iago4IDAgb2JqCjw8Ci9GaWx0ZXIgWyAvQVNDSUk4NURlY29kZSAvRmxhdGVEZWNvZGUgXSAvTGVuZ3RoIDEyMQo+PgpzdHJlYW0KfVBtiiKzfnOvsfAdGJloNiADfshYG9kvd+2j7PUrj8TiF+DnlX05hYcJaNNwt5OikMNmXP1QGDRBuPGwfmf/zgbshy7NHC0V4phG6P5leAftOpAz+z39SIPprQE7kFXn4RG4vGAbCw0B+ASHxLLRltJ43uVxWTiq4GVuZHN0cmVhbQplbmRvYmoKeHJlZgowIDkKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDYxIDAwMDAwIG4gCjAwMDAwMDAwOTIgMDAwMDAgbiAKMDAwMDAwMDE5OSAwMDAwMCBuIAowMDAwMDAwNDAyIDAwMDAwIG4gCjAwMDAwMDA0NzAgMDAwMDAgbiAKMDAwMDAwMDk2NiAwMDAwMCBuIAowMDAwMDAxMTYxIDAwMDAwIG4gCjAwMDAwMDEyMjAgMDAwMDAgbiAKdHJhaWxlcgo8PAovRW5jcnlwdCA2IDAgUgovSUQgCls8MWMxNzgxOThmYmRmYTUxYjI1OTk1ZDg5ZDQxMDIwNDM+PDFjMTc4MTk4ZmJkZmE1MWIyNTk5NWQ4OWQ0MTAyMDQzPl0KJSBSZXBvcnRMYWIgZ2VuZXJhdGVkIFBERiBkb2N1bWVudCAtLSBkaWdlc3QgKG9wZW5zb3VyY2UpCgovSW5mbyA1IDAgUgovUm9vdCA0IDAgUgovU2l6ZSA5Cj4+CnN0YXJ0eHJlZgoxNDMxCiUlRU9GCg==','base64');
// Three pages: first exceeds the direct input cap, second is intentionally
// textless, third has a small independent reviewable excerpt.
const reviewPages=[Array.from({length:50},(_,i)=>'Entry '+String(i+1).padStart(2,'0')+' - fictional PDF review fixture with local text only.').join('\n'),'','Final reviewed PDF page.'];
const reviewPdf=()=>pdf(reviewPages);
module.exports={pdf,expected,encrypted,reviewPages,reviewPdf};
