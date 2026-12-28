/* Samith AI: bounded, local, text-only PDF extraction using bundled PDF.js. */
(function(root){
    'use strict';
    const VERSION='6.5.438';
    const MAX_BYTES=2*1024*1024,MAX_PAGES=20,MAX_CHARS=2500,MAX_LINES=80,MAX_ITEMS=20000,DEADLINE_MS=12000;
    const base=typeof document!=='undefined'&&document.currentScript?new URL('.',document.currentScript.src):null;
    const failure=code=>Object.assign(new Error('PDF text extraction unavailable'),{code});
    const fail=code=>{throw failure(code);};
    const check=bytes=>{
        if(!(bytes instanceof Uint8Array)||bytes.length<8||bytes.length>MAX_BYTES||new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-')fail('pdfInvalid');
    };
    // Use only text-content streams; never render pages, execute PDF actions,
    // open annotations, follow links, load external resources, or run OCR.
    async function collect(doc,isCurrent=()=>true){
        if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>MAX_PAGES)fail('pdfLimit');
        if(doc.isPureXfa)fail('pdfInvalid');
        if(await doc.getPermissions()!==null)fail('pdfPassword');
        const lines=[];let chars=0,items=0,readable=0;
        function add(value){
            if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)||/[\uD800-\uDFFF]/u.test(value))fail('pdfInvalid');
            const line=value.replace(/[\t\r\n ]+/g,' ').trim();if(!line)return;
            chars+=[...line].length+(lines.length?1:0);
            if(chars>MAX_CHARS||lines.length>=MAX_LINES)fail('pdfLimit');
            lines.push(line);
        }
        for(let number=1;number<=doc.numPages;number++){
            if(!isCurrent())fail('pdfCancelled');
            const page=await doc.getPage(number);
            const reader=page.streamTextContent({includeMarkedContent:false,disableNormalization:false}).getReader();
            let line='',started=false,done=false;
            function flush(){
                if(!line.trim()){line='';return;}
                if(!started){add('--- PDF page '+number+' ---');started=true;readable++;}
                add(line);line='';
            }
            try{
                for(;;){
                    if(!isCurrent())fail('pdfCancelled');
                    const chunk=await reader.read();
                    if(chunk.done){done=true;break;}
                    if(!Array.isArray(chunk.value?.items))fail('pdfInvalid');
                    for(const item of chunk.value.items){
                        if(++items>MAX_ITEMS)fail('pdfLimit');
                        if(typeof item.str!=='string')continue;
                        const text=item.str.replace(/[\t\r\n ]+/g,' ');
                        if(text)line+=(line&&!line.endsWith(' ')&&!text.startsWith(' ')?' ':'')+text;
                        if([...line].length>MAX_CHARS)fail('pdfLimit');
                        if(item.hasEOL)flush();
                    }
                }
                flush();
                if(!started)add('--- PDF page '+number+' (no extractable text) ---');
            }finally{
                // On early failure the enclosing dedicated worker is terminated.
                // Do not race PDF.js stream-close messages by separately cancelling.
                reader.releaseLock();
                if(done)page.cleanup();
            }
        }
        if(!readable)fail('pdfNoText');
        if(!isCurrent())fail('pdfCancelled');
        return lines.join('\n');
    }
    async function extract(bytes,isCurrent=()=>true){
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
            return collect(doc,()=>!finished&&isCurrent());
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
    const api=Object.freeze({extract,collect,check});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.SamithPdfText=api;
})(globalThis);
