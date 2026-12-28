'use strict';
// Synthetic in-memory ZIP fixtures; no real user files or external source.
const {deflateRawSync,crc32}=require('node:zlib');
function zip(parts,{stored=false,descriptor=false}={}){
    const locals=[],central=[];let offset=0;
    for(const [name,value] of parts){
        const file=Buffer.from(name),raw=Buffer.from(value),data=stored?raw:deflateRawSync(raw);
        const crc=crc32(raw),flags=0x800|(descriptor?8:0),method=stored?0:8;
        const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(flags,6);local.writeUInt16LE(method,8);
        if(!descriptor){local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(raw.length,22);}
        local.writeUInt16LE(file.length,26);
        let d=Buffer.alloc(0);
        if(descriptor){d=Buffer.alloc(16);d.writeUInt32LE(0x08074b50);d.writeUInt32LE(crc,4);d.writeUInt32LE(data.length,8);d.writeUInt32LE(raw.length,12);}
        locals.push(local,file,data,d);
        const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(flags,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(raw.length,24);c.writeUInt16LE(file.length,28);c.writeUInt32LE(offset,42);
        central.push(c,file);offset+=local.length+file.length+data.length+d.length;
    }
    const dir=Buffer.concat(central),end=Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50);end.writeUInt16LE(parts.length,8);end.writeUInt16LE(parts.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
    return Buffer.concat([...locals,dir,end]);
}
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const S='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const P='http://schemas.openxmlformats.org/presentationml/2006/main';
const A='http://schemas.openxmlformats.org/drawingml/2006/main';
const ct=(part,type)=>['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/'+part+'" ContentType="application/vnd.openxmlformats-officedocument.'+type+'.main+xml"/></Types>'];
function docx(body='<w:p><w:r><w:t>Quarter report</w:t></w:r></w:p><w:p><w:r><w:t>Profit improved.</w:t></w:r></w:p>'){
    return zip([ct('word/document.xml','wordprocessingml.document'),['word/document.xml','<w:document xmlns:w="'+W+'"><w:body>'+body+'</w:body></w:document>']]);
}
function xlsx(){
    return zip([ct('xl/workbook.xml','spreadsheetml.sheet'),['xl/workbook.xml','<workbook xmlns="'+S+'"/>'],
      ['xl/sharedStrings.xml','<sst xmlns="'+S+'"><si><t>Revenue</t></si></sst>'],
      ['xl/worksheets/sheet1.xml','<worksheet xmlns="'+S+'"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>42</v></c><c r="C1"><f>SUM(B1)</f><v>999</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Local text</t></is></c></row></sheetData></worksheet>']],{descriptor:true});
}
function pptx(){
    return zip([ct('ppt/presentation.xml','presentationml.presentation'),['ppt/presentation.xml','<p:presentation xmlns:p="'+P+'"/>'],
      ['ppt/slides/slide1.xml','<p:sld xmlns:p="'+P+'" xmlns:a="'+A+'"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>Milestone</a:t></a:r></a:p><a:p><a:r><a:t>Next steps</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>']],{stored:true});
}
function dtd(){
    return zip([ct('word/document.xml','wordprocessingml.document'),['word/document.xml','<!DOCTYPE document [<!ENTITY alien SYSTEM "https://example.invalid/private">]><w:document xmlns:w="'+W+'"><w:body><w:p><w:r><w:t>&alien;</w:t></w:r></w:p></w:body></w:document>']]);
}
const officeFiles=()=>[['private-quarter.docx',docx()],['private-budget.xlsx',xlsx()],['private-deck.pptx',pptx()]];
const expected='--- Source 1 ---\nQuarter report\nProfit improved.\n\n--- Source 2 ---\n--- Worksheet 1 ---\nA1: Revenue | B1: 42 | C1: [formula omitted]\nA2: Local text\n\n--- Source 3 ---\n--- Slide 1 ---\nMilestone\nNext steps';
module.exports={zip,docx,xlsx,pptx,dtd,officeFiles,expected};
