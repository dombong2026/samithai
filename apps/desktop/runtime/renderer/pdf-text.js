/* Samith AI: bounded, local, text-only PDF extraction using bundled PDF.js. */
(function(root){
    'use strict';
    const VERSION='6.5.438';
    const MAX_BYTES=2*1024*1024,MAX_PAGES=20,MAX_CHARS=2500,MAX_LINES=80,MAX_ITEMS=20000,MAX_REVIEW_CHARS=65536,DEADLINE_MS=12000;
    const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
    const failure=code=>Object.assign(new Error('PDF text extraction unavailable'),{code});
    const fail=code=>{throw failure(code);};
    const check=bytes=>{
        if(!(bytes instanceof Uint8Array)||bytes.length<8||bytes.length>MAX_BYTES||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-')fail('pdfInvalid');
    };
    // Use only text-content streams; never render pages, execute PDF actions,
    // open annotations, follow links, load external resources, or run OCR.
    async function walkPages(doc,isCurrent,maxChars){
        if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>MAX_PAGES)fail('pdfLimit');
        if(doc.isPureXfa)fail('pdfInvalid');
        if(await doc.getPermissions()!==null)fail('pdfPassword');
        const pages=[];let chars=0,items=0,readable=0;
        for(let number=1;number<=doc.numPages;number++){
            if(!isCurrent())fail('pdfCancelled');
            const page=await doc.getPage(number);
            const reader=page.streamTextContent({includeMarkedContent:false,disableNormalization:false}).getReader();
            const lines=[];let line='',done=false;
            function flush(){
                if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(line)||/[\uD800-\uDFFF]/u.test(line))fail('pdfInvalid');
                const value=line.replace(/[\t\r\n ]+/g,' ').trim();line='';
                if(!value)return;
                chars+=[...value].length+(chars?1:0);
                if(chars>maxChars)fail('pdfLimit');
                lines.push(value);
            }
            try{
                for(;;){
                    if(!isCurrent())fail('pdfCancelled');
                    const chunk=await reader.read();
                    if(!isCurrent())fail('pdfCancelled');
                    if(chunk.done){done=true;break;}
                    if(!Array.isArray(chunk.value?.items))fail('pdfInvalid');
                    for(const item of chunk.value.items){
                        if(++items>MAX_ITEMS)fail('pdfLimit');
                        if(typeof item.str!=='string')continue;
                        // Cap intermediate UTF-16 buffers before normalization.
                        if(item.str.length>maxChars*2)fail('pdfLimit');
                        const text=item.str.replace(/[\t\r\n ]+/g,' ');
                        if(text)line+=(line&&!line.endsWith(' ')&&!text.startsWith(' ')?' ':'')+text;
                        if(line.length>maxChars*2||[...line].length>maxChars)fail('pdfLimit');
                        if(item.hasEOL)flush();
                    }
                }
                flush();
                if(lines.length)readable++;
                pages.push({page:number,text:lines.join('\n')});
            }finally{
                // A failed read is not partially returned; the outer worker is terminated.
                reader.releaseLock();
                if(done)page.cleanup();
            }
        }
        if(!readable)fail('pdfNoText');
        if(!isCurrent())fail('pdfCancelled');
        return pages;
    }
    async function collect(doc,isCurrent=()=>true){
        const pages=await walkPages(doc,isCurrent,MAX_CHARS),lines=[];
        for(const {page,text} of pages){
            lines.push('--- PDF page '+page+(text?' ---':' (no extractable text) ---'));
            if(text)lines.push(...text.split('\n'));
        }
        const value=lines.join('\n');
        if([...value].length>MAX_CHARS||lines.length>MAX_LINES)fail('pdfLimit');
        return value;
    }
    // Review more extracted text without increasing the direct AI prompt limit.
    // The caller chooses and explicitly saves one bounded section at a time.
    async function collectReview(doc,isCurrent=()=>true){
        return walkPages(doc,isCurrent,MAX_REVIEW_CHARS);
    }
    async function extractWith(bytes,isCurrent,collector){
        check(bytes);if(!base||typeof Worker!=='function')fail('pdfEngine');
        // Fixed paths under the same locally installed application; no user
        // URL, CDN, fake-worker fallback or runtime package download.
        let port,worker,task,finished=false,timer,poll,rejectOperation;
        const interrupted=new Promise((_,reject)=>{rejectOperation=reject;});
        const abort=(code)=>rejectOperation(failure(code));
        timer=setTimeout(()=>abort('pdfTimeout'),DEADLINE_MS);
        poll=setInterval(()=>{if(!isCurrent())abort('pdfCancelled');},100);
        const work=async()=>{
            let pdf;
            try{pdf=await import(new URL('pdfjs/pdf.module.js',base).href);}catch{fail('pdfEngine');}
            if(finished||!isCurrent())fail('pdfCancelled');
            if(pdf.version!==VERSION)fail('pdfEngine');
            try{port=new Worker(new URL('pdfjs/pdf.worker.js',base),{type:'module'});}catch{fail('pdfEngine');}
            port.addEventListener('error',()=>abort('pdfEngine'),{once:true});
            port.addEventListener('messageerror',()=>abort('pdfInvalid'),{once:true});
            worker=pdf.PDFWorker.create({port,verbosity:0});
            task=pdf.getDocument({
                data:bytes,worker,verbosity:0,stopAtErrors:true,
                disableFontFace:true,useSystemFonts:false,enableXfa:false,
                disableRange:true,disableStream:true,disableAutoFetch:true,
                useWorkerFetch:false,useWasm:false,disableWorkerRendering:true,
                isOffscreenCanvasSupported:false,isImageDecoderSupported:false,maxImageSize:1,
            });
            task.onPassword=()=>abort('pdfPassword');
            const doc=await task.promise;
            return collector(doc,()=>!finished&&isCurrent());
        };
        try{return await Promise.race([work(),interrupted]);}
        catch(error){
            if(error?.code==='pdfLimit'||error?.code==='pdfNoText'||error?.code==='pdfPassword'||error?.code==='pdfTimeout'||error?.code==='pdfEngine'||error?.code==='pdfCancelled'||error?.code==='pdfInvalid')throw error;
            if(error?.name==='PasswordException')fail('pdfPassword');
            fail('pdfInvalid');
        }finally{
            finished=true;clearTimeout(timer);clearInterval(poll);
            // Never wait indefinitely for cleanup on an untrusted document.
            if(task)void task.destroy().catch(()=>{});
            if(worker)worker.destroy();
            if(port)port.terminate();
        }
    }
    const extract=(bytes,isCurrent=()=>true)=>extractWith(bytes,isCurrent,collect);
    const extractReview=(bytes,isCurrent=()=>true)=>extractWith(bytes,isCurrent,collectReview);
    const api=Object.freeze({extract,collect,extractReview,collectReview,check});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.SamithPdfText=api;
})(globalThis);
