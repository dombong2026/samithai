/* Shared build-time source, independent same-origin Web API or native scoped IPC. */
(function(root){
 'use strict';
 const words={
 en:{open:'Knowledge library',heading:'Private knowledge library',description:'Save reviewed text excerpts for later document analysis. AI processing requires an explicit action.',search:'Search saved excerpts',find:'Search',semantic:'Search by meaning',semanticWebHelp:'Ranks up to 12 recently updated sources using the approved hosted embedding model. This search does not save vectors.',semanticDesktopHelp:'Ranks up to 12 recent sources using local BGE-M3. Install it with Ollama first. This search does not save vectors.',semanticDisabled:'Meaning search is disabled on this Web server. Keyword search remains available.',semanticWebConsent:'Send this query and the titles and text of up to 12 recent saved excerpts to the approved private hosted Ollama embedding engine? No chat will be generated.',semanticDesktopConsent:'Process this query and the titles and text of up to 12 recent saved excerpts with the local Ollama embedding model? No chat will be generated.',semanticModelWeb:'The approved embedding model (bge-m3:latest) is unavailable on the server.',semanticModelDesktop:'Install bge-m3 locally using ollama pull bge-m3 (internet and disk space required), then try again.',semanticFailure:'Meaning search failed. The previous source list was kept.',semanticBusy:'The AI engine is busy. Try again shortly.',semanticConflict:'A source changed during search. Try the search again.',semanticRanked:'Ranked by meaning, not certainty.',semanticExamined:'sources examined (up to 12 recent)',semanticNoSources:'No saved sources to rank.',qa:'Prepare Q&A draft',question:'Question',new:'New source',copy:'Copy current document excerpt',title:'Source title',body:'Reviewed text',save:'Save source',use:'Use as document draft',remove:'Delete source',close:'Close',empty:'No saved sources match.',saved:'Source saved.',savedListError:'Source saved. Reopen the library to refresh the full list.',savedSources:'Saved sources',add:'Select for comparison',selected:'Selected sources',removeSelected:'Remove',clearSelected:'Clear selection',useSelected:'Use selected sources',selectionHelp:'Choose up to three saved sources. Titles and excerpts share the document limit.',selectionLimit:'The selected text exceeds 2,500 characters or 80 lines. Remove a source or save a shorter excerpt.',selectionConflict:'A selected source changed or was deleted. Remove it and select the current revision again.',selectionAdded:'Source added to selection.',deleted:'Source deleted.',discard:'Discard unsaved library edits?',confirmDelete:'Delete this saved source? Previously saved conversations are not changed.',replace:'Replace the current unsent draft with this source?',invalid:'Use a title of 1–100 characters and text of 1–2,500 characters, up to 80 lines.',error:'Library request failed. Your unsaved text was kept.',conflict:'This source has changed. Reload it before saving or deleting.',limit:'The library is limited to 50 sources.',storage:'Local library is unavailable. Existing data was not overwritten.',loading:'Loading…',loaded:'Source loaded.',characters:'characters',lines:'lines',webPrivacy:'Saved text is encrypted in your Web account. Deleting a source does not delete past chats or backups.',desktopPrivacy:'Saved text stays on this device in local storage protected by OS permissions; it is not app-encrypted.'},
 km:{open:'បណ្ណាល័យចំណេះដឹង',heading:'បណ្ណាល័យចំណេះដឹងឯកជន',description:'រក្សាទុកអត្ថបទដែលបានពិនិត្យសម្រាប់ការវិភាគឯកសារពេលក្រោយ។ ដំណើរការ AI ត្រូវការសកម្មភាពជាក់លាក់ពីអ្នក។',search:'ស្វែងរកអត្ថបទដែលបានរក្សាទុក',find:'ស្វែងរក',semantic:'ស្វែងរកតាមអត្ថន័យ',semanticWebHelp:'តម្រៀបប្រភពដែលបានធ្វើបច្ចុប្បន្នភាពថ្មីៗរហូតដល់ ១២ ដោយគំរូបង្កប់លើម៉ាស៊ីនមេ។ ការស្វែងរកនេះមិនរក្សាទុកវ៉ិចទ័រទេ។',semanticDesktopHelp:'តម្រៀបប្រភពថ្មីៗរហូតដល់ ១២ ដោយ BGE-M3 ក្នុងម៉ាស៊ីន។ ដំឡើងវាតាម Ollama ជាមុន។ ការស្វែងរកនេះមិនរក្សាទុកវ៉ិចទ័រទេ។',semanticDisabled:'ការស្វែងរកតាមអត្ថន័យត្រូវបានបិទលើម៉ាស៊ីនមេ Web នេះ។ អាចស្វែងរកតាមពាក្យបាន។',semanticWebConsent:'ផ្ញើសំណួរ ចំណងជើង និងអត្ថបទប្រភពថ្មីៗរហូតដល់ ១២ ទៅម៉ាស៊ីនគំរូបង្កប់ Ollama ឯកជនដែលបានអនុម័ត? មិនបង្កើតការសន្ទនាទេ។',semanticDesktopConsent:'ដំណើរការសំណួរ ចំណងជើង និងអត្ថបទប្រភពថ្មីៗរហូតដល់ ១២ ដោយគំរូបង្កប់ Ollama ក្នុងម៉ាស៊ីន? មិនបង្កើតការសន្ទនាទេ។',semanticModelWeb:'គំរូបង្កប់ដែលបានអនុម័ត (bge-m3:latest) មិនអាចប្រើបានលើម៉ាស៊ីនមេ។',semanticModelDesktop:'ដំឡើង bge-m3 ក្នុងម៉ាស៊ីនដោយ ollama pull bge-m3 (ត្រូវការអ៊ីនធឺណិត និងទំហំថាស) រួចសាកល្បងម្តងទៀត។',semanticFailure:'ការស្វែងរកតាមអត្ថន័យបរាជ័យ។ បញ្ជីប្រភពមុនត្រូវបានរក្សាទុក។',semanticBusy:'ម៉ាស៊ីន AI កំពុងរវល់។ សាកល្បងម្តងទៀត។',semanticConflict:'ប្រភពបានផ្លាស់ប្ដូរពេលស្វែងរក។ សូមស្វែងរកម្តងទៀត។',semanticRanked:'តម្រៀបតាមអត្ថន័យ មិនមែនភាពប្រាកដប្រជា។',semanticExamined:'ប្រភពត្រូវបានពិនិត្យ (ថ្មីៗរហូតដល់ ១២)',semanticNoSources:'មិនមានប្រភពសម្រាប់តម្រៀប។',qa:'ប្រើសម្រាប់សំណួរចម្លើយ',question:'សំណួរ',new:'ប្រភពថ្មី',copy:'ចម្លងអត្ថបទឯកសារបច្ចុប្បន្ន',title:'ចំណងជើងប្រភព',body:'អត្ថបទដែលបានពិនិត្យ',save:'រក្សាទុកប្រភព',use:'ប្រើជាសេចក្ដីព្រាងឯកសារ',remove:'លុបប្រភព',close:'បិទ',empty:'រកមិនឃើញប្រភពដែលត្រូវគ្នា។',saved:'បានរក្សាទុកប្រភព។',savedListError:'បានរក្សាទុកប្រភព។ សូមបើកបណ្ណាល័យឡើងវិញដើម្បីធ្វើបច្ចុប្បន្នភាពបញ្ជី។',savedSources:'ប្រភពដែលបានរក្សាទុក',add:'ជ្រើសសម្រាប់ការប្រៀបធៀប',selected:'ប្រភពដែលបានជ្រើស',removeSelected:'ដកចេញ',clearSelected:'សម្អាតជម្រើស',useSelected:'ប្រើប្រភពដែលបានជ្រើស',selectionHelp:'ជ្រើសប្រភពដែលបានរក្សាទុករហូតដល់ ៣។ ចំណងជើង និងអត្ថបទរាប់បញ្ចូលក្នុងកម្រិតឯកសារ។',selectionLimit:'អត្ថបទដែលបានជ្រើសលើស ២,៥០០ តួអក្សរ ឬ ៨០ បន្ទាត់។ ដកប្រភពមួយចេញ ឬរក្សាទុកអត្ថបទខ្លីជាងនេះ។',selectionConflict:'ប្រភពដែលបានជ្រើសត្រូវបានកែប្រែ ឬលុប។ ដកវាចេញ រួចជ្រើសកំណែបច្ចុប្បន្នម្តងទៀត។',selectionAdded:'បានបន្ថែមប្រភពទៅក្នុងជម្រើស។',deleted:'បានលុបប្រភព។',discard:'បោះបង់ការកែប្រែបណ្ណាល័យដែលមិនទាន់រក្សាទុក?',confirmDelete:'លុបប្រភពដែលបានរក្សាទុក? ការសន្ទនាពីមុនមិនផ្លាស់ប្ដូរទេ។',replace:'ជំនួសសេចក្ដីព្រាងដែលមិនទាន់ផ្ញើដោយប្រភពនេះ?',invalid:'ប្រើចំណងជើង ១–១០០ តួអក្សរ និងអត្ថបទ ១–២,៥០០ តួអក្សរ មិនលើស ៨០ បន្ទាត់។',error:'សំណើបណ្ណាល័យបរាជ័យ។ អត្ថបទមិនទាន់រក្សាទុកត្រូវបានរក្សាទុកក្នុងសេចក្ដីព្រាង។',conflict:'ប្រភពនេះបានផ្លាស់ប្ដូរ។ សូមបើកវាឡើងវិញមុនរក្សាទុក ឬលុប។',limit:'បណ្ណាល័យមានកំណត់ ៥០ ប្រភព។',storage:'បណ្ណាល័យក្នុងម៉ាស៊ីនមិនអាចប្រើបាន។ ទិន្នន័យដែលមានស្រាប់មិនត្រូវបានសរសេរជាន់ទេ។',loading:'កំពុងផ្ទុក…',loaded:'បានផ្ទុកប្រភព។',characters:'តួអក្សរ',lines:'បន្ទាត់',webPrivacy:'អត្ថបទត្រូវបានអ៊ិនគ្រីបក្នុងគណនី Web របស់អ្នក។ ការលុបប្រភពមិនលុបការសន្ទនាចាស់ ឬទិន្នន័យបម្រុងទេ។',desktopPrivacy:'អត្ថបទនៅតែលើឧបករណ៍នេះ ការពារដោយសិទ្ធិប្រព័ន្ធប្រតិបត្តិការ។ កម្មវិធីមិនអ៊ិនគ្រីបទេ។'}
 };
 Object.assign(words.en,{
  indexHeading:'Persistent search index',indexBuild:'Build index',indexRebuild:'Rebuild index',indexRemove:'Remove index',indexSearch:'Search indexed sources',
  indexCount:'indexed sources',indexUnavailable:'Index status unavailable. Keyword search still works.',indexDisabled:'Index creation and indexed search are disabled on this Web server.',
  indexNotBuilt:'Not indexed. Build an index of this saved revision for future searches.',indexBuilt:'Indexed for this saved revision. Rebuild if the model changes; editing removes the index.',
  indexWebConsent:'Send this saved title and text in bounded passages to the private hosted Ollama engine and store encrypted derived vectors for future searches?',
  indexDesktopConsent:'Process this saved title and text in bounded passages with local Ollama and store derived vectors on this device (not app-encrypted) for future searches?',
  indexSearchConsent:'Process only the search query with the approved Ollama model and compare it with stored vectors? No source text will be sent during this search.',
  indexRemoveConsent:'Remove the derived search vectors for this source? The source and past chats stay unchanged.',
  indexSaved:'Search index saved.',indexRemoved:'Search index removed.',indexNoResults:'No compatible indexed sources. Build or rebuild an index first.',
  indexRanked:'indexed sources examined',indexStale:'indexes need rebuilding for the current model',indexPart:'Best matching passage',indexPartOf:'of',indexError:'Index request failed. The saved source was not changed.'
 });
 Object.assign(words.km,{
  indexHeading:'លិបិក្រមស្វែងរកដែលរក្សាទុក',indexBuild:'បង្កើតលិបិក្រម',indexRebuild:'បង្កើតឡើងវិញ',indexRemove:'លុបលិបិក្រម',indexSearch:'ស្វែងរកប្រភពមានលិបិក្រម',
  indexCount:'ប្រភពមានលិបិក្រម',indexUnavailable:'មិនអាចមើលស្ថានភាពលិបិក្រមបាន។ អាចស្វែងរកតាមពាក្យបាន។',indexDisabled:'ការបង្កើត និងស្វែងរកលិបិក្រមត្រូវបានបិទលើម៉ាស៊ីនមេ Web។',
  indexNotBuilt:'មិនទាន់មានលិបិក្រម។ បង្កើតលិបិក្រមសម្រាប់កំណែដែលបានរក្សាទុកនេះ។',indexBuilt:'មានលិបិក្រមសម្រាប់កំណែនេះ។ បង្កើតឡើងវិញបើគំរូផ្លាស់ប្ដូរ។ ការកែអត្ថបទនឹងលុបលិបិក្រម។',
  indexWebConsent:'ផ្ញើចំណងជើង និងអត្ថបទដែលបានរក្សាទុកជាផ្នែកៗទៅ Ollama ឯកជនលើម៉ាស៊ីនមេ ហើយរក្សាទុកវ៉ិចទ័រដែលបានអ៊ិនគ្រីបសម្រាប់ស្វែងរក?',
  indexDesktopConsent:'ដំណើរការចំណងជើង និងអត្ថបទជាផ្នែកៗដោយ Ollama ក្នុងម៉ាស៊ីន ហើយរក្សាទុកវ៉ិចទ័រលើឧបករណ៍នេះ (កម្មវិធីមិនអ៊ិនគ្រីបទេ) សម្រាប់ស្វែងរក?',
  indexSearchConsent:'ដំណើរការតែសំណួរស្វែងរកដោយ Ollama ហើយប្រៀបធៀបនឹងវ៉ិចទ័រដែលបានរក្សាទុក? មិនផ្ញើអត្ថបទប្រភពទេ។',
  indexRemoveConsent:'លុបវ៉ិចទ័រស្វែងរកសម្រាប់ប្រភពនេះ? ប្រភព និងការសន្ទនាចាស់នៅដដែល។',
  indexSaved:'បានរក្សាទុកលិបិក្រម។',indexRemoved:'បានលុបលិបិក្រម។',indexNoResults:'មិនមានលិបិក្រមដែលត្រូវគ្នា។ បង្កើតលិបិក្រមជាមុន។',
  indexRanked:'បានពិនិត្យប្រភពមានលិបិក្រម',indexStale:'លិបិក្រមត្រូវបង្កើតឡើងវិញសម្រាប់គំរូបច្ចុប្បន្ន',indexPart:'ផ្នែកដែលត្រូវគ្នាបំផុត',indexPartOf:'នៃ',indexError:'សំណើលិបិក្រមបរាជ័យ។ ប្រភពដែលបានរក្សាទុកមិនផ្លាស់ប្ដូរទេ។'
 });
 Object.assign(words.en,{passages:'Review saved passages',passageHelp:'Overlapping windows of up to 800 characters. Boundaries may split lines. Outer whitespace is omitted from the selection.',passage:'Passage',draftLines:'Draft',savedLines:'Saved excerpt',previous:'Previous',next:'Next',selectPassage:'Select passage',blankPassage:'This passage contains only whitespace.',reportDraft:'Prepare research report',summaryDraft:'Prepare summary draft',exportEvidence:'Export evidence',exportFormat:'Evidence format',exportHelp:'Exports contain private saved excerpts and the active meaning-search question, if any. Files are not encrypted or deleted by the library. No AI answer is generated.',exported:'Evidence exported.',exportCancelled:'Export cancelled.'});
 Object.assign(words.km,{passages:'ពិនិត្យផ្នែកអត្ថបទដែលបានរក្សាទុក',passageHelp:'ផ្នែកត្រួតគ្នារហូតដល់ ៨០០ តួអក្សរ។ ព្រំដែនអាចកាត់បន្ទាត់។ ចន្លោះទទេនៅដើមនិងចុងត្រូវបានដកចេញ។',passage:'ផ្នែក',draftLines:'សេចក្ដីព្រាង',savedLines:'អត្ថបទដែលបានរក្សាទុក',previous:'មុន',next:'បន្ទាប់',selectPassage:'ជ្រើសផ្នែក',blankPassage:'ផ្នែកនេះមានតែចន្លោះទទេ។',reportDraft:'រៀបចំរបាយការណ៍ស្រាវជ្រាវ',summaryDraft:'រៀបចំសេចក្ដីព្រាងសង្ខេប',exportEvidence:'នាំចេញភស្តុតាង',exportFormat:'ទម្រង់ភស្តុតាង',exportHelp:'ឯកសារនាំចេញមានអត្ថបទឯកជន និងសំណួរស្វែងរកតាមអត្ថន័យបច្ចុប្បន្ន ប្រសិនបើមាន។ បណ្ណាល័យមិនអ៊ិនគ្រីប ឬលុបឯកសារទាំងនេះទេ។ មិនបង្កើតចម្លើយ AI ទេ។',exported:'បាននាំចេញភស្តុតាង។',exportCancelled:'បានបោះបង់ការនាំចេញ។'});
 Object.assign(words.en,{fileImport:'Review a larger text file',fileHelp:'TXT, MD, CSV or JSON · up to 64 KiB UTF-8 · divided into excerpts of up to 2,400 characters and 80 lines. Only sections you load and explicitly save enter your library. The file is held temporarily on this device; original file positions are not retained after saving.',chooseFile:'Choose text file',fileSection:'File section',fileClear:'Clear file',fileLoad:'Load section as new source',fileLoaded:'File reviewed. Choose a section to load.',fileDraft:'Section loaded as an unsaved source. Review the title and text, then save.',fileSource:'Imported excerpt',fileInvalid:'Choose a nonempty valid UTF-8 TXT, MD, CSV or JSON file no larger than 64 KiB, with at most 100 review sections.',fileReading:'Reading text file…',fileOriginal:'File positions (LF-normalized)',filePreview:'Selected file section'});
 Object.assign(words.km,{fileImport:'ពិនិត្យឯកសារអត្ថបទធំជាងមុន',fileHelp:'TXT, MD, CSV ឬ JSON · UTF-8 រហូតដល់ ៦៤ KiB · បែងចែកជាផ្នែករហូតដល់ ២,៤០០ តួអក្សរ និង ៨០ បន្ទាត់។ មានតែផ្នែកដែលអ្នកបញ្ចូល និងរក្សាទុកដោយផ្ទាល់ប៉ុណ្ណោះចូលបណ្ណាល័យ។ ឯកសារស្ថិតលើឧបករណ៍នេះជាបណ្ដោះអាសន្ន។ ទីតាំងឯកសារដើមមិនត្រូវបានរក្សាទុកទេ។',chooseFile:'ជ្រើសឯកសារអត្ថបទ',fileSection:'ផ្នែកឯកសារ',fileClear:'សម្អាតឯកសារ',fileLoad:'បញ្ចូលផ្នែកជាប្រភពថ្មី',fileLoaded:'បានពិនិត្យឯកសារ។ ជ្រើសផ្នែកដើម្បីបញ្ចូល។',fileDraft:'បានបញ្ចូលផ្នែកជាប្រភពមិនទាន់រក្សាទុក។ ពិនិត្យចំណងជើង និងអត្ថបទ រួចរក្សាទុក។',fileSource:'អត្ថបទនាំចូល',fileInvalid:'ជ្រើសឯកសារ TXT, MD, CSV ឬ JSON UTF-8 មិនទទេ ទំហំមិនលើស ៦៤ KiB និងមិនលើស ១០០ ផ្នែក។',fileReading:'កំពុងអានឯកសារអត្ថបទ…',fileOriginal:'ទីតាំងឯកសារ (LF)',filePreview:'ផ្នែកឯកសារដែលបានជ្រើស'});
 Object.assign(words.en,{
  fileImport:'Review larger text and PDF files',chooseFile:'Choose text or PDF file',
  fileHelp:'TXT, MD, CSV or JSON up to 64 KiB, or selectable-text PDF up to 2 MiB / 20 pages (65,536 extracted characters). Review one section at a time; only explicitly saved excerpts enter your library. For simple scans, use image or scanned PDF review.',
  pdfReading:'Extracting selectable PDF text locally…',pdfPage:'PDF page',pdfPart:'part',pdfCoordinates:'Extracted page text',pdfSource:'Imported PDF page',pdfEmptyPage:'No selectable text on this page. Try image or scanned PDF review.',
  pdfInvalid:'This PDF is damaged or unsupported.',pdfLimit:'PDF review exceeds the 2 MiB, 20-page, 65,536-character or 100-section limit.',
  pdfPassword:'Protected or encrypted PDFs are not supported.',pdfNoText:'No selectable text found. Try image or scanned PDF review.',
  pdfEngine:'Local PDF engine unavailable. Rebuild or reinstall Samith AI.',pdfTimeout:'PDF review timed out. Choose a smaller PDF.',pdfCancelled:'PDF review cancelled.'
 });
 Object.assign(words.km,{
  fileImport:'ពិនិត្យឯកសារអត្ថបទ និង PDF ធំៗ',chooseFile:'ជ្រើសឯកសារអត្ថបទ ឬ PDF',
  fileHelp:'TXT, MD, CSV ឬ JSON រហូតដល់ ៦៤ KiB ឬ PDF មានអត្ថបទអាចជ្រើសរើសបាន រហូតដល់ ២ MiB / ២០ ទំព័រ (៦៥,៥៣៦ តួអក្សរស្រង់ចេញ)។ ពិនិត្យម្តងមួយផ្នែក។ រក្សាទុកតែអត្ថបទដែលបានជ្រើស។ សម្រាប់ឯកសារស្កេនសាមញ្ញ ប្រើការពិនិត្យរូបភាព ឬ PDF ស្កេន។',
  pdfReading:'កំពុងស្រង់អត្ថបទ PDF លើឧបករណ៍នេះ…',pdfPage:'ទំព័រ PDF',pdfPart:'ផ្នែក',pdfCoordinates:'អត្ថបទស្រង់ពីទំព័រ',pdfSource:'ទំព័រ PDF នាំចូល',pdfEmptyPage:'ទំព័រនេះគ្មានអត្ថបទដែលអាចជ្រើសរើសបាន។ សាកល្បងពិនិត្យរូបភាព ឬ PDF ស្កេន។',
  pdfInvalid:'ឯកសារ PDF នេះខូច ឬមិនគាំទ្រ។',pdfLimit:'PDF លើស ២ MiB, ២០ ទំព័រ, ៦៥,៥៣៦ តួអក្សរ ឬ ១០០ ផ្នែក។',
  pdfPassword:'មិនទទួល PDF ការពារដោយពាក្យសម្ងាត់ ឬអ៊ិនគ្រីបទេ។',pdfNoText:'រកមិនឃើញអត្ថបទដែលអាចជ្រើសរើសបាន។ សាកល្បងពិនិត្យរូបភាព ឬ PDF ស្កេន។',
  pdfEngine:'ម៉ាស៊ីន PDF ក្នុងឧបករណ៍មិនអាចប្រើបាន។ សូមដំឡើង Samith AI ម្តងទៀត។',pdfTimeout:'ការស្រង់ PDF អស់ពេលកំណត់។ សូមជ្រើស PDF តូចជាងនេះ។',pdfCancelled:'បានបោះបង់ការពិនិត្យ PDF។'
 });
 const FILE_BYTES=65536,FILE_CHARS=2400,FILE_LINES=80,FILE_SECTIONS=100;
 const OCR_STAGE_MAX=6;
 const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const titleValid=value=>typeof value==='string'&&!!value.trim()&&[...value].length<=100&&!/[\x00-\x1f\x7f]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value);
 const normalized=value=>value.replace(/\r\n?/g,'\n').trim();
 const bodyValid=value=>typeof value==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value)&&!!normalized(value)&&[...normalized(value)].length<=2500&&normalized(value).split('\n').length<=80;
 // Explicit staged OCR sections, not persistent files or verified document provenance.
 function composeOcrStage(entries){
  const fail=code=>{throw Object.assign(Error('Invalid staged OCR'),{code})};
  if(!Array.isArray(entries)||!entries.length||entries.length>OCR_STAGE_MAX)fail('stageLimit');
  const keys=new Set(),texts=[];
  for(const e of entries){
   if(!e||!Number.isInteger(e.page)||e.page<0||e.page>20||!Number.isInteger(e.rotation)||e.rotation<0||e.rotation>3||
      !Number.isInteger(e.part)||!Number.isInteger(e.parts)||e.part<1||e.part>e.parts||e.parts>FILE_SECTIONS||
      !['eng','khm'].includes(e.language)||!['block','page','line'].includes(e.profile)||!bodyValid(e.text)||
      !Number.isInteger(e.width)||!Number.isInteger(e.height)||e.width<1||e.height<1||e.width>4096||e.height>4096||e.width*e.height>4000000)fail('stageInvalid');
   const r=e.region;
   if(r!==null&&(!r||Object.keys(r).sort().join(',')!=='height,width,x,y'||![r.x,r.y,r.width,r.height].every(Number.isInteger)||
      r.x<0||r.y<0||r.width<16||r.height<16||r.x+r.width>e.width||r.y+r.height>e.height))fail('stageInvalid');
   const key=[e.page,e.rotation,e.width,e.height,r?r.x:'full',r?.y,r?.width,r?.height,e.part].join(':');
   if(keys.has(key))fail('stageDuplicate');
   keys.add(key);texts.push(normalized(e.text));
  }
  const text=texts.join('\n\n');
  if(!bodyValid(text))fail('stageLimit');
  return {text,chars:[...text].length,lines:text.split('\n').length};
 }
 // Literal, case-sensitive Unicode search. Textarea selection offsets are UTF-16;
 // limits are code points. No regular expressions, case folding, normalization or AI.
 function correctionToken(value,allowEmpty=false){
  return typeof value==='string'&&(allowEmpty||value.length>0)&&[...value].length<=160&&!/[\x00-\x1f\x7f]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value);
 }
 function correctionMatches(text,needle){
  if(typeof text!=='string'||text.length>5000||!bodyValid(text)||!correctionToken(needle))return [];
  const matches=[];
  for(let start=0;(start=text.indexOf(needle,start))!==-1;start+=needle.length)matches.push(start);
  return matches;
 }
 function planCorrection(text,needle,replacement,occurrence=null){
  const fail=code=>{throw Object.assign(Error('Invalid text correction'),{code})};
  if(!correctionToken(needle)||!correctionToken(replacement,true)||needle===replacement)fail('correctionInvalid');
  const matches=correctionMatches(text,needle);
  if(!matches.length||!(occurrence===null||Number.isInteger(occurrence)&&occurrence>=0&&occurrence<matches.length))fail('correctionInvalid');
  const chosen=occurrence===null?matches:[matches[occurrence]];
  let result='',cursor=0;
  for(const start of chosen){result+=text.slice(cursor,start)+replacement;cursor=start+needle.length}
  result+=text.slice(cursor);
  if(result.length>5000||!bodyValid(result))fail('correctionLimit');
  return {text:result,count:chosen.length};
 }
 // Bounded, local edit counts; normalization is for comparison only.
 function reviewText(raw,required=false){
  if(typeof raw!=='string'||raw.length>20000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(raw)||/[\uD800-\uDFFF]/u.test(raw))throw Error('Invalid excerpt');
  const value=raw.replace(/\r\n?/g,'\n').trim().normalize('NFC');
  if([...value].length>2500||value.split('\n').length>80||required&&!value)throw Error('Excerpt exceeds limits or reference is blank');
  return value;
 }
 function sequenceDistance(a,b){
  // Two reusable bounded rows; no full matrix or retained source text.
  let previous=new Uint16Array(b.length+1),row=new Uint16Array(b.length+1);
  for(let j=0;j<=b.length;j++)previous[j]=j;
  for(let i=0;i<a.length;i++){
   row[0]=i+1;
   for(let j=0;j<b.length;j++)row[j+1]=Math.min(previous[j+1]+1,row[j]+1,previous[j]+Number(a[i]!==b[j]));
   [previous,row]=[row,previous];
  }
  return previous[b.length];
 }
 function evaluateReview(reference,actual){
  const expected=reviewText(reference,true),recognized=reviewText(actual);
  const tokens=s=>s?s.split(/\s+/u):[],lines=s=>s?s.split('\n'):[];
  const rate=(a,b)=>{const edits=sequenceDistance(a,b);return {edits,referenceUnits:b.length,errorRate:Math.round(edits/b.length*10000)/10000}};
  return {exact:recognized===expected,codePoints:rate([...recognized],[...expected]),whitespaceTokens:rate(tokens(recognized),tokens(expected)),lineSequence:rate(lines(recognized),lines(expected))};
 }
 function reviewValid(value,required=false){
  try{if(value.length>5000)return false;return typeof reviewText(value,required)==='string'}catch{return false}
 }
 const summaryValid=s=>s&&typeof s.id==='string'&&idPattern.test(s.id)&&titleValid(s.title)&&Number.isInteger(s.revision)&&s.revision>=0&&s.revision<=1000000;
 const detailValid=s=>summaryValid(s)&&bodyValid(s.body);
 const invalid=()=>Object.assign(Error('Invalid evidence selection'),{code:'invalid'});
 // Coordinates are inclusive Unicode code-point offsets and LF line numbers in the saved excerpt.
 // Match index algorithm v1 (800 code points, 720 stride); never infer original file/page positions.
 function span(chars,offset,length){
  const raw=chars.slice(offset,offset+length).join(''),text=raw.trim();
  if(!text)return null;
  const start=offset+[...raw.slice(0,raw.length-raw.trimStart().length)].length,end=start+[...text].length-1;
  const line=i=>1+chars.slice(0,i).filter(c=>c==='\n').length;
  return {text,startChar:start+1,endChar:end+1,startLine:line(start),endLine:line(end)};
 }
 Object.assign(words.en,{imageReview:'Review image and transcribe',imageHelp:'PNG or JPEG · up to 2 MiB and 4 megapixels. Preview stays on this device. Rotate, enhance, recognize text locally or type it manually. Always verify the result. Image metadata is excluded; only text you explicitly save enters the library.',imageChoose:'Choose image',imageClear:'Clear image',imageRotate:'Rotate 90°',imageContrast:'High contrast',imageZoom:'Actual size',imageDraft:'Start transcription',imageTitle:'Image transcription',imagePreview:'Local document image preview',imageReading:'Preparing image locally…',imageLoaded:'Image ready for manual review.',imageInvalid:'Choose a valid static 8-bit PNG or grayscale/RGB JPEG.',imageLimit:'Image exceeds the 2 MiB, 4,096-pixel side or 4-megapixel limit.',imageEngine:'Local image preview is unavailable in this browser.',imageDraftReady:'Type or paste verified text into the new unsaved source. Save only after reviewing.'});
 Object.assign(words.km,{imageReview:'ពិនិត្យរូបភាព និងចម្លងអត្ថបទ',imageHelp:'PNG ឬ JPEG · រហូតដល់ ២ MiB និង ៤ មេហ្គាភិចសែល។ រូបភាពនៅលើឧបករណ៍នេះ។ បង្វិល បង្កើនភាពច្បាស់ ស្គាល់អត្ថបទដោយ OCR លើឧបករណ៍ ឬវាយអត្ថបទដោយដៃ។ ត្រូវផ្ទៀងផ្ទាត់លទ្ធផលជានិច្ច។ ទិន្នន័យមេតារូបភាពមិនត្រូវបានរក្សាទុកទេ។ មានតែអត្ថបទដែលអ្នករក្សាទុកដោយផ្ទាល់ប៉ុណ្ណោះចូលបណ្ណាល័យ។',imageChoose:'ជ្រើសរូបភាព',imageClear:'សម្អាតរូបភាព',imageRotate:'បង្វិល ៩០°',imageContrast:'បង្កើនភាពផ្ទុយ',imageZoom:'ទំហំពិត',imageDraft:'ចាប់ផ្ដើមចម្លងអត្ថបទ',imageTitle:'អត្ថបទចម្លងពីរូបភាព',imagePreview:'មើលរូបភាពឯកសារលើឧបករណ៍',imageReading:'កំពុងរៀបចំរូបភាព…',imageLoaded:'រូបភាពរួចរាល់សម្រាប់ពិនិត្យ។',imageInvalid:'ជ្រើស PNG ៨ ប៊ីត ឬ JPEG ពណ៌ប្រផេះ/RGB ដែលត្រឹមត្រូវ។',imageLimit:'រូបភាពលើស ២ MiB, ប្រវែង ៤,០៩៦ ភិចសែល ឬ ៤ មេហ្គាភិចសែល។',imageEngine:'កម្មវិធីរុករកនេះមិនអាចបង្ហាញរូបភាពបានទេ។',imageDraftReady:'វាយ ឬបិទភ្ជាប់អត្ថបទដែលបានផ្ទៀងផ្ទាត់ក្នុងប្រភពថ្មី។ រក្សាទុកបន្ទាប់ពីពិនិត្យ។'});

 Object.assign(words.en,{ocrLanguage:'OCR language',ocrEnglish:'English',ocrKhmer:'Khmer',ocrHelp:'Choose a layout and adjust the preview if needed. OCR runs locally; verify every line before saving.',ocrStart:'Recognize text',ocrCancel:'Cancel OCR',ocrLoad:'Load text for review',ocrWorking:'Recognizing text locally…',ocrReady:'Recognition complete. Review and correct the text before saving.',ocrEmpty:'No text recognized. Try a clearer image or manual transcription.',ocrLimit:'Recognition exceeded the review limit. Try a smaller image.',ocrTimeout:'OCR timed out. Try a smaller or clearer image.',ocrCancelled:'OCR cancelled.',ocrFailed:'Local OCR unavailable or failed. Manual transcription is still available.',ocrSource:'Recognized image',ocrDraft:'OCR text loaded as an unsaved source. Correct it before saving.',ocrSection:'Recognized section',ocrPreview:'Unverified OCR text'});
 Object.assign(words.km,{ocrLanguage:'ភាសា OCR',ocrEnglish:'អង់គ្លេស',ocrKhmer:'ខ្មែរ',ocrHelp:'ជ្រើសប្លង់ និងកែរូបភាពបើចាំបាច់។ OCR ដំណើរការលើឧបករណ៍នេះ។ ផ្ទៀងផ្ទាត់គ្រប់បន្ទាត់មុនរក្សាទុក។',ocrStart:'ស្គាល់អត្ថបទ',ocrCancel:'បោះបង់ OCR',ocrLoad:'បញ្ចូលអត្ថបទដើម្បីពិនិត្យ',ocrWorking:'កំពុងស្គាល់អត្ថបទលើឧបករណ៍…',ocrReady:'បានស្គាល់អត្ថបទ។ ពិនិត្យ និងកែតម្រូវមុនរក្សាទុក។',ocrEmpty:'រកមិនឃើញអត្ថបទ។ សាករូបភាពច្បាស់ជាងនេះ ឬចម្លងដោយដៃ។',ocrLimit:'លទ្ធផលលើសដែនកំណត់។ សាករូបភាពតូចជាងនេះ។',ocrTimeout:'OCR អស់ពេល។ សាករូបភាពតូច ឬច្បាស់ជាងនេះ។',ocrCancelled:'បានបោះបង់ OCR។',ocrFailed:'OCR មិនអាចដំណើរការ។ អ្នកនៅតែអាចចម្លងអត្ថបទដោយដៃ។',ocrSource:'អត្ថបទស្គាល់ពីរូបភាព',ocrDraft:'បានបញ្ចូលអត្ថបទ OCR ជាប្រភពមិនទាន់រក្សាទុក។ កែតម្រូវមុនរក្សាទុក។',ocrSection:'ផ្នែកអត្ថបទដែលស្គាល់',ocrPreview:'អត្ថបទ OCR មិនទាន់ផ្ទៀងផ្ទាត់'});

 Object.assign(words.en,{qualityCheck:'Check image quality',qualityHeading:'Image quality indicators',qualityHelp:'Sampled luminance, not a text-detection or OCR accuracy score. Values range from 0 (dark) to 255 (light).',qualityOriginal:'Original',qualityAdjusted:'With adjustments',qualityRange:'Contrast span',qualityMedian:'Median brightness',qualitySample:'Sample',qualitySmall:'This is a small area. Check the legibility of its text.',qualityUniform:'Very little contrast detected in the sample. Verify the selected area; sparse or faint text may be missed.',qualityLowContrast:'Low sampled contrast. Try High contrast and inspect the result.',qualityDark:'The sample is mostly dark with contrasting details. If the text is light on dark, try Invert colors.',qualityInvertOff:'The adjusted sample is mostly dark. Try turning off Invert colors if the original text is dark on light.',qualityEnhanced:'Contrast increased in the adjusted sample. Inspect details before recognizing.',qualityInspect:'Inspect fine details and orientation before recognition.',qualityFailed:'Image quality check unavailable. You can still review or recognize the image.',ocrDuration:'Recognition time (device)'});
 Object.assign(words.km,{qualityCheck:'ពិនិត្យគុណភាពរូបភាព',qualityHeading:'សូចនាករគុណភាពរូបភាព',qualityHelp:'វាស់ពន្លឺពីគំរូ មិនមែនជាពិន្ទុរកអត្ថបទ ឬភាពត្រឹមត្រូវ OCR ទេ។ តម្លៃពី ០ (ងងឹត) ដល់ ២៥៥ (ភ្លឺ)។',qualityOriginal:'ដើម',qualityAdjusted:'បន្ទាប់ពីកែ',qualityRange:'ចន្លោះកម្រិតពន្លឺ',qualityMedian:'ពន្លឺមេដ្យាន',qualitySample:'គំរូ',qualitySmall:'តំបន់នេះតូច។ ពិនិត្យមើលថាអត្ថបទអាចអានបានឬអត់។',qualityUniform:'គំរូមានភាពខុសគ្នានៃពន្លឺតិចណាស់។ ផ្ទៀងផ្ទាត់តំបន់ដែលជ្រើស។ អត្ថបទស្រាល ឬតិចអាចមិនត្រូវបានរកឃើញ។',qualityLowContrast:'គំរូមានកម្រិតពន្លឺខុសគ្នាតិច។ សាកល្បងបង្កើនកម្រិតពណ៌ រួចពិនិត្យមើល។',qualityDark:'គំរូភាគច្រើនងងឹត។ ប្រសិនបើអត្ថបទភ្លឺលើផ្ទៃងងឹត សាកល្បងបញ្ច្រាសពណ៌។',qualityInvertOff:'គំរូបន្ទាប់ពីកែភាគច្រើនងងឹត។ សាកល្បងបិទបញ្ច្រាសពណ៌ ប្រសិនបើអត្ថបទដើមងងឹតលើផ្ទៃភ្លឺ។',qualityEnhanced:'ភាពខុសគ្នានៃពន្លឺបានកើនឡើងក្នុងគំរូដែលបានកែ។ ពិនិត្យព័ត៌មានលម្អិតមុនស្គាល់អត្ថបទ។',qualityInspect:'ពិនិត្យព័ត៌មានលម្អិត និងទិសរូបភាពមុនស្គាល់អត្ថបទ។',qualityFailed:'មិនអាចពិនិត្យគុណភាពរូបភាពបាន។ អ្នកនៅតែអាចពិនិត្យ ឬស្គាល់អត្ថបទបាន។',ocrDuration:'រយៈពេល OCR (ឧបករណ៍)'});
 Object.assign(words.en,{correctionHeading:'Find and correct text',correctionHelp:'Exact, case-sensitive matching in this draft. No automatic spelling changes; verify each correction against the document.',correctionFind:'Find exact text',correctionReplace:'Replace with (blank removes text)',correctionOne:'Replace selected',correctionAll:'Replace all',correctionUndo:'Undo last correction',correctionNoMatch:'No matching text.',correctionMatch:'Match',correctionAtLine:'Line',correctionLimit:'Replacement must leave a valid draft within 2,500 characters and 80 lines.',correctionInvalid:'Use different find and replacement text, up to 160 characters each.',correctionApplied:'Corrections applied to this draft:',correctionUndone:'Last correction undone.'});
 Object.assign(words.km,{correctionHeading:'ស្វែងរក និងកែអត្ថបទ',correctionHelp:'ស្វែងរកអត្ថបទដូចគ្នាទាំងស្រុងក្នុងសេចក្តីព្រាង។ មិនកែអក្ខរាវិរុទ្ធដោយស្វ័យប្រវត្តិទេ។ ផ្ទៀងផ្ទាត់រាល់ការកែជាមួយឯកសារដើម។',correctionFind:'ស្វែងរកអត្ថបទជាក់លាក់',correctionReplace:'ជំនួសដោយ (ទទេដើម្បីលុប)',correctionOne:'ជំនួសផ្នែកដែលជ្រើស',correctionAll:'ជំនួសទាំងអស់',correctionUndo:'មិនធ្វើការកែចុងក្រោយវិញ',correctionNoMatch:'រកមិនឃើញអត្ថបទ។',correctionMatch:'លទ្ធផល',correctionAtLine:'បន្ទាត់',correctionLimit:'ការជំនួសត្រូវរក្សាសេចក្តីព្រាងត្រឹម ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់។',correctionInvalid:'ប្រើអត្ថបទស្វែងរក និងជំនួសខុសគ្នា មិនលើស ១៦០ តួអក្សរនីមួយៗ។',correctionApplied:'បានកែសេចក្តីព្រាង៖',correctionUndone:'បានមិនធ្វើការកែចុងក្រោយវិញ។'});
 Object.assign(words.en,{referenceHeading:'Compare with verified text',referenceHelp:'Enter a human-verified transcription of the same excerpt. Optionally capture the current draft before correcting it. Comparison is temporary, runs on this device, and never saves or sends the reference.',referenceLabel:'Human-verified reference',referenceBaseline:'Capture draft before edits',referenceBaselineCaptured:'Captured draft before edits',referenceRun:'Compare text',referenceClear:'Clear comparison',referenceInvalid:'Use a nonempty reference and excerpts within 2,500 characters and 80 lines.',referenceMetric:'Edit count / reference units',referenceBefore:'Before edits',referenceNow:'Current draft',referenceCodePoints:'Unicode code points',referenceTokens:'Whitespace tokens',referenceLines:'Line sequence',referenceMatch:'Match',referenceExact:'Exact normalized match',referenceDifferent:'Differences found',referenceMissing:'Not captured',referenceNote:'Minimum insertions, deletions or substitutions after NFC normalization, LF line endings and trimming outer whitespace. Whitespace tokens are not Khmer words. This is not an OCR confidence or factual accuracy score.',referenceStale:'Text changed. Compare again to refresh the counts.'});
 Object.assign(words.km,{referenceHeading:'ប្រៀបធៀបនឹងអត្ថបទដែលបានផ្ទៀងផ្ទាត់',referenceHelp:'បញ្ចូលអត្ថបទនៃផ្នែកដូចគ្នាដែលមនុស្សបានផ្ទៀងផ្ទាត់។ អាចចាប់យកសេចក្តីព្រាងមុនកែ។ ការប្រៀបធៀបធ្វើលើឧបករណ៍នេះជាបណ្ដោះអាសន្ន មិនរក្សាទុក ឬផ្ញើអត្ថបទយោងទេ។',referenceLabel:'អត្ថបទយោងដែលបានផ្ទៀងផ្ទាត់',referenceBaseline:'ចាប់យកសេចក្ដីព្រាងមុនកែ',referenceBaselineCaptured:'សេចក្តីព្រាងដែលបានចាប់យកមុនកែ',referenceRun:'ប្រៀបធៀបអត្ថបទ',referenceClear:'សម្អាតការប្រៀបធៀប',referenceInvalid:'ប្រើអត្ថបទយោងមិនទទេ និងអត្ថបទមិនលើស ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់។',referenceMetric:'ចំនួនកែ / ចំនួនឯកតាយោង',referenceBefore:'មុនកែ',referenceNow:'សេចក្ដីព្រាងបច្ចុប្បន្ន',referenceCodePoints:'ឯកតា Unicode',referenceTokens:'ក្រុមអក្សរបំបែកដោយចន្លោះ',referenceLines:'លំដាប់បន្ទាត់',referenceMatch:'ភាពត្រូវគ្នា',referenceExact:'ត្រូវគ្នាបន្ទាប់ពីធ្វើស្តង់ដារ',referenceDifferent:'រកឃើញភាពខុសគ្នា',referenceMissing:'មិនបានចាប់យក',referenceNote:'ចំនួនបញ្ចូល លុប ឬជំនួសអប្បបរមា បន្ទាប់ពីស្តង់ដារ NFC ការបញ្ចប់បន្ទាត់ LF និងដកចន្លោះដើមចុង។ ក្រុមអក្សរបំបែកដោយចន្លោះមិនមែនជាពាក្យខ្មែរទេ។ នេះមិនមែនជាពិន្ទុភាពជឿជាក់ OCR ឬភាពត្រឹមត្រូវនៃការពិតទេ។',referenceStale:'អត្ថបទបានផ្លាស់ប្ដូរ។ ប្រៀបធៀបម្ដងទៀតដើម្បីធ្វើបច្ចុប្បន្នភាព។'});
 Object.assign(words.en,{stageAdd:'Stage section',stageHeading:'Staged OCR sections',stageHelp:'Arrange sections in reading order, then load them into one editable draft. Temporary: changing the file, clearing the preview or closing the library discards staged sections.',stageLoad:'Load combined draft',stageClear:'Clear staged sections',stageUp:'Move up',stageDown:'Move down',stageRemove:'Remove section',stageLimit:'Up to 6 sections, 2,500 characters and 80 lines in one draft.',stageDuplicate:'This section is already staged. Remove it first to replace it.',stageInvalid:'This section cannot be staged.',stageDiscard:'Discard the staged OCR sections?',stageTitle:'Combined OCR review',stageReady:'Combined OCR text loaded as an unsaved draft. Correct it before saving.',stageArea:'Area',stageRotation:'Rotation'});
 Object.assign(words.km,{stageAdd:'រៀបចំផ្នែក',stageHeading:'ផ្នែក OCR ដែលបានរៀបចំ',stageHelp:'តម្រៀបផ្នែកតាមលំដាប់អាន រួចបញ្ចូលជាសេចក្តីព្រាងមួយដែលអាចកែបាន។ ប្តូរឯកសារ សម្អាតការមើលជាមុន ឬបិទបណ្ណាល័យនឹងលុបផ្នែកបណ្តោះអាសន្នទាំងនេះ។',stageLoad:'បញ្ចូលសេចក្តីព្រាងរួម',stageClear:'សម្អាតផ្នែកដែលរៀបចំ',stageUp:'ផ្លាស់ឡើង',stageDown:'ផ្លាស់ចុះ',stageRemove:'ដកផ្នែក',stageLimit:'រហូតដល់ ៦ ផ្នែក ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់ក្នុងសេចក្តីព្រាងមួយ។',stageDuplicate:'ផ្នែកនេះបានរៀបចំរួចហើយ។ ដកចេញមុនពេលជំនួស។',stageInvalid:'មិនអាចរៀបចំផ្នែកនេះបានទេ។',stageDiscard:'បោះបង់ផ្នែក OCR ដែលបានរៀបចំ?',stageTitle:'ការពិនិត្យ OCR រួម',stageReady:'បានបញ្ចូលអត្ថបទ OCR រួមជាសេចក្តីព្រាងមិនទាន់រក្សាទុក។ កែតម្រូវមុនរក្សាទុក។',stageArea:'តំបន់',stageRotation:'ការបង្វិល'});
 Object.assign(words.en,{regionSelect:'Select area',regionEdit:'Change area',regionClear:'Full image',regionHelp:'Drag on the preview or enter pixel coordinates.',regionX:'Left (px)',regionY:'Top (px)',regionW:'Width (px)',regionH:'Height (px)',regionApply:'Use area',regionCancel:'Cancel selection',regionInvalid:'Choose at least 16 × 16 px inside the image.',regionActive:'Selected area'});
 Object.assign(words.km,{regionSelect:'ជ្រើសតំបន់',regionEdit:'ប្តូរតំបន់',regionClear:'រូបភាពទាំងមូល',regionHelp:'អូសលើរូបភាព ឬបញ្ចូលទីតាំងភីកសែល។',regionX:'ឆ្វេង (px)',regionY:'លើ (px)',regionW:'ទទឹង (px)',regionH:'កម្ពស់ (px)',regionApply:'ប្រើតំបន់',regionCancel:'បោះបង់ការជ្រើស',regionInvalid:'ជ្រើសតំបន់យ៉ាងតិច ១៦ × ១៦ px ក្នុងរូបភាព។',regionActive:'តំបន់ដែលបានជ្រើស'});
 Object.assign(words.en,{imageInvert:'Invert colors',ocrProfile:'Text layout',ocrBlock:'Uniform text block',ocrPage:'Automatic page layout (experimental)',ocrLine:'Single line'});
 Object.assign(words.km,{imageInvert:'បញ្ច្រាសពណ៌',ocrProfile:'ប្លង់អត្ថបទ',ocrBlock:'ប្លុកអត្ថបទតែមួយ',ocrPage:'ប្លង់ទំព័រស្វ័យប្រវត្តិ (សាកល្បង)',ocrLine:'បន្ទាត់តែមួយ'});
 Object.assign(words.en,{
  imageReview:'Review image or scanned PDF',imageChoose:'Choose image or PDF',imageClear:'Clear preview',
  imageHelp:'PNG/JPEG up to 2 MiB and 4 megapixels, or simple scanned PDF up to 2 MiB / 20 pages. Review one page locally at a time. Source files are never uploaded. Save only corrected text.',
  scanPrev:'Previous page',scanNext:'Next page',scanPage:'Scanned PDF page',scanRendering:'Preparing scan page locally…',scanReady:'Scan page ready. Check the preview before recognizing text.',
  scanUnsupported:'This page is not a supported simple image scan. Try another page or use selectable-text PDF review. No partial preview was shown.',
  pdfEmptyPage:'No selectable text on this page. Try image or scanned PDF review.',pdfNoText:'No selectable text found. Try image or scanned PDF review.',
  fileHelp:'TXT, MD, CSV or JSON up to 64 KiB, or selectable-text PDF up to 2 MiB / 20 pages (65,536 extracted characters). Review one section at a time; only explicitly saved excerpts enter your library. For simple scans, use image or scanned PDF review.'
 });
 Object.assign(words.km,{
  imageReview:'ពិនិត្យរូបភាព ឬ PDF ស្កេន',imageChoose:'ជ្រើសរូបភាព ឬ PDF',imageClear:'សម្អាតការមើលជាមុន',
  imageHelp:'PNG/JPEG រហូតដល់ ២ MiB និង ៤ មេហ្គាភិចសែល ឬ PDF ស្កេនសាមញ្ញរហូតដល់ ២ MiB / ២០ ទំព័រ។ ពិនិត្យម្តងមួយទំព័រលើឧបករណ៍នេះ។ មិនផ្ទុកឡើងឯកសារដើមទេ។ រក្សាទុកតែអត្ថបទកែតម្រូវ។',
  scanPrev:'ទំព័រមុន',scanNext:'ទំព័របន្ទាប់',scanPage:'ទំព័រ PDF ស្កេន',scanRendering:'កំពុងរៀបចំទំព័រស្កេនលើឧបករណ៍…',scanReady:'ទំព័រស្កេនរួចរាល់។ ពិនិត្យរូបភាពមុនស្គាល់អត្ថបទ។',
  scanUnsupported:'ទំព័រនេះមិនមែនជារូបភាពស្កេនសាមញ្ញដែលគាំទ្រទេ។ សាកល្បងទំព័រផ្សេង ឬពិនិត្យអត្ថបទ PDF។ មិនបង្ហាញរូបភាពមិនពេញលេញទេ។',
  pdfEmptyPage:'ទំព័រនេះគ្មានអត្ថបទអាចជ្រើសរើសបាន។ សាកល្បងពិនិត្យរូបភាព ឬ PDF ស្កេន។',pdfNoText:'រកមិនឃើញអត្ថបទអាចជ្រើសរើសបាន។ សាកល្បងពិនិត្យរូបភាព ឬ PDF ស្កេន។',
  fileHelp:'TXT, MD, CSV ឬ JSON រហូតដល់ ៦៤ KiB ឬ PDF មានអត្ថបទអាចជ្រើសរើសបាន រហូតដល់ ២ MiB / ២០ ទំព័រ (៦៥,៥៣៦ តួអក្សរស្រង់ចេញ)។ ពិនិត្យម្តងមួយផ្នែក។ រក្សាទុកតែអត្ថបទដែលបានជ្រើស។ សម្រាប់ឯកសារស្កេនសាមញ្ញ ប្រើការពិនិត្យរូបភាព ឬ PDF ស្កេន។'
 });

 // Local-only larger-file review. No file path, upload, storage or inference.
 // Cut at line boundaries where practical; retain every non-whitespace character
 // exactly once. Coordinates are relative to normalized UTF-8 file text, not bytes.
 function reviewFile(name,bytes){
  const bad=()=>{throw Object.assign(Error('Invalid text review file'),{code:'invalid'})};
  if(typeof name!=='string'||!(/\.(txt|md|csv|json)$/i.test(name))||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>FILE_BYTES)bad();
  let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n?/g,'\n')}catch{bad()}
  return splitReviewText(text);
 }
 function splitReviewText(text){
  const bad=()=>{throw Object.assign(Error('Invalid review text'),{code:'invalid'})};
  if(typeof text!=='string'||!text.trim()||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)||/[\uD800-\uDFFF]/u.test(text))bad();
  const chars=[...text],sections=[];
  for(let offset=0;offset<chars.length;){
   let end=offset,lastLF=-1,lines=0;
   while(end<chars.length&&end-offset<FILE_CHARS){
    if(chars[end++]==='\n'){lastLF=end;if(++lines===FILE_LINES)break}
   }
   // Avoid splitting a line when the last complete line occupies at least half
   // the target. Long single lines still advance by the hard code-point cap.
   if(end<chars.length&&end-offset===FILE_CHARS&&lastLF>offset&&lastLF-offset>=FILE_CHARS/2)end=lastLF;
   const excerpt=span(chars,offset,end-offset);offset=end;
   if(!excerpt)continue;
   if(!bodyValid(excerpt.text)||sections.length>=FILE_SECTIONS)bad();
   sections.push(excerpt);
  }
  if(!sections.length)bad();
  return sections;
 }
 // PDF coordinates refer to normalized selectable text on a page, not layout,
 // pixel coordinates, OCR, or original file offsets. Empty pages are navigation
 // entries only and must never be loaded or saved as evidence.
 function reviewPdfPages(pages){
  const bad=code=>{throw Object.assign(Error('Invalid PDF review'),{code})};
  if(!Array.isArray(pages)||!pages.length||pages.length>20)bad('pdfLimit');
  let chars=0,readable=0;const sections=[];
  for(const [i,page] of pages.entries()){
   if(!page||page.page!==i+1||typeof page.text!=='string'||page.text.includes('\r')||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(page.text)||/[\uD800-\uDFFF]/u.test(page.text))bad('pdfInvalid');
   chars+=[...page.text].length+(chars&&page.text?1:0);
   if(chars>65536)bad('pdfLimit');
   if(!page.text.trim()){sections.push({page:page.page,text:'',pagePart:0,pageParts:0});continue}
   let pieces;
   try{pieces=splitReviewText(page.text)}catch{bad('pdfLimit')}
   for(const [j,part] of pieces.entries())sections.push({...part,page:page.page,pagePart:j+1,pageParts:pieces.length});
   readable++;
   if(sections.length>FILE_SECTIONS)bad('pdfLimit');
  }
  if(sections.length>FILE_SECTIONS)bad('pdfLimit');
  if(!readable)bad('pdfNoText');
  return sections;
 }
 function passageWindows(body){
  if(!bodyValid(body)||body.includes('\r')||[...body].length>2500||body.split('\n').length>80)return [];
  const chars=[...body],windows=[];
  for(let i=0;i<chars.length;i+=720){
   windows.push({part:windows.length+1,raw:chars.slice(i,i+800).join(''),span:span(chars,i,800)});
   if(i+800>=chars.length)break;
  }
  return windows.map(w=>({...w,parts:windows.length}));
 }
 function bestPart(source,items,indexMode){
  if(!source||!indexMode)return 1;
  const windows=passageWindows(source.body),match=items.find(s=>s.id===source.id&&s.revision===source.revision&&s.parts===windows.length&&Number.isInteger(s.part)&&s.part>=1&&s.part<=windows.length);
  return match?.part??1;
 }
 function composeSelection(sources){
  if(!Array.isArray(sources)||sources.length<1||sources.length>3||!sources.every(detailValid)||new Set(sources.map(s=>s.id)).size!==sources.length)throw invalid();
  const lines=[],ranges=[],evidence=[];
  sources.forEach((source,index)=>{
   const windows=passageWindows(source.body),part=source.part??null;
   const w=part===null?null:windows.find(w=>w.part===part);
   if(part!==null&&(!w||!w.span))throw invalid();
   // Canonical LF stored excerpts have exact coordinates. Legacy CR text is normalized
   // for whole-source drafts only, and never gets a misleading passage position.
   const saved=source.body.replace(/\r\n?/g,'\n'),chars=[...saved];
   const excerpt=w?w.span:span(chars,0,chars.length);
   if(!excerpt)throw invalid();
   if(index)lines.push('');
   const location=w?' · passage '+w.part+'/'+w.parts+' · saved excerpt L'+excerpt.startLine+'–L'+excerpt.endLine+' · chars '+excerpt.startChar+'–'+excerpt.endChar:'';
   lines.push('--- Source '+(index+1)+': '+JSON.stringify(source.title.trim())+location+' ---');
   const start=lines.length+1;lines.push(...excerpt.text.split('\n'));
   const range={start,end:lines.length};ranges.push(range);
   evidence.push({title:source.title,revision:source.revision,part,parts:w?w.parts:null,...excerpt,draftStartLine:start,draftEndLine:range.end});
  });
  const text=lines.join('\n');
  if(!bodyValid(text))throw Object.assign(Error('Selection exceeds document limits'),{code:'selectionLimit'});
  return {text,chars:[...text].length,lines:lines.length,ranges,evidence};
 }
 function reviewedSelection(selected,received){
  if(!Array.isArray(selected)||!Array.isArray(received)||received.length!==selected.length||received.some((s,i)=>!detailValid(s)||s.id!==selected[i].id||s.revision!==selected[i].revision||s.title!==selected[i].title||s.body!==selected[i].body))throw Object.assign(Error('Selection changed'),{code:'conflict'});
  return composeSelection(received.map((s,i)=>({...s,part:selected[i].part??null})));
 }
 function evidencePicks(picks){
  if(!Array.isArray(picks)||picks.length<1||picks.length>3||picks.some(p=>!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==3||!['id','revision','part'].every(k=>Object.hasOwn(p,k))||typeof p.id!=='string'||!idPattern.test(p.id)||!Number.isInteger(p.revision)||p.revision<0||p.revision>1000000||!(p.part===null||Number.isInteger(p.part)&&p.part>=1&&p.part<=4))||new Set(picks.map(p=>p.id)).size!==picks.length)throw invalid();
  return picks.map(({id,revision,part})=>({id,revision,part}));
 }
 function prepareEvidence(picks,received){
  const checked=evidencePicks(picks);
  if(!Array.isArray(received)||received.length!==checked.length||received.some((s,i)=>!detailValid(s)||s.id!==checked[i].id||s.revision!==checked[i].revision))throw Object.assign(Error('Selection changed'),{code:'conflict'});
  return composeSelection(received.map((s,i)=>({...s,part:checked[i].part})));
 }
 function serializeEvidence(draft,format,question=null){
  if(!['md','json'].includes(format)||!(question===null||titleValid(question)))throw invalid();
  const packet={schema:1,kind:'reviewed-knowledge-evidence',notice:'Reviewed saved excerpts, not an AI answer or verified original-file provenance. Positions refer to LF-normalized saved excerpts, not original files. Excerpts may begin or end mid-line.',question,sources:draft.evidence,draft:draft.text};
  // Put user-controlled titles, questions and excerpts inside literal fences.
  const literal=value=>{const fence='`'.repeat(Math.max(3,...(value.match(/`+/g)||[]).map(v=>v.length+1)));return fence+'text\n'+value+'\n'+fence};
  const content=format==='json'?JSON.stringify(packet,null,2)+'\n':['# Reviewed knowledge evidence',packet.notice,...(question===null?[]:['## Search question',literal(question)]),...packet.sources.flatMap((e,i)=>['## Source '+(i+1),literal(e.title),'Revision '+e.revision+(e.part===null?' · whole excerpt':' · passage '+e.part+'/'+e.parts)+' · saved excerpt lines '+e.startLine+'–'+e.endLine+' · characters '+e.startChar+'–'+e.endChar+' · draft lines '+e.draftStartLine+'–'+e.draftEndLine,literal(e.text)]),'## Editable document draft',literal(packet.draft)].join('\n\n')+'\n';
  if(content.length>65536)throw invalid();
  return {content,filename:'samith-knowledge-evidence.'+format,mime:format==='json'?'application/json;charset=utf-8':'text/markdown;charset=utf-8',extension:format,label:format==='json'?'JSON':'Markdown'};
 }
 function mount({transport,platform,semanticEnabled=false,indexEnabled=false,canOpen,readDraft,useDraft,focusDraft}){
  const $=id=>document.getElementById('knowledge-'+id),dialog=$('dialog'),open=$('open'),title=$('title'),body=$('body'),query=$('search');
  let current=null,items=[],selected=[],busy=false,semanticQuery=null,semanticExamined=0,indexMode=false,indexStale=0,indexed=[],indexKnown=false,currentPart=1,fileSections=[],filePart=0,fileReadId=0,fileReading=false,fileNotice='',fileError=false;
  let imageBitmap=null,imageReadId=0,imageInFlight=false,imageNotice='',imageError=false,imageRotation=0,imageContrast=false,imageInvert=false,imageZoom=false;
  let imageRegion=null,regionEditing=false,regionDrag=null;
  let qualityResult=null,qualityError=false,ocrDuration=null;
  let stagedOcr=[],renderedStage=null,renderedStageLang='';
  let correctionIndex=0,correctionUndo=null,correctionNotice='',correctionCount=0;
  let referenceBaseline=null,referenceResult=null,referenceStale=false;
  const regionKeys=['x','y','width','height'];
  let scanBytes=null,scanPages=0,scanPage=1,scanOperation=null;
  let ocrOperation=null,ocrSections=[],ocrPart=0,ocrNotice='',ocrError=false;
  const t=k=>(words[document.documentElement.lang==='km'?'km':'en'][k]||words.en[k]||k);
  const clean=()=>current?title.value===current.title&&body.value===current.body:!title.value&&!body.value;
  const confirmDiscard=()=>clean()||root.confirm(t('discard'));
  const confirmStageDiscard=()=>!stagedOcr.length||root.confirm(t('stageDiscard'));
  function status(key='',error=false){$('status').textContent=key?t(key):'';$('status').dataset.error=String(error)}
  function basketStatus(key='',error=false){$('selection-notice').textContent=key?t(key):'';$('selection-notice').dataset.error=String(error)}
  function semanticStatus(key='',error=false){$('semantic-status').textContent=key?t(key):'';$('semantic-status').dataset.error=String(error)}
  function clearOcr(notice=''){
   const previous=ocrOperation;ocrOperation=null;previous?.cancel();ocrSections=[];ocrPart=0;ocrNotice=notice;ocrError=false;ocrDuration=null;
  }
  function stopRegionDrag(){
   const drag=regionDrag;regionDrag=null;
   if(drag&&$('region-overlay').hasPointerCapture(drag.id)){try{$('region-overlay').releasePointerCapture(drag.id)}catch{}}
  }
  function clearQuality(){qualityResult=null;qualityError=false;}
  function clearRegion(){
   clearQuality();stopRegionDrag();imageRegion=null;regionEditing=false;
   for(const key of regionKeys)$('region-'+key).value='';
  }
  function regionFields(rect){
   for(const key of regionKeys)$('region-'+key).value=rect?String(rect[key]):'';
  }
  function candidateRegion(){
   if(!regionEditing||!imageBitmap)return null;
   const raw=Object.fromEntries(regionKeys.map(key=>[key,$('region-'+key).value]));
   if(Object.values(raw).some(v=>!/^\d{1,4}$/.test(v)))return null;
   const rect=Object.fromEntries(regionKeys.map(key=>[key,Number(raw[key])]));
   try{return root.SamithImageReview.region(rect,$('image-canvas').width,$('image-canvas').height)}catch{return null}
  }
  function syncRegion(){
   const locked=busy||!imageBitmap||!!ocrOperation,canvas=$('image-canvas'),overlay=$('region-overlay'),box=$('region-box');
   const candidate=candidateRegion(),rect=regionEditing?candidate:imageRegion;
   $('region-select').disabled=locked||regionEditing;
   $('region-select').textContent=t(imageRegion?'regionEdit':'regionSelect');
   $('region-select').setAttribute('aria-expanded',String(regionEditing));
   $('region-clear').hidden=!imageRegion||regionEditing;$('region-clear').disabled=locked;
   $('region-editor').hidden=!regionEditing;
   $('region-error').hidden=!regionEditing||!!candidate;
   $('region-apply').disabled=locked||!candidate;
   $('region-cancel').disabled=locked;
   for(const key of regionKeys)$('region-'+key).disabled=locked||!regionEditing;
   $('region-status').hidden=!imageRegion||regionEditing;
   $('region-status').textContent=imageRegion?t('regionActive')+' · '+imageRegion.width+' × '+imageRegion.height+' px ('+imageRegion.x+', '+imageRegion.y+')':'';
   overlay.toggleAttribute('hidden',!imageBitmap||(!rect&&!regionEditing));
   overlay.classList.toggle('region-editing',regionEditing&&!locked);
   overlay.setAttribute('viewBox','0 0 '+canvas.width+' '+canvas.height);
   // SVG is a visual overlay only; the original canvas remains untouched.
   for(const key of regionKeys)box.setAttribute(key,String(rect?.[key]??0));
  }
  function imagePoint(event){
   const bounds=$('region-overlay').getBoundingClientRect(),canvas=$('image-canvas');
   if(!bounds.width||!bounds.height)return null;
   return {x:(event.clientX-bounds.left)*canvas.width/bounds.width,y:(event.clientY-bounds.top)*canvas.height/bounds.height};
  }
  function clearImage(){
   stagedOcr=[];clearRegion();
   const prior=scanOperation;scanOperation=null;prior?.cancel();scanBytes=null;scanPages=0;scanPage=1;
   clearOcr();$('ocr-language').value=document.documentElement.lang==='km'?'khm':'eng';$('ocr-profile').value='block';
   imageReadId++;imageBitmap?.close();imageBitmap=null;imageRotation=0;imageContrast=false;imageInvert=false;imageZoom=false;imageNotice='';imageError=false;
   $('image-input').value='';$('image-canvas').width=1;$('image-canvas').height=1;
   $('image-review').open=false;
  }
  function imageStatus(key='',error=false){imageNotice=key;imageError=error;sync()}
  function drawImage(){root.SamithImageReview.draw($('image-canvas'),imageBitmap,imageRotation)}
  async function loadScanPage(number){
   if(!scanBytes||!dialog.open||scanOperation||ocrOperation)return;
   scanPage=number;clearOcr();clearRegion();imageBitmap?.close();imageBitmap=null;imageRotation=0;imageContrast=false;imageInvert=false;imageZoom=false;
   $('image-canvas').width=1;$('image-canvas').height=1;imageNotice='scanRendering';imageError=false;
   let operation=null;
   try{
    if(!root.SamithScanPdf)throw Object.assign(Error(),{code:'pdfEngine'});
    operation=root.SamithScanPdf.start(scanBytes,number);scanOperation=operation;sync();
    const result=await operation.promise;
    if(scanOperation!==operation||!dialog.open){result.bitmap.close();return}
    scanOperation=null;scanPages=result.pages;imageBitmap=result.bitmap;drawImage();imageStatus('scanReady');
   }catch(error){
    if(operation&&scanOperation!==operation)return;
    scanOperation=null;scanPages=error.pages||scanPages;
    if(!scanPages){scanBytes=null;scanPage=1}
    imageBitmap?.close();imageBitmap=null;$('image-canvas').width=1;$('image-canvas').height=1;
    imageStatus(['pdfInvalid','pdfLimit','pdfPassword','pdfEngine','pdfTimeout','pdfCancelled','scanUnsupported'].includes(error?.code)?error.code:'pdfInvalid',true);
   }
  }
  function clearFile(){
   fileReadId++;fileReading=false;fileSections=[];filePart=0;fileNotice='';fileError=false;$('file-input').value='';
   $('file-review').open=false;
  }
  function fileStatus(key='',error=false){fileNotice=key;fileError=error;sync()}
  function clearSemantic(){semanticQuery=null;semanticExamined=0;indexMode=false;indexStale=0;semanticStatus()}
  function translate(){
   open.querySelector('span[data-knowledge-label]').textContent=t('open');
   dialog.querySelectorAll('[data-knowledge-label]').forEach(e=>e.textContent=t(e.dataset.knowledgeLabel));
   dialog.querySelector('section').setAttribute('aria-label',t('savedSources'));
   $('privacy').textContent=t(platform==='web'?'webPrivacy':'desktopPrivacy');
   $('semantic-help').textContent=t(!semanticEnabled?'semanticDisabled':platform==='web'?'semanticWebHelp':'semanticDesktopHelp');render();sync();
  }
  function stageCandidate(){
   const section=ocrSections[ocrPart],canvas=$('image-canvas');
   if(!section||!imageBitmap||regionEditing)return null;
   return {text:section.text,page:scanBytes?scanPage:0,rotation:imageRotation,width:canvas.width,height:canvas.height,
    region:imageRegion?{...imageRegion}:null,language:$('ocr-language').value,profile:$('ocr-profile').value,part:ocrPart+1,parts:ocrSections.length};
  }
  const stageLocked=()=>busy||!!ocrOperation||!!scanOperation||imageInFlight||regionEditing;
  function stageAction(index,action){
   if(stageLocked()||!stagedOcr[index])return;
   const next=[...stagedOcr];
   if(action==='remove')next.splice(index,1);
   else {
    const target=index+(action==='up'?-1:1);
    if(target<0||target>=next.length)return;
    [next[index],next[target]]=[next[target],next[index]];index=target;
   }
   stagedOcr=next;sync();
   const list=$('stage-list'),item=list.children[Math.min(index,next.length-1)];
   const focus=item?.querySelector('button[data-stage-action="'+action+'"]:not(:disabled)')||item?.querySelector('button:not(:disabled)');
   (focus||(!$('ocr-stage').disabled?$('ocr-stage'):$('image-review').querySelector('summary'))).focus();
  }
  function syncStage(){
   const locked=stageLocked(),candidate=stageCandidate();
   let reason='';
   if(candidate)try{composeOcrStage([...stagedOcr,candidate])}catch(e){reason=['stageLimit','stageDuplicate'].includes(e.code)?e.code:'stageInvalid'}
   $('ocr-stage').disabled=locked||!candidate||!!reason;
   $('stage-add-status').textContent=reason?t(reason):'';
   $('stage-panel').hidden=!stagedOcr.length;
   const lang=document.documentElement.lang,list=$('stage-list');
   if(renderedStage!==stagedOcr||renderedStageLang!==lang){
    renderedStage=stagedOcr;renderedStageLang=lang;list.replaceChildren();
    if(stagedOcr.length){
     const c=composeOcrStage(stagedOcr);
     $('stage-count').textContent=stagedOcr.length+'/'+OCR_STAGE_MAX+' · '+c.chars+'/2500 '+t('characters')+' · '+c.lines+'/80 '+t('lines');
     stagedOcr.forEach((e,index)=>{
      const row=document.createElement('li'),info=document.createElement('p'),preview=document.createElement('pre'),actions=document.createElement('div');
      row.className='knowledge-stage-item';info.className='knowledge-caption';
      const area=e.region?t('stageArea')+' ('+e.region.x+', '+e.region.y+') '+e.region.width+' × '+e.region.height+' px':t('regionClear');
      info.textContent=(e.page?t('scanPage')+' '+e.page:t('ocrSource'))+' · '+area+' · '+t('stageRotation')+' '+e.rotation*90+'° · '+t(e.language==='eng'?'ocrEnglish':'ocrKhmer')+' · '+e.part+'/'+e.parts;
      preview.className='knowledge-preview';preview.textContent=e.text;preview.tabIndex=0;
      actions.className='knowledge-actions';
      for(const [action,label] of [['up','stageUp'],['down','stageDown'],['remove','stageRemove']]){
       const button=document.createElement('button');button.type='button';button.className='knowledge-button';button.dataset.stageAction=action;button.textContent=t(label);button.setAttribute('aria-label',t(label)+' '+(index+1));
       button.addEventListener('click',()=>stageAction(index,action));actions.append(button);
      }
      row.append(info,preview,actions);list.append(row);
     });
    }else $('stage-count').textContent='';
   }
   [...list.children].forEach((row,index)=>{for(const button of row.querySelectorAll('button'))button.disabled=locked||(button.dataset.stageAction==='up'&&index===0)||(button.dataset.stageAction==='down'&&index===stagedOcr.length-1)});
   $('stage-clear').disabled=locked||!stagedOcr.length;$('stage-load').disabled=locked||!stagedOcr.length;
  }
  function clearReference(close=false){
   referenceBaseline=null;referenceResult=null;referenceStale=false;$('reference-input').value='';
   if(close)$('reference').open=false;
  }
  function invalidateReference(){
   referenceStale=referenceStale||referenceResult!==null;referenceResult=null;
  }
  function syncReference(){
   const input=$('reference-input'),valid=reviewValid(input.value,true)&&reviewValid(body.value);
   $('reference').hidden=!body.value&&!input.value&&referenceBaseline===null;
   input.disabled=busy;
   $('reference-capture').disabled=busy||referenceBaseline!==null||!reviewValid(body.value,true);
   $('reference-baseline').hidden=referenceBaseline===null;
   $('reference-baseline-preview').textContent=referenceBaseline??'';
   $('reference-run').disabled=busy||!valid;
   $('reference-clear').disabled=busy||(!input.value&&referenceBaseline===null&&!referenceResult);
   $('reference-result').hidden=!referenceResult;
   const fields=['codePoints','whitespaceTokens','lineSequence'];
   for(const [label,metric] of [['before',referenceResult?.before],['now',referenceResult?.now]]){
    for(const field of fields) $('reference-'+label+'-'+field).textContent=metric?metric[field].edits+' / '+metric[field].referenceUnits:referenceResult?'—':'';
    $('reference-'+label+'-exact').textContent=metric?t(metric.exact?'referenceExact':'referenceDifferent'):referenceResult?t('referenceMissing'):'';
   }
   const invalid=(input.value&&!reviewValid(input.value,true))||!reviewValid(body.value);
   $('reference-status').textContent=invalid?t('referenceInvalid'):referenceStale?t('referenceStale'):'';
   $('reference-status').dataset.error=String(!!invalid);
  }
  function clearCorrection(){
   clearReference(true);
   correctionIndex=0;correctionUndo=null;correctionNotice='';correctionCount=0;
   $('correction-find').value='';$('correction-replace').value='';$('correction').open=false;
  }
  function syncCorrection(){
   const needle=$('correction-find').value,replacement=$('correction-replace').value,matches=correctionMatches(body.value,needle);
   correctionIndex=Math.max(0,Math.min(correctionIndex,matches.length-1));
   const found=matches[correctionIndex],preview=$('correction-preview');
   const valid=bodyValid(body.value)&&body.value.length<=5000;
   $('correction').hidden=!body.value;
   $('correction-find').disabled=busy||!valid;$('correction-replace').disabled=busy||!valid;
   $('correction-prev').disabled=busy||correctionIndex<=0||!matches.length;
   $('correction-next').disabled=busy||correctionIndex>=matches.length-1||!matches.length;
   $('correction-position').textContent=!needle?'':!matches.length?t('correctionNoMatch'):t('correctionMatch')+' '+(correctionIndex+1)+' '+t('indexPartOf')+' '+matches.length+' · '+t('correctionAtLine')+' '+(body.value.slice(0,found).split('\n').length);
   preview.hidden=!matches.length;preview.replaceChildren();
   if(matches.length){
    const start=body.value.lastIndexOf('\n',found-1)+1,end=body.value.indexOf('\n',found+needle.length);
    const mark=document.createElement('mark');mark.textContent=needle;
    preview.append(document.createTextNode(body.value.slice(start,found)),mark,document.createTextNode(body.value.slice(found+needle.length,end<0?undefined:end)));
   }
   let one=null,all=null,reason='';
   if(matches.length){
    try{one=planCorrection(body.value,needle,replacement,correctionIndex)}catch(e){reason=e.code}
    try{all=planCorrection(body.value,needle,replacement)}catch(e){reason=e.code}
   }
   $('correction-one').disabled=busy||!one;$('correction-all').disabled=busy||!all;
   $('correction-undo').disabled=busy||!correctionUndo||body.value!==correctionUndo.after;
   $('correction-status').textContent=reason?t(reason):correctionNotice?t(correctionNotice)+(correctionNotice==='correctionApplied'?' '+correctionCount:''):'';
   $('correction-status').dataset.error=String(!!reason);
  }
  function applyCorrection(all){
   if(busy)return;
   try{
    const plan=planCorrection(body.value,$('correction-find').value,$('correction-replace').value,all?null:correctionIndex);
    correctionUndo={before:body.value,after:plan.text};body.value=plan.text;invalidateReference();
    correctionNotice='correctionApplied';correctionCount=plan.count;sync();
   }catch{sync()}
  }
  function syncQuality(){
   $('quality-check').disabled=busy||!imageBitmap||!!ocrOperation||!!scanOperation||imageInFlight||regionEditing;
   const result=regionEditing?null:qualityResult;
   $('quality-panel').hidden=!result;
   $('quality-status').textContent=qualityError?t('qualityFailed'):'';
   if(!result){for(const id of ['quality-scope','quality-original-range','quality-original-median','quality-adjusted-range','quality-adjusted-median'])$(id).textContent='';$('quality-hints').replaceChildren();return}
   $('quality-scope').textContent=t(imageRegion?'regionActive':'regionClear')+' · '+result.width+' × '+result.height+' px · '+t('qualitySample')+' '+result.sampleWidth+' × '+result.sampleHeight;
   $('quality-original-range').textContent=String(result.original.range);
   $('quality-original-median').textContent=String(result.original.median);
   $('quality-adjusted-range').textContent=String(result.adjusted.range);
   $('quality-adjusted-median').textContent=String(result.adjusted.median);
   const list=$('quality-hints');list.replaceChildren();
   for(const key of result.hints){const item=document.createElement('li');item.textContent=t(key);list.append(item)}
  }
  function sync(){
   const text=normalized(body.value);$('count').textContent=[...text].length+'/2500 '+t('characters')+' · '+(text?text.split('\n').length:0)+'/80 '+t('lines');
   for(const el of [title,body,query,$('find'),$('new'),$('close')])el.disabled=busy;
   $('semantic').disabled=busy||!semanticEnabled||!titleValid(query.value.trim());
   const isIndexed=!!current&&indexed.some(s=>s.id===current.id&&s.revision===current.revision);
   $('index-count').textContent=!indexKnown?t('indexUnavailable'):indexed.length+'/50 '+t('indexCount')+(!indexEnabled?' · '+t('indexDisabled'):'');
   $('index-search').disabled=busy||!indexEnabled||!indexKnown||!indexed.length||!titleValid(query.value.trim());
   $('index-controls').hidden=!current;
   $('index-help').textContent=!indexKnown?t('indexUnavailable'):isIndexed?t('indexBuilt'):!indexEnabled?t('indexDisabled'):t('indexNotBuilt');
   $('index-build').textContent=t(isIndexed?'indexRebuild':'indexBuild');
   $('index-build').disabled=busy||!indexEnabled||!indexKnown||!current||!clean();
   $('index-remove').disabled=busy||!indexKnown||!isIndexed||!clean();
   const match=indexMode&&current?items.find(s=>s.id===current.id&&s.revision===current.revision):null;
   $('index-part').hidden=!match;
   $('index-part').textContent=match?t('indexPart')+': '+match.part+' '+t('indexPartOf')+' '+match.parts:'';

   const windows=current&&clean()?passageWindows(current.body):[],preview=windows[currentPart-1];
   $('passage-controls').hidden=!preview;
   $('passage-position').textContent=preview?t('passage')+' '+preview.part+' '+t('indexPartOf')+' '+preview.parts+(preview.span?' · L'+preview.span.startLine+'–L'+preview.span.endLine+' · '+t('characters')+' '+preview.span.startChar+'–'+preview.span.endChar:''):'';
   $('passage-preview').textContent=preview?(preview.span?.text??t('blankPassage')):'';
   $('passage-prev').disabled=busy||currentPart<=1;
   $('passage-next').disabled=busy||currentPart>=windows.length;
   $('add-passage').disabled=busy||!preview?.span||selected.length>=3||selected.some(s=>s.id===current?.id);
   $('summary').disabled=busy||!selected.length;
   $('report').disabled=busy||!selected.length;
   $('export').disabled=busy||!selected.length;
   $('export-format').disabled=busy;
   const section=fileSections[filePart];
   $('file-input').disabled=busy;
   $('file-clear').disabled=busy||(!fileReading&&!fileSections.length&&!fileNotice);
   $('file-controls').hidden=!section;
   const position=section?t('fileSection')+' '+(filePart+1)+' '+t('indexPartOf')+' '+fileSections.length:'';
   const coords=section?.text?' · '+t(section.page?'pdfCoordinates':'fileOriginal')+' L'+section.startLine+'–L'+section.endLine+' · '+t('characters')+' '+section.startChar+'–'+section.endChar:'';
   const pageLabel=section?.page?' · '+t('pdfPage')+' '+section.page+(section.pagePart?' · '+t('pdfPart')+' '+section.pagePart+'/'+section.pageParts:''):'';
   $('file-position').textContent=position+pageLabel+coords;
   $('file-preview').textContent=section?.page&&!section.text?t('pdfEmptyPage'):section?.text??'';
   $('file-prev').disabled=busy||fileReading||filePart<=0;
   $('file-next').disabled=busy||fileReading||filePart>=fileSections.length-1;
   $('file-load').disabled=busy||fileReading||!section?.text;
   $('file-status').textContent=fileNotice?t(fileNotice):'';$('file-status').dataset.error=String(fileError);
   $('file-preview').setAttribute('aria-label',t('filePreview'));
   $('image-input').disabled=busy||imageInFlight;
   $('image-clear').disabled=busy||(!imageBitmap&&!imageNotice&&!scanOperation);
   $('scan-controls').hidden=!scanBytes||!scanPages;
   $('scan-position').textContent=scanPages?t('scanPage')+' '+scanPage+' '+t('indexPartOf')+' '+scanPages:'';
   $('scan-prev').disabled=busy||!!scanOperation||!!ocrOperation||scanPage<=1;
   $('scan-next').disabled=busy||!!scanOperation||!!ocrOperation||scanPage>=scanPages;
   $('image-controls').hidden=!imageBitmap;
   syncRegion();syncQuality();
   for(const id of ['image-rotate','image-contrast','image-invert','image-draft','ocr-language','ocr-profile','ocr-start'])$(id).disabled=busy||!imageBitmap||!!ocrOperation||(regionEditing&&id==='ocr-start');
   $('image-zoom').disabled=busy||!imageBitmap;
   $('image-contrast').setAttribute('aria-pressed',String(imageContrast));
   $('image-invert').setAttribute('aria-pressed',String(imageInvert));
   $('image-zoom').setAttribute('aria-pressed',String(imageZoom));
   $('image-viewport').classList.toggle('image-contrast',imageContrast);
   $('image-viewport').classList.toggle('image-invert',imageInvert);
   $('image-viewport').classList.toggle('image-actual',imageZoom);
   $('image-size').textContent=imageBitmap?$('image-canvas').width+' × '+$('image-canvas').height+' px':'';
   $('image-canvas').setAttribute('aria-label',t('imagePreview'));
   $('image-status').textContent=imageNotice?t(imageNotice):'';$('image-status').dataset.error=String(imageError);
   $('ocr-cancel').hidden=!ocrOperation;
   $('ocr-status').textContent=ocrNotice?t(ocrNotice):'';$('ocr-status').dataset.error=String(ocrError);
   $('ocr-duration').textContent=ocrDuration===null?'':t('ocrDuration')+': '+ocrDuration+' ms';
   const recognized=ocrSections[ocrPart];$('ocr-result').hidden=!recognized;
   $('ocr-position').textContent=recognized?t('ocrSection')+' '+(ocrPart+1)+' '+t('indexPartOf')+' '+ocrSections.length+' · L'+recognized.startLine+'–L'+recognized.endLine:'';
   $('ocr-preview').textContent=recognized?.text??'';$('ocr-preview').setAttribute('aria-label',t('ocrPreview'));
   $('ocr-prev').disabled=busy||!recognized||ocrPart<=0;
   $('ocr-next').disabled=busy||!recognized||ocrPart>=ocrSections.length-1;
   $('ocr-load').disabled=busy||!recognized;
   syncStage();syncCorrection();syncReference();
   $('copy').disabled=busy||!readDraft();
   $('save').disabled=busy||!titleValid(title.value)||!bodyValid(body.value)||(current&&clean());
   $('use').disabled=busy||!current||!clean();
   $('delete').disabled=busy||!current;
   $('add').disabled=busy||!current||!clean()||selected.length>=3||selected.some(s=>s.id===current?.id);
   $('clear-selection').disabled=busy||!selected.length;$('use-selection').disabled=busy||!selected.length;
   $('use-qa').hidden=semanticQuery===null;$('use-qa').disabled=busy||!selected.length||semanticQuery===null;
   $('semantic-question').hidden=semanticQuery===null;$('semantic-question').textContent=semanticQuery===null?'':t('question')+': '+semanticQuery;
   for(const b of $('selection-list').querySelectorAll('button'))b.disabled=busy;
   for(const b of $('list').querySelectorAll('button'))b.disabled=busy;
  }
  function renderBasket(){
   const list=$('selection-list');list.replaceChildren();$('basket').hidden=!selected.length;
   if(!selected.length){$('selection-count').textContent='';sync();return}
   const composed=composeSelection(selected);
   $('selection-count').textContent=selected.length+'/3 · '+composed.chars+'/2500 '+t('characters')+' · '+composed.lines+'/80 '+t('lines');
   selected.forEach((source,index)=>{
    const row=document.createElement('li'),info=document.createElement('div'),name=document.createElement('strong'),range=document.createElement('small'),remove=document.createElement('button');
    name.textContent=(index+1)+'. '+source.title;const {start,end}=composed.ranges[index];
    range.textContent='L'+start+(end===start?'':'–L'+end);
    const evidence=composed.evidence[index];if(evidence.part!==null)range.textContent=t('draftLines')+' '+range.textContent+' · '+t('passage')+' '+evidence.part+'/'+evidence.parts+' · '+t('savedLines')+' L'+evidence.startLine+'–L'+evidence.endLine;
    info.append(name,range);remove.type='button';remove.className='knowledge-button';remove.textContent=t('removeSelected');remove.setAttribute('aria-label',t('removeSelected')+' '+source.title);
    remove.addEventListener('click',()=>{if(busy)return;selected=selected.filter(s=>s.id!==source.id);basketStatus();renderBasket()});
    row.append(info,remove);list.append(row);
   });
   sync();
  }
  function render(){
   $('list').replaceChildren();
   $('list-status').textContent=indexMode?semanticExamined+' '+t('indexRanked')+(indexStale?' · '+indexStale+' '+t('indexStale'):'')+' · '+t('semanticRanked'):semanticQuery!==null?semanticExamined+' '+t('semanticExamined')+' · '+t('semanticRanked'):items.length?items.length+' / 50':t('empty');
   for(const item of items){
    const b=document.createElement('button');b.type='button';b.textContent=item.title;b.title=item.title;b.className='knowledge-item';
    if(current?.id===item.id)b.setAttribute('aria-current','true');
    b.addEventListener('click',()=>{if(busy||!confirmDiscard())return;void run(async()=>{
     const result=await transport.show(item.id);adopt(result.source);status('loaded');
    })});$('list').append(b);
   }
   renderBasket();sync();
  }
  function adopt(source){if(!detailValid(source))throw Error('invalid response');clearCorrection();current=source;currentPart=bestPart(current,items,indexMode);title.value=source.title;body.value=source.body;render()}
  function reset(text=''){clearCorrection();current=null;currentPart=1;title.value='';body.value=text;status();render();title.focus()}
  async function load(q=''){
   const data=await transport.list(q);
   if(!Array.isArray(data.sources)||data.sources.length>50||!data.sources.every(summaryValid))throw Error('invalid response');
   clearSemantic();items=data.sources;render();
  }
  function adoptIndex(data){
   if(!Array.isArray(data?.indexed)||data.indexed.length>50||new Set(data.indexed.map(s=>s.id)).size!==data.indexed.length||!data.indexed.every(s=>s&&typeof s.id==='string'&&idPattern.test(s.id)&&Number.isInteger(s.revision)&&s.revision>=0&&s.revision<=1000000))throw Error('invalid index status');
   indexed=data.indexed;indexKnown=true;sync();
  }
  async function refreshIndex(){
   try{adoptIndex(await transport.indexState())}catch{indexed=[];indexKnown=false;sync()}
  }
  async function run(fn,selection=false){
   if(busy||!dialog.open)return;busy=true;status('loading');if(selection)basketStatus('loading');sync();
   try{await fn()}
   catch(e){const key=selection&&e?.code==='conflict'?'selectionConflict':['limit','conflict','storage','selectionLimit'].includes(e?.code)?e.code:'error';status(key,true);if(selection)basketStatus(key,true)}
   finally{busy=false;sync()}
  }
  function close(){
   if(!busy&&confirmDiscard()&&confirmStageDiscard()){clearImage();dialog.close()}
  }
  open.addEventListener('click',()=>{
   if(!canOpen()||dialog.open)return;
   clearImage();clearFile();clearCorrection();current=null;items=[];selected=[];indexed=[];indexKnown=false;title.value='';body.value='';query.value='';status();basketStatus();clearSemantic();translate();render();
   dialog.showModal();void run(async()=>{await load();await refreshIndex();status()});
  });
  $('close').addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('close',()=>{if(dialog.open)return;clearImage();clearFile();clearCorrection();current=null;items=[];selected=[];title.value='';body.value='';query.value='';$('list').replaceChildren();status();basketStatus();clearSemantic();renderBasket();});
  $('image-input').addEventListener('change',async()=>{
   const file=$('image-input').files?.[0];$('image-input').value='';
   if(!file||busy||imageInFlight||!dialog.open||!confirmStageDiscard())return;
   clearImage();$('image-review').open=true;
   const readId=++imageReadId;imageInFlight=true;imageStatus('imageReading');
   const isCurrent=()=>readId===imageReadId&&dialog.open;
   let bitmap=null;
   const isPdf=/\.pdf$/i.test(file.name);
   try{
    if(isPdf){
     if(!file.size||file.size>2*1024*1024)throw Object.assign(Error(),{code:'pdfLimit'});
     const bytes=new Uint8Array(await file.arrayBuffer());if(!isCurrent())return;
     scanBytes=bytes;await loadScanPage(1);return;
    }
    const api=root.SamithImageReview;
    if(!api||typeof root.createImageBitmap!=='function')throw Object.assign(Error(),{code:'imageEngine'});
    if(file.size>api.MAX_BYTES)throw Object.assign(Error(),{code:'imageLimit'});
    const bytes=new Uint8Array(await file.arrayBuffer());if(!isCurrent())return;
    const image=api.inspect(file.name,bytes);
    bitmap=await root.createImageBitmap(new Blob([image.bytes],{type:image.mime}));
    if(!isCurrent())return;
    api.dimensions(bitmap.width,bitmap.height);
    if(bitmap.width!==image.width||bitmap.height!==image.height)throw Error('Unexpected dimensions');
    imageBitmap=bitmap;bitmap=null;drawImage();imageStatus('imageLoaded');
   }catch(error){
    if(isCurrent()){
     imageBitmap?.close();imageBitmap=null;$('image-canvas').width=1;$('image-canvas').height=1;
     imageStatus(['imageLimit','imageEngine','pdfLimit','pdfInvalid'].includes(error?.code)?error.code:'imageInvalid',true);
    }
   }finally{bitmap?.close();imageInFlight=false;sync()}
  });
  $('scan-prev').addEventListener('click',()=>{if(!busy&&scanPage>1)loadScanPage(scanPage-1)});
  $('scan-next').addEventListener('click',()=>{if(!busy&&scanPage<scanPages)loadScanPage(scanPage+1)});
  $('image-clear').addEventListener('click',()=>{if(!busy&&confirmStageDiscard()){clearImage();sync()}});
  $('image-rotate').addEventListener('click',()=>{if(!busy&&imageBitmap&&!ocrOperation){clearOcr();clearRegion();imageRotation=(imageRotation+1)%4;drawImage();sync()}});
  $('image-contrast').addEventListener('click',()=>{if(!busy&&imageBitmap&&!ocrOperation){clearOcr();clearQuality();imageContrast=!imageContrast;sync()}});
  $('image-invert').addEventListener('click',()=>{if(!busy&&imageBitmap&&!ocrOperation){clearOcr();clearQuality();imageInvert=!imageInvert;sync()}});
  $('image-zoom').addEventListener('click',()=>{if(!busy&&imageBitmap){imageZoom=!imageZoom;sync()}});
  $('region-select').addEventListener('click',event=>{
   if(busy||!imageBitmap||ocrOperation||regionEditing)return;
   clearOcr();regionEditing=true;
   const canvas=$('image-canvas');regionFields(imageRegion??{x:0,y:0,width:canvas.width,height:canvas.height});sync();if(event.detail===0)$('region-x').focus();
  });
  $('region-clear').addEventListener('click',()=>{if(!busy&&imageBitmap&&!ocrOperation){clearOcr();clearRegion();sync()}});
  $('region-cancel').addEventListener('click',()=>{if(!busy&&regionEditing&&!ocrOperation){stopRegionDrag();regionEditing=false;sync();$('region-select').focus()}});
  $('region-apply').addEventListener('click',()=>{
   const rect=candidateRegion();if(busy||!rect||ocrOperation)return;
   stopRegionDrag();imageRegion=rect;regionEditing=false;clearOcr();clearQuality();sync();$('region-select').focus();
  });
  for(const key of regionKeys)$('region-'+key).addEventListener('input',()=>{if(regionEditing&&!busy){stopRegionDrag();syncRegion()}});
  const overlay=$('region-overlay');
  overlay.addEventListener('pointerdown',event=>{
   if(!regionEditing||busy||!imageBitmap||ocrOperation||regionDrag||event.button!==0||event.isPrimary===false)return;
   const point=imagePoint(event);if(!point)return;
   event.preventDefault();
   regionDrag={id:event.pointerId,point,prior:Object.fromEntries(regionKeys.map(key=>[key,$('region-'+key).value]))};
   try{overlay.setPointerCapture(event.pointerId)}catch{regionDrag=null}
  });
  function moveRegion(event){
   if(!regionDrag||event.pointerId!==regionDrag.id||!regionEditing||busy||!imageBitmap)return;
   const point=imagePoint(event);if(!point)return;
   const canvas=$('image-canvas'),rect=root.SamithImageReview.regionFromPoints(regionDrag.point,point,canvas.width,canvas.height);
   regionFields(rect);syncRegion();
  }
  overlay.addEventListener('pointermove',moveRegion);
  overlay.addEventListener('pointerup',event=>{if(regionDrag?.id===event.pointerId){moveRegion(event);stopRegionDrag();syncRegion()}});
  function cancelRegionDrag(event){
   if(regionDrag?.id!==event.pointerId)return;
   const prior=regionDrag.prior;stopRegionDrag();
   for(const key of regionKeys)$('region-'+key).value=prior[key];syncRegion();
  }
  overlay.addEventListener('pointercancel',cancelRegionDrag);
  overlay.addEventListener('lostpointercapture',cancelRegionDrag);
  $('quality-check').addEventListener('click',()=>{
   if(busy||!imageBitmap||ocrOperation||scanOperation||imageInFlight||regionEditing)return;
   clearQuality();
   try{qualityResult=root.SamithOcr.assess($('image-canvas'),imageContrast,imageInvert,imageRegion)}
   catch{qualityError=true}
   syncQuality();
  });
  $('image-draft').addEventListener('click',()=>{
   if(busy||!imageBitmap||ocrOperation||!confirmDiscard())return;
   reset();title.value=scanBytes?t('scanPage')+' '+scanPage+' · '+t('imageTitle'):t('imageTitle');status('imageDraftReady');sync();body.focus();
  });
  for(const id of ['ocr-language','ocr-profile'])$(id).addEventListener('change',()=>{clearOcr();sync()});
  $('ocr-cancel').addEventListener('click',()=>{if(ocrOperation){clearOcr('ocrCancelled');sync()}});
  $('ocr-start').addEventListener('click',async()=>{
   if(busy||!imageBitmap||ocrOperation||regionEditing||!dialog.open)return;
   clearOcr();let operation=null;const started=performance.now();
   try{
    operation=root.SamithOcr.start($('image-canvas'),$('ocr-language').value,imageContrast,$('ocr-profile').value,imageInvert,imageRegion);
    ocrOperation=operation;ocrNotice='ocrWorking';sync();
    const text=await operation.promise;
    if(ocrOperation!==operation||!dialog.open)return;
    try{ocrSections=splitReviewText(text)}catch{throw Object.assign(Error(),{code:'ocrLimit'})}
    ocrOperation=null;ocrDuration=Math.max(0,Math.round(performance.now()-started));ocrNotice='ocrReady';sync();
   }catch(error){
    if(operation&&ocrOperation!==operation)return;
    ocrOperation=null;ocrSections=[];ocrNotice=['ocrEmpty','ocrLimit','ocrTimeout','ocrCancelled'].includes(error?.code)?error.code:'ocrFailed';ocrError=true;sync();
   }
  });
  $('ocr-prev').addEventListener('click',()=>{if(!busy&&ocrPart>0){ocrPart--;sync()}});
  $('ocr-next').addEventListener('click',()=>{if(!busy&&ocrPart<ocrSections.length-1){ocrPart++;sync()}});
  $('ocr-stage').addEventListener('click',()=>{
   const candidate=stageCandidate();if(stageLocked()||!candidate)return;
   try{const next=[...stagedOcr,candidate];composeOcrStage(next);stagedOcr=next;sync();$('stage-heading').focus()}catch{sync()}
  });
  $('stage-clear').addEventListener('click',()=>{if(!stageLocked()&&stagedOcr.length&&confirmStageDiscard()){stagedOcr=[];sync();(!$('ocr-stage').disabled?$('ocr-stage'):$('image-review').querySelector('summary')).focus()}});
  $('stage-load').addEventListener('click',()=>{
   if(stageLocked()||!stagedOcr.length||!confirmDiscard())return;
   const combined=composeOcrStage(stagedOcr),count=stagedOcr.length;stagedOcr=[];
   reset(combined.text);title.value=t('stageTitle')+' · '+count;status('stageReady');sync();body.focus();
  });
  $('ocr-load').addEventListener('click',()=>{
   const section=ocrSections[ocrPart];if(busy||!section||!confirmDiscard())return;
   reset(section.text);title.value=(scanBytes?t('scanPage')+' '+scanPage:t('ocrSource'))+(imageRegion?' · '+t('regionActive'):'')+' · '+(ocrPart+1)+'/'+ocrSections.length;status('ocrDraft');sync();body.focus();
  });
  $('file-input').addEventListener('change',async()=>{
   const file=$('file-input').files?.[0];$('file-input').value='';
   if(!file||busy||!dialog.open)return;
   const pdf=/\.pdf$/i.test(file.name),readId=++fileReadId;fileReading=true;fileSections=[];filePart=0;fileStatus(pdf?'pdfReading':'fileReading');
   const isCurrent=()=>readId===fileReadId&&dialog.open;
   try{
    if(pdf){
     if(!file.size||file.size>2*1024*1024)throw Object.assign(Error(),{code:'pdfLimit'});
     if(!root.SamithPdfText?.extractReview)throw Object.assign(Error(),{code:'pdfEngine'});
    }else if(!file.size||file.size>FILE_BYTES||!(/\.(txt|md|csv|json)$/i.test(file.name)))throw invalid();
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(!isCurrent())return;
    const sections=pdf?reviewPdfPages(await root.SamithPdfText.extractReview(bytes,isCurrent)):reviewFile(file.name,bytes);
    if(!isCurrent())return;
    fileSections=sections;fileReading=false;fileStatus('fileLoaded');
   }catch(error){
    if(!isCurrent())return;
    fileReading=false;fileSections=[];
    const code=pdf&&['pdfInvalid','pdfLimit','pdfPassword','pdfNoText','pdfEngine','pdfTimeout','pdfCancelled'].includes(error?.code)?error.code:pdf?'pdfInvalid':'fileInvalid';
    fileStatus(code,true);
   }
  });
  $('file-clear').addEventListener('click',()=>{if(!busy){clearFile();sync()}});
  $('file-prev').addEventListener('click',()=>{if(!busy&&!fileReading&&filePart>0){filePart--;sync()}});
  $('file-next').addEventListener('click',()=>{if(!busy&&!fileReading&&filePart<fileSections.length-1){filePart++;sync()}});
  $('file-load').addEventListener('click',()=>{
   const section=fileSections[filePart];if(busy||fileReading||!section?.text||!confirmDiscard())return;
   reset(section.text);title.value=section.page?t('pdfSource')+' '+section.page+' · '+t('pdfPart')+' '+section.pagePart+'/'+section.pageParts:t('fileSource')+' '+(filePart+1)+'/'+fileSections.length;status('fileDraft');fileStatus('fileDraft');title.focus();
  });
  $('new').addEventListener('click',()=>{if(!busy&&confirmDiscard())reset()});
  $('copy').addEventListener('click',()=>{const text=readDraft();if(!busy&&text&&bodyValid(text)&&confirmDiscard())reset(text)});
  title.addEventListener('input',sync);body.addEventListener('input',()=>{invalidateReference();correctionIndex=0;correctionUndo=null;correctionNotice='';sync()});query.addEventListener('input',sync);
  for(const id of ['correction-find','correction-replace']){
   $(id).addEventListener('input',()=>{if(id==='correction-find')correctionIndex=0;correctionNotice='';syncCorrection()});
   // Search inputs inside the source editor must not implicitly submit/save it.
   $(id).addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();if(!busy&&id==='correction-find'){const matches=correctionMatches(body.value,$(id).value);if(matches.length){correctionIndex=(correctionIndex+1)%matches.length;syncCorrection()}}}});
  }
  $('correction-prev').addEventListener('click',()=>{if(!busy&&correctionIndex>0){correctionIndex--;syncCorrection()}});
  $('correction-next').addEventListener('click',()=>{if(!busy){correctionIndex++;syncCorrection()}});
  $('correction-one').addEventListener('click',()=>applyCorrection(false));
  $('correction-all').addEventListener('click',()=>applyCorrection(true));
  $('correction-undo').addEventListener('click',()=>{if(!busy&&correctionUndo&&body.value===correctionUndo.after){body.value=correctionUndo.before;invalidateReference();correctionUndo=null;correctionIndex=0;correctionNotice='correctionUndone';sync()}});
  $('reference-input').addEventListener('input',()=>{invalidateReference();syncReference()});
  $('reference-capture').addEventListener('click',()=>{
   if(busy||referenceBaseline!==null||!reviewValid(body.value,true))return;
   referenceBaseline=body.value;invalidateReference();syncReference();
  });
  $('reference-run').addEventListener('click',()=>{
   if(busy||!reviewValid($('reference-input').value,true)||!reviewValid(body.value))return;
   const reference=$('reference-input').value;
   referenceResult={before:referenceBaseline===null?null:evaluateReview(reference,referenceBaseline),now:evaluateReview(reference,body.value)};
   referenceStale=false;syncReference();
  });
  $('reference-clear').addEventListener('click',()=>{if(!busy){clearReference();syncReference()}});
  $('search-form').addEventListener('submit',e=>{e.preventDefault();if(busy)return;
   const q=query.value.trim();if(q&&!titleValid(q)){status('invalid',true);return}
   void run(async()=>{await load(q);status()});
  });
  $('semantic').addEventListener('click',()=>{
   const q=query.value.trim();if(busy||!semanticEnabled||!titleValid(q))return;
   if(!root.confirm(t(platform==='web'?'semanticWebConsent':'semanticDesktopConsent')))return;
   // Unlike keyword search, this sends the explicit query and bounded saved
   // source snapshot to the platform's approved embedding engine.
   void run(async()=>{
    clearSemantic();render();semanticStatus('loading');
    try{
     const data=await transport.semantic(q);
     if(!Array.isArray(data?.sources)||!Number.isInteger(data.examined)||data.examined<0||data.examined>12||data.sources.length!==data.examined||!data.sources.every(summaryValid)||new Set(data.sources.map(s=>s.id)).size!==data.sources.length)throw Error('Invalid result');
     items=data.sources;semanticQuery=data.examined?q:null;semanticExamined=data.examined;render();status();semanticStatus(data.examined?'':'semanticNoSources');
    }catch(e){
     const key=e?.code==='model'?(platform==='web'?'semanticModelWeb':'semanticModelDesktop'):e?.code==='busy'?'semanticBusy':e?.code==='conflict'?'semanticConflict':'semanticFailure';
     semanticStatus(key,true);status(key,true);
    }
   });
  });
  function indexFailure(e){
   const key=e?.code==='model'?(platform==='web'?'semanticModelWeb':'semanticModelDesktop'):e?.code==='busy'?'semanticBusy':e?.code==='conflict'?'semanticConflict':'indexError';
   status(key,true);semanticStatus(key,true);
  }
  $('index-build').addEventListener('click',()=>{
   if(busy||!indexEnabled||!indexKnown||!current||!clean()||!root.confirm(t(platform==='web'?'indexWebConsent':'indexDesktopConsent')))return;
   const {id,revision}=current;
   void run(async()=>{try{
    adoptIndex(await transport.indexBuild(id,revision));await load();status('indexSaved');
   }catch(e){indexFailure(e)}});
  });
  $('index-remove').addEventListener('click',()=>{
   if(busy||!current||!clean()||!indexKnown||!indexed.some(s=>s.id===current.id&&s.revision===current.revision)||!root.confirm(t('indexRemoveConsent')))return;
   const {id,revision}=current;
   void run(async()=>{try{
    adoptIndex(await transport.indexRemove(id,revision));await load();status('indexRemoved');
   }catch(e){indexFailure(e)}});
  });
  $('index-search').addEventListener('click',()=>{
   const q=query.value.trim();if(busy||!indexEnabled||!indexKnown||!indexed.length||!titleValid(q)||!root.confirm(t('indexSearchConsent')))return;
   void run(async()=>{
    clearSemantic();render();semanticStatus('loading');
    try{
     const data=await transport.indexSearch(q);
     if(!Array.isArray(data?.sources)||!Number.isInteger(data.examined)||data.examined<0||data.examined>50||!Number.isInteger(data.stale)||data.stale<0||data.stale+data.examined>50||data.sources.length!==data.examined||new Set(data.sources.map(s=>s.id)).size!==data.sources.length||!data.sources.every(s=>summaryValid(s)&&Number.isInteger(s.part)&&Number.isInteger(s.parts)&&s.part>=1&&s.part<=s.parts&&s.parts<=4))throw Error('Invalid indexed result');
     items=data.sources;semanticQuery=data.examined?q:null;semanticExamined=data.examined;indexStale=data.stale;indexMode=true;currentPart=bestPart(current,items,indexMode);render();status();semanticStatus(data.examined?'':'indexNoResults');
    }catch(e){indexFailure(e)}
   });
  });
  $('editor').addEventListener('submit',e=>{
   e.preventDefault();if(busy||!titleValid(title.value)||!bodyValid(body.value))return;
   void run(async()=>{
    const result=current?await transport.update(current.id,current.revision,title.value.trim(),normalized(body.value)):await transport.create(title.value.trim(),normalized(body.value));
    adopt(result.source);
    if(selected.some(s=>s.id===current.id&&s.revision!==current.revision))basketStatus('selectionConflict',true);
    // New revision is immediately authoritative even if a future list refresh fails.
    const {id,title:label,revision,updated_at}=current;
    items=[{id,title:label,revision,updated_at},...items.filter(s=>s.id!==id)].slice(0,50);
    query.value='';clearSemantic();if(fileNotice==='fileDraft')fileStatus('fileLoaded');render();status('saved');
    try{await load();await refreshIndex()}catch{status('savedListError',true)}
   });
  });
  $('delete').addEventListener('click',()=>{
   if(busy||!current||!confirmDiscard()||!root.confirm(t('confirmDelete')))return;
   void run(async()=>{
    const id=current.id,result=await transport.remove(id,current.revision);
    if(result.deleted!==true)throw Error('invalid response');
    items=items.filter(s=>s.id!==id);selected=selected.filter(s=>s.id!==id);clearSemantic();basketStatus();reset();await refreshIndex();status('deleted');
   })
  });
  function addCandidate(part=null){
   if(busy||!current||!clean()||selected.length>=3||selected.some(s=>s.id===current.id))return;
   try{const candidate={...current,part};composeSelection([...selected,candidate]);selected=[...selected,candidate];status('selectionAdded');basketStatus();renderBasket()}
   catch(e){status(e?.code==='selectionLimit'?'selectionLimit':'error',true)}
  }
  $('add').addEventListener('click',()=>addCandidate());
  $('add-passage').addEventListener('click',()=>addCandidate(currentPart));
  $('passage-prev').addEventListener('click',()=>{if(!busy&&currentPart>1){currentPart--;sync()}});
  $('passage-next').addEventListener('click',()=>{if(!busy&&current&&currentPart<passageWindows(current.body).length){currentPart++;sync()}});
  $('clear-selection').addEventListener('click',()=>{if(!busy){selected=[];basketStatus();renderBasket()}});
  const useSelection=(question=null,action=null)=>{
   if(busy||!selected.length||!confirmDiscard()||!confirmStageDiscard())return;
   void run(async()=>{
    const result=await transport.selection(selected.map(({id,revision})=>({id,revision})));
    const draft=reviewedSelection(selected,result.sources);
    if(useDraft(draft.text,t('replace'),selected.length>1,question,action)){dialog.close();root.requestAnimationFrame(focusDraft)}
    else{status();basketStatus()}
   },true);
  };
  $('report').addEventListener('click',()=>useSelection(null,'report'));
  $('summary').addEventListener('click',()=>useSelection(null,'summarize'));
  $('export').addEventListener('click',()=>{
   if(busy||!selected.length)return;
   const format=$('export-format').value,question=semanticQuery;
   void run(async()=>{
    const picks=selected.map(({id,revision,part})=>({id,revision,part:part??null}));
    const result=await transport.selection(picks.map(({id,revision})=>({id,revision})));
    const draft=reviewedSelection(selected,result.sources);
    const exported=serializeEvidence(draft,format,question);
    const saved=await transport.exportEvidence(picks,format,question,exported);
    status(saved?'exported':'exportCancelled');basketStatus(saved?'exported':'exportCancelled');
   },true);
  });
  $('use-selection').addEventListener('click',()=>useSelection());
  $('use-qa').addEventListener('click',()=>{if(semanticQuery!==null)useSelection(semanticQuery)});
  $('use').addEventListener('click',()=>{
   if(busy||!current||!clean()||!confirmStageDiscard())return;
   if(useDraft(current.body,t('replace'))){dialog.close();root.requestAnimationFrame(focusDraft)}
  });
  translate();
  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 }
 const api=Object.freeze({mount,bodyValid,titleValid,composeSelection,reviewedSelection,passageWindows,bestPart,evidencePicks,prepareEvidence,serializeEvidence,reviewFile,reviewPdfPages,composeOcrStage,correctionMatches,planCorrection,evaluateReview});
 root.SamithKnowledgeLibrary=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
