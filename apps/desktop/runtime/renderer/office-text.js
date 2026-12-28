/* Samith AI: bounded text-only OOXML import. No filesystem, network, or execution. */
(function(root){
    'use strict';
    const LIMIT={archive:2*1024*1024,expanded:8*1024*1024,member:512*1024,entries:512,chars:2500,lines:80};
    const types={
        docx:{part:'word/document.xml',mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'},
        xlsx:{part:'xl/workbook.xml',mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'},
        pptx:{part:'ppt/presentation.xml',mime:'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'},
    };
    const NS={
        ct:'http://schemas.openxmlformats.org/package/2006/content-types',
        w:'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
        s:'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
        p:'http://schemas.openxmlformats.org/presentationml/2006/main',
        a:'http://schemas.openxmlformats.org/drawingml/2006/main',
    };
    const fail=()=>{throw new Error('Unsupported, damaged or oversized Office document');};
    const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const safeName=name=>name.length>0&&name.length<=240&&!/[\\:\x00-\x1F\x7F]/.test(name)&&!name.startsWith('/')&&name.split('/').every((p,i,a)=>p!=='.'&&p!=='..'&&(p!==''||i===a.length-1));
    function crc32(bytes){
        let crc=0xffffffff;
        for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
        return (crc^0xffffffff)>>>0;
    }
    // Central directory is authoritative; cross-check local headers and never
    // interpret paths or extract to disk. ZIP64, encryption, split archives,
    // conflicting names/offsets and unsupported compression fail closed.
    function directory(bytes){
        if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>LIMIT.archive)fail();
        const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
        const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
        let end=-1;
        for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--){
            if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
        }
        if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))fail();
        const count=u16(end+10),size=u32(end+12),start=u32(end+16);
        if(!count||count>LIMIT.entries||start+size!==end)fail();
        let p=start,total=0;
        const entries=new Map(),names=new Set(),ranges=[];
        for(let i=0;i<count;i++){
            if(p+46>end||u32(p)!==0x02014b50)fail();
            const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),compressed=u32(p+20),plain=u32(p+24);
            const nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),offset=u32(p+42),next=p+46+nl+xl+cl;
            if(next>end||!nl||u16(p+34)!==0||(flags&~0x080e)!==0||![0,8].includes(method)||plain>LIMIT.expanded||compressed>LIMIT.archive||((method===0)&&compressed!==plain))fail();
            const name=decode(bytes.subarray(p+46,p+46+nl)),lower=name.toLowerCase();
            if(!safeName(name)||names.has(lower)||offset+30>start||u32(offset)!==0x04034b50)fail();
            const ln=u16(offset+26),lx=u16(offset+28),data=offset+30+ln+lx,finish=data+compressed;
            if(finish>start||ln!==nl||u16(offset+6)!==flags||u16(offset+8)!==method||decode(bytes.subarray(offset+30,offset+30+ln))!==name)fail();
            if(!(flags&8)&&(u32(offset+14)!==crc||u32(offset+18)!==compressed||u32(offset+22)!==plain))fail();
            let rangeEnd=finish;
            if(flags&8){
                // Data descriptors may optionally begin with the signature.
                let d=finish;if(d+4>start)fail();if(u32(d)===0x08074b50)d+=4;
                if(d+12>start||u32(d)!==crc||u32(d+4)!==compressed||u32(d+8)!==plain)fail();
                rangeEnd=d+12;
            }
            total+=plain;if(total>LIMIT.expanded)fail();
            names.add(lower);ranges.push([offset,rangeEnd]);entries.set(name,{method,crc,compressed,plain,data});
            p=next;
        }
        if(p!==end)fail();
        ranges.sort((a,b)=>a[0]-b[0]);
        for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])fail();
        return entries;
    }
    async function member(bytes,entries,name){
        const e=entries.get(name);
        if(!e||e.plain>LIMIT.member||!e.plain)fail();
        const input=bytes.subarray(e.data,e.data+e.compressed);
        if(e.method===0){if(crc32(input)!==e.crc)fail();return input;}
        if(typeof DecompressionStream!=='function')fail();
        const reader=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const output=new Uint8Array(e.plain);let used=0;
        try{
            for(;;){
                const {done,value}=await reader.read();if(done)break;
                if(used+value.length>output.length)fail();
                output.set(value,used);used+=value.length;
            }
            if(used!==e.plain||crc32(output)!==e.crc)fail();
            return output;
        }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
    }
    const nodes=(node,ns,name)=>Array.from(node.getElementsByTagNameNS(ns,name));
    const direct=(node,ns,name)=>Array.from(node.children).filter(x=>x.namespaceURI===ns&&x.localName===name);
    async function xml(bytes,entries,name,namespace,localName){
        const raw=decode(await member(bytes,entries,name));
        // No DTD or entity definitions, processing instructions other than
        // XML declaration, markup insertion, or external relationship reads.
        if(/<!\s*(?:DOCTYPE|ENTITY)/i.test(raw)||/<\?(?!xml(?:\s|\?>))/i.test(raw)||typeof DOMParser!=='function')fail();
        const doc=new DOMParser().parseFromString(raw,'application/xml');
        if(doc.getElementsByTagName('parsererror').length||doc.documentElement.namespaceURI!==namespace||doc.documentElement.localName!==localName)fail();
        const stack=[[doc.documentElement,1]];let count=0;
        while(stack.length){
            const [element,depth]=stack.pop();if(++count>20000||depth>64)fail();
            for(const child of element.children)stack.push([child,depth+1]);
        }
        return doc.documentElement;
    }
    const clean=text=>text.replace(/[\t\r\n ]+/g,' ').trim();
    function collector(){
        const lines=[];let chars=0;
        return {add(text){
            text=clean(text);if(!text)return;
            if(/[\x00-\x1F\x7F]/.test(text)||/[\uD800-\uDFFF]/u.test(text))fail();
            chars += [...text].length+(lines.length?1:0);
            if(chars>LIMIT.chars||lines.length>=LIMIT.lines)fail();lines.push(text);
        },result(){if(!lines.length)fail();return lines.join('\n');}};
    }
    function indexed(entries,pattern){
        const found=[];
        for(const name of entries.keys()){
            const m=name.match(pattern);if(m)found.push([Number(m[1]),name]);
        }
        if(!found.length||found.length>80||found.some(x=>!Number.isSafeInteger(x[0])))fail();
        return found.sort((a,b)=>a[0]-b[0]);
    }
    async function extractOffice(bytes,extension){
        const type=types[extension];if(!type)fail();
        const entries=directory(bytes);
        const ct=await xml(bytes,entries,'[Content_Types].xml',NS.ct,'Types');
        if(!nodes(ct,NS.ct,'Override').some(x=>x.getAttribute('PartName')==='/'+type.part&&x.getAttribute('ContentType')===type.mime)||!entries.has(type.part))fail();
        const out=collector();
        if(extension==='docx'){
            const doc=await xml(bytes,entries,type.part,NS.w,'document');const body=direct(doc,NS.w,'body')[0];if(!body)fail();
            for(const p of nodes(body,NS.w,'p')){
                const text=nodes(p,NS.w,'*').filter(n=>['t','tab','br','cr'].includes(n.localName)).filter(n=>{let parent=n.parentElement;while(parent&&!(parent.namespaceURI===NS.w&&parent.localName==='p'))parent=parent.parentElement;return parent===p;}).map(n=>n.localName==='t'?n.textContent:' ').join('');
                out.add(text);
            }
        }else if(extension==='xlsx'){
            await xml(bytes,entries,type.part,NS.s,'workbook');
            const shared=entries.has('xl/sharedStrings.xml')?nodes(await xml(bytes,entries,'xl/sharedStrings.xml',NS.s,'sst'),NS.s,'si').map(si=>nodes(si,NS.s,'t').map(t=>t.textContent).join('')):[];
            let content=false;
            for(const [num,name] of indexed(entries,/^xl\/worksheets\/sheet([1-9]\d*)\.xml$/)){
                const sheet=await xml(bytes,entries,name,NS.s,'worksheet');
                const data=direct(sheet,NS.s,'sheetData')[0];if(!data)continue;
                let started=false;
                for(const row of direct(data,NS.s,'row')){
                    const cells=[];
                    for(const cell of direct(row,NS.s,'c')){
                        const address=cell.getAttribute('r')||'';if(address&&!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(address))fail();
                        let value='';const kind=cell.getAttribute('t')||'n';
                        if(!['n','s','inlineStr','str','b','e','d'].includes(kind))fail();
                        if(direct(cell,NS.s,'f').length)value='[formula omitted]';
                        else if(kind==='inlineStr')value=nodes(cell,NS.s,'t').map(t=>t.textContent).join('');
                        else{
                            value=direct(cell,NS.s,'v')[0]?.textContent??'';
                            if(kind==='s'){
                                if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Number(value)>=shared.length)fail();
                                value=shared[Number(value)];
                            }
                        }
                        if(clean(value))cells.push((address?address+': ':'')+clean(value));
                    }
                    if(cells.length){if(!started){out.add('--- Worksheet '+num+' ---');started=true;}out.add(cells.join(' | '));content=true;}
                }
            }
            if(!content)fail();
        }else{
            await xml(bytes,entries,type.part,NS.p,'presentation');
            let content=false;
            for(const [num,name] of indexed(entries,/^ppt\/slides\/slide([1-9]\d*)\.xml$/)){
                const slide=await xml(bytes,entries,name,NS.p,'sld');let started=false;
                for(const p of nodes(slide,NS.a,'p')){
                    const text=nodes(p,NS.a,'t').map(t=>t.textContent).join('');
                    if(clean(text)){if(!started){out.add('--- Slide '+num+' ---');started=true;}out.add(text);content=true;}
                }
            }
            if(!content)fail();
        }
        return out.result();
    }
    const extension=file=>file.name.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase()??'';
    async function readSelection(files,isCurrent=()=>true){
        if(!Array.isArray(files)||!files.length||files.length>3||files.some(f=>!f.size||!['txt','md','markdown','csv','json','pdf',...Object.keys(types)].includes(extension(f))))fail();
        if(files.reduce((n,f)=>n+f.size,0)>LIMIT.archive||files.filter(f=>!types[extension(f)]&&extension(f)!=='pdf').reduce((n,f)=>n+f.size,0)>12000)fail();
        const sources=[];
        for(const file of files){
            if(!isCurrent())fail();
            const bytes=new Uint8Array(await file.arrayBuffer());if(!isCurrent()||bytes.length!==file.size)fail();
            const ext=extension(file);
            let text=ext==='pdf'?await root.SamithPdfText.extract(bytes,isCurrent):types[ext]?await extractOffice(bytes,ext):decode(bytes);
            if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)||/[\uD800-\uDFFF]/u.test(text))fail();
            text=text.replace(/\r\n?/g,'\n').trim();if(!text||[...text].length>LIMIT.chars||text.split('\n').length>LIMIT.lines)fail();
            sources.push(text);
        }
        const text=sources.length===1?sources[0]:sources.map((s,i)=>'--- Source '+(i+1)+' ---\n'+s).join('\n\n');
        if(!isCurrent()||[...text].length>LIMIT.chars||text.split('\n').length>LIMIT.lines)fail();
        return text;
    }
    const api=Object.freeze({readSelection,extractOffice,directory,member,crc32});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.SamithOfficeText=api;
})(globalThis);
