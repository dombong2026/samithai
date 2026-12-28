(() => {
'use strict';
const api=window.samithLocal, $=id=>document.getElementById(id), root=document.documentElement;
const copy={
 en:{newChat:'New chat',assistant:'AI Assistant',modelManager:'Model manager',history:'Recent conversations',localMode:'Local workspace',notSignedIn:'No account required',setup:'Local AI setup',selectModel:'Select local model',checking:'Checking engine…',language:'Language',greeting:'What would you like to work on?',intro:'Create, learn and solve problems with local AI.',write:'Write & create',code:'Build & code',translate:'Translate Khmer',learn:'Explore a topic',message:'Message',placeholder:'Ask Samith AI anything…',localOllama:'Local Ollama',send:'Send',privacy:'Chat history stays on this computer. Use a local-only Ollama daemon. No automatic sync.',rename:'Rename',delete:'Delete',modelIntro:'Installed models on this computer.',refresh:'Refresh models',system:'This computer',setupHint:'Install Ollama and a reviewed local model first. Enable local-only mode and restart the Ollama daemon before using chat.',instructions:'View instructions',setup1:'Install official Ollama on this computer (ollama.com/download).',setup2:'Disable Ollama cloud features using server.json or OLLAMA_NO_CLOUD=1; restart and verify local-only mode.',setup3:'Use Ollama’s official tooling to install a reviewed local model. Refresh the model list in Samith AI.',setupNote:'Samith AI uses only the local address 127.0.0.1:11434. It never needs access to the Samith AI website. This preview does not install models automatically.',ready:'Local engine ready',empty:'No local models',unavailable:'Ollama unavailable',model:'Model unavailable or not a supported local chat model.',busy:'A request is already running.',invalid:'Invalid or too-long message.',storage:'Local history is unavailable. No data was overwritten.',limit:'Local history limit reached. Start a new chat or delete an old one.',untitled:'New conversation',you:'You',reply:'Samith AI',working:'Generating locally…',renamePrompt:'Conversation name',deleteConfirm:'Delete this local conversation?',toggle:'Toggle sidebar',theme:'Switch light or dark mode',close:'Close',writePrompt:'Help me write clearly about ',codePrompt:'Help me plan and implement ',translatePrompt:'Translate the following into natural Khmer: ',learnPrompt:'Teach me about ',noModels:'No compatible local models were reported by the daemon. Follow setup instructions.',modelError:'Start Ollama locally and refresh models.',select:'Select',error:'The request failed. Try again.',ram:'GB RAM'},
 km:{newChat:'ការសន្ទនាថ្មី',assistant:'ជំនួយការ AI',modelManager:'គ្រប់គ្រងគំរូ',history:'ការសន្ទនាថ្មីៗ',localMode:'កន្លែងធ្វើការក្នុងម៉ាស៊ីន',notSignedIn:'មិនត្រូវការគណនី',setup:'ដំឡើង AI ក្នុងម៉ាស៊ីន',selectModel:'ជ្រើសរើសគំរូ',checking:'កំពុងពិនិត្យ…',language:'ភាសា',greeting:'តើអ្នកចង់ធ្វើអ្វីថ្ងៃនេះ?',intro:'បង្កើត រៀន និងដោះស្រាយបញ្ហាជាមួយ AI ក្នុងម៉ាស៊ីន។',write:'សរសេរ និងបង្កើត',code:'បង្កើត និងសរសេរកូដ',translate:'បកប្រែជាភាសាខ្មែរ',learn:'ស្វែងយល់ពីប្រធានបទ',message:'សារ',placeholder:'សួរ Samith AI…',localOllama:'Ollama ក្នុងម៉ាស៊ីន',send:'ផ្ញើ',privacy:'ការសន្ទនារក្សាទុកក្នុងកុំព្យូទ័រនេះ។ ប្រើ Ollama ក្នុងម៉ាស៊ីនតែប៉ុណ្ណោះ។ គ្មានការធ្វើសមកាលកម្មស្វ័យប្រវត្តិ។',rename:'ប្ដូរឈ្មោះ',delete:'លុប',modelIntro:'គំរូដែលបានដំឡើងក្នុងកុំព្យូទ័រនេះ។',refresh:'ធ្វើបច្ចុប្បន្នភាពគំរូ',system:'កុំព្យូទ័រនេះ',setupHint:'ដំឡើង Ollama និងគំរូដែលបានពិនិត្យជាមុន។ បិទមុខងារ Cloud រួចចាប់ផ្តើម Ollama ឡើងវិញ។',instructions:'មើលការណែនាំ',setup1:'ដំឡើង Ollama ផ្លូវការក្នុងកុំព្យូទ័រនេះ (ollama.com/download)។',setup2:'បិទមុខងារ Cloud តាម server.json ឬ OLLAMA_NO_CLOUD=1 រួចចាប់ផ្តើម Ollama ឡើងវិញ និងផ្ទៀងផ្ទាត់។',setup3:'ប្រើឧបករណ៍ Ollama ផ្លូវការដើម្បីដំឡើងគំរូក្នុងម៉ាស៊ីន រួចធ្វើបច្ចុប្បន្នភាពបញ្ជី។',setupNote:'Samith AI ប្រើតែអាសយដ្ឋានក្នុងម៉ាស៊ីន 127.0.0.1:11434។ មិនត្រូវការគេហទំព័រ Samith AI ទេ។ កំណែសាកល្បងនេះមិនដំឡើងគំរូដោយស្វ័យប្រវត្តិទេ។',ready:'AI ក្នុងម៉ាស៊ីនរួចរាល់',empty:'គ្មានគំរូក្នុងម៉ាស៊ីន',unavailable:'Ollama មិនអាចប្រើបាន',model:'គំរូមិនអាចប្រើបាន។',busy:'សំណើកំពុងដំណើរការ។',invalid:'សារមិនត្រឹមត្រូវ ឬវែងពេក។',storage:'មិនអាចអានការសន្ទនាក្នុងម៉ាស៊ីន។ ទិន្នន័យមិនត្រូវបានសរសេរជាន់ទេ។',limit:'ដល់កម្រិតផ្ទុក។ សូមចាប់ផ្ដើមការសន្ទនាថ្មី ឬលុបចាស់។',untitled:'ការសន្ទនាថ្មី',you:'អ្នក',reply:'Samith AI',working:'កំពុងបង្កើតចម្លើយក្នុងម៉ាស៊ីន…',renamePrompt:'ឈ្មោះការសន្ទនា',deleteConfirm:'លុបការសន្ទនានេះ?',toggle:'បិទ ឬបើកម៉ឺនុយ',theme:'ប្ដូររបៀបពន្លឺ ឬងងឹត',close:'បិទ',writePrompt:'ជួយខ្ញុំសរសេរអំពី ',codePrompt:'ជួយខ្ញុំរៀបចំផែនការ និងបង្កើត ',translatePrompt:'សូមបកប្រែអត្ថបទខាងក្រោមជាភាសាខ្មែរ៖ ',learnPrompt:'សូមបង្រៀនខ្ញុំអំពី ',noModels:'មិនមានគំរូក្នុងម៉ាស៊ីន។ សូមអនុវត្តតាមការណែនាំ។',modelError:'ចាប់ផ្ដើម Ollama ក្នុងម៉ាស៊ីន រួចធ្វើបច្ចុប្បន្នភាពគំរូ។',select:'ជ្រើសរើស',error:'សំណើបរាជ័យ។ សូមសាកល្បងម្ដងទៀត។',ram:'GB RAM'}
};
Object.assign(copy.en,{
 downloadModels:'Download a local model',downloadHint:'Initial downloads use internet and free disk space. Once installed, local chat can work offline. Speed, model quality and memory requirements vary.',
 downloadOllama:'Get Ollama',download:'Download',installed:'Installed',stop:'Stop',stopDownload:'Cancel download',cancelled:'Cancelled. Your draft was kept.',
 pulling:'Downloading model layer…',manifest:'Preparing download…',verifying:'Verifying model…',processing:'Preparing model…',success:'Checking installed model…',
 downloadComplete:'Model installed and verified locally.',downloadCancelled:'Download request cancelled. Check Ollama before retrying.',downloadError:'Download failed. Check Ollama, internet and disk space.',
 installerError:'Could not open the official download page.',setup3:'After Ollama is running in local-only mode, open Model manager to download a reviewed model.',
 setupNote:'Samith AI uses only 127.0.0.1:11434. It never needs the Samith AI website. Installing Ollama is a separate OS step; downloads contact the model registry only after confirmation.'
});
Object.assign(copy.km,{
 downloadModels:'ទាញយកគំរូ AI ក្នុងម៉ាស៊ីន',downloadHint:'ការទាញយកដំបូងត្រូវការអ៊ីនធឺណិត និងទំហំថាសទំនេរ។ បន្ទាប់ពីដំឡើង អាចជជែកដោយគ្មានអ៊ីនធឺណិត។ ល្បឿន គុណភាព និងតម្រូវការអង្គចងចាំអាស្រ័យលើគំរូ។',
 downloadOllama:'ទាញយក Ollama',download:'ទាញយក',installed:'បានដំឡើង',stop:'បញ្ឈប់',stopDownload:'បោះបង់ការទាញយក',cancelled:'បានបោះបង់។ សារព្រាងត្រូវបានរក្សាទុក។',
 pulling:'កំពុងទាញយកផ្នែកនៃគំរូ…',manifest:'កំពុងរៀបចំទាញយក…',verifying:'កំពុងផ្ទៀងផ្ទាត់គំរូ…',processing:'កំពុងរៀបចំគំរូ…',success:'កំពុងពិនិត្យគំរូដែលបានដំឡើង…',
 downloadComplete:'បានដំឡើង និងផ្ទៀងផ្ទាត់គំរូក្នុងម៉ាស៊ីន។',downloadCancelled:'បានបោះបង់សំណើទាញយក។ សូមពិនិត្យ Ollama មុនសាកល្បងម្ដងទៀត។',downloadError:'ទាញយកមិនបាន។ សូមពិនិត្យ Ollama អ៊ីនធឺណិត និងទំហំថាស។',
 installerError:'មិនអាចបើកទំព័រទាញយកផ្លូវការបាន។',setup3:'បន្ទាប់ពី Ollama ដំណើរការក្នុងម៉ាស៊ីន សូមបើកកម្មវិធីគ្រប់គ្រងគំរូដើម្បីទាញយកគំរូដែលបានពិនិត្យ។',
 setupNote:'Samith AI ប្រើតែ 127.0.0.1:11434 និងមិនត្រូវការគេហទំព័រ Samith AI ទេ។ ការដំឡើង Ollama ដោយប្រព័ន្ធប្រតិបត្តិការគឺដាច់ដោយឡែក។ ការទាញយកគំរូត្រូវការការបញ្ជាក់ជាមុន។'
});
const taskLabels={
  "en": {
    "tool": "Workspace tool",
    "assistant": "AI Assistant",
    "run": "Run task",
    "help": "Each task starts a separate conversation. Results depend on the selected model.",
    "same": "Choose different source and target languages.",
    "invalid": "Enter up to 3,600 characters and choose valid task options.",
    "writer": {
      "label": "AI Writer",
      "primaryLabel": "Writing action",
      "secondaryLabel": "Tone",
      "placeholder": "Describe what to write, or paste text to revise…",
      "primary": {
        "draft": "Draft",
        "rewrite": "Rewrite",
        "summarize": "Summarize",
        "outline": "Outline"
      },
      "secondary": {
        "professional": "Professional",
        "neutral": "Neutral",
        "concise": "Concise",
        "friendly": "Friendly"
      }
    },
    "developer": {
      "label": "AI Developer",
      "primaryLabel": "Coding action",
      "secondaryLabel": "Programming language",
      "placeholder": "Describe a coding problem or paste code. No code is executed.",
      "primary": {
        "explain": "Explain",
        "review": "Review",
        "debug": "Debug",
        "implement": "Implement"
      },
      "secondary": {
        "auto": "Auto / unspecified",
        "javascript": "JavaScript",
        "typescript": "TypeScript",
        "php": "PHP",
        "python": "Python",
        "sql": "SQL",
        "swift": "Swift",
        "csharp": "C#",
        "rust": "Rust",
        "go": "Go"
      }
    },
    "translator": {
      "label": "AI Translator",
      "primaryLabel": "Source language",
      "secondaryLabel": "Target language",
      "placeholder": "Enter the text to translate…",
      "primary": {
        "auto": "Auto-detect",
        "en": "English",
        "km": "Khmer",
        "fr": "French",
        "zh": "Chinese",
        "ja": "Japanese",
        "ko": "Korean",
        "vi": "Vietnamese",
        "th": "Thai",
        "es": "Spanish"
      },
      "secondary": {
        "en": "English",
        "km": "Khmer",
        "fr": "French",
        "zh": "Chinese",
        "ja": "Japanese",
        "ko": "Korean",
        "vi": "Vietnamese",
        "th": "Thai",
        "es": "Spanish"
      }
    }
  },
  "km": {
    "tool": "ឧបករណ៍ AI",
    "assistant": "ជំនួយការ AI",
    "run": "ដំណើរការ",
    "help": "កិច្ចការនីមួយៗចាប់ផ្តើមការសន្ទនាដាច់ដោយឡែក។ លទ្ធផលអាស្រ័យលើគំរូដែលបានជ្រើសរើស។",
    "same": "សូមជ្រើសភាសាដើម និងភាសាគោលខុសគ្នា។",
    "invalid": "បញ្ចូលអត្ថបទមិនលើស ៣,៦០០ តួអក្សរ និងជ្រើសជម្រើសត្រឹមត្រូវ។",
    "writer": {
      "label": "AI សរសេរអត្ថបទ",
      "primaryLabel": "ប្រភេទការសរសេរ",
      "secondaryLabel": "សំនួន",
      "placeholder": "ពិពណ៌នាអ្វីដែលត្រូវសរសេរ ឬបញ្ចូលអត្ថបទដើម្បីកែសម្រួល…",
      "primary": {
        "draft": "សរសេរព្រាង",
        "rewrite": "សរសេរឡើងវិញ",
        "summarize": "សង្ខេប",
        "outline": "គ្រោងអត្ថបទ"
      },
      "secondary": {
        "professional": "វិជ្ជាជីវៈ",
        "neutral": "ធម្មតា",
        "concise": "ខ្លីច្បាស់",
        "friendly": "រួសរាយ"
      }
    },
    "developer": {
      "label": "AI អ្នកអភិវឌ្ឍន៍",
      "primaryLabel": "សកម្មភាពកូដ",
      "secondaryLabel": "ភាសាកម្មវិធី",
      "placeholder": "ពិពណ៌នាបញ្ហាកូដ ឬបញ្ចូលកូដ។ កូដមិនត្រូវបានប្រតិបត្តិទេ។",
      "primary": {
        "explain": "ពន្យល់",
        "review": "ពិនិត្យកូដ",
        "debug": "រកកំហុស",
        "implement": "បង្កើតមុខងារ"
      },
      "secondary": {
        "auto": "មិនកំណត់",
        "javascript": "JavaScript",
        "typescript": "TypeScript",
        "php": "PHP",
        "python": "Python",
        "sql": "SQL",
        "swift": "Swift",
        "csharp": "C#",
        "rust": "Rust",
        "go": "Go"
      }
    },
    "translator": {
      "label": "AI បកប្រែ",
      "primaryLabel": "ភាសាដើម",
      "secondaryLabel": "ភាសាគោល",
      "placeholder": "បញ្ចូលអត្ថបទដើម្បីបកប្រែ…",
      "primary": {
        "auto": "រកឃើញដោយស្វ័យប្រវត្តិ",
        "en": "អង់គ្លេស",
        "km": "ខ្មែរ",
        "fr": "បារាំង",
        "zh": "ចិន",
        "ja": "ជប៉ុន",
        "ko": "កូរ៉េ",
        "vi": "វៀតណាម",
        "th": "ថៃ",
        "es": "អេស្ប៉ាញ"
      },
      "secondary": {
        "en": "អង់គ្លេស",
        "km": "ខ្មែរ",
        "fr": "បារាំង",
        "zh": "ចិន",
        "ja": "ជប៉ុន",
        "ko": "កូរ៉េ",
        "vi": "វៀតណាម",
        "th": "ថៃ",
        "es": "អេស្ប៉ាញ"
      }
    }
  }
};
taskLabels.en.document={"label":"AI Documents","primaryLabel":"Analysis","secondaryLabel":"Answer language","placeholder":"Paste text or choose up to three text, Office or PDF files…","primary":{"summarize":"Summarize","report":"Research report","key_points":"Key findings","actions":"Decisions & action items","compare":"Compare sources","ask":"Ask a question"},"secondary":{"en":"English","km":"Khmer"},"file":"Choose up to 3 files (TXT, MD, CSV, JSON, DOCX, XLSX, PPTX, PDF)","help":"Combined limit: 2,500 characters and 80 lines. References identify numbered excerpt lines, not factual verification.","webPrivacy":"Files are read in your browser. Run sends the reviewed excerpt and any question to the hosted engine and saves them in your private conversation.","desktopPrivacy":"Only selected files are read. Run sends the reviewed excerpt and any question to local Ollama and saves them on this computer.","reading":"Reading selected files…","loaded":"Text loaded. Review the extracted text before running analysis.","fileError":"Choose 1–3 supported, nonempty files: TXT/MD/CSV/JSON, DOCX/XLSX/PPTX or PDF. Combined limits: 2 MiB files, 12,000 bytes of plain-text files, 2,500 extracted characters and 80 lines. Office and PDF text only.","invalid":"Enter a nonempty text excerpt of at most 2,500 characters and 80 lines.","questionLabel":"Question about the sources","questionPlaceholder":"What would you like to know?","questionInvalid":"Enter one question of at most 300 characters.","clear":"Clear sources","characters":"characters","lines":"lines","pdfInvalid":"This PDF is damaged or unsupported.","pdfLimit":"PDF exceeds the 20-page, 2,500-character or 80-line extraction limit. Select a smaller text excerpt.","pdfNoText":"No selectable text was found. Scanned PDFs require OCR, which is not available yet.","pdfPassword":"Protected or encrypted PDFs are not supported.","pdfEngine":"Local PDF engine unavailable. Rebuild or reinstall Samith AI.","pdfTimeout":"PDF extraction timed out. Choose a smaller PDF."};
taskLabels.km.document={"label":"AI ឯកសារ","primaryLabel":"ការវិភាគ","secondaryLabel":"ភាសាចម្លើយ","placeholder":"បញ្ចូលអត្ថបទ ឬជ្រើសឯកសារអត្ថបទ Office ឬ PDF រហូតដល់ ៣…","primary":{"summarize":"សង្ខេប","report":"របាយការណ៍ស្រាវជ្រាវ","key_points":"ចំណុចសំខាន់ៗ","actions":"សេចក្ដីសម្រេច និងកិច្ចការ","compare":"ប្រៀបធៀបប្រភព","ask":"សួរសំណួរ"},"secondary":{"en":"អង់គ្លេស","km":"ខ្មែរ"},"file":"ជ្រើសឯកសាររហូតដល់ ៣ (TXT, MD, CSV, JSON, DOCX, XLSX, PPTX, PDF)","help":"សរុបមិនលើស ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់។ ឯកសារយោងបង្ហាញលេខបន្ទាត់ មិនមែនការបញ្ជាក់ការពិតទេ។","webPrivacy":"ឯកសារត្រូវបានអានក្នុងកម្មវិធីរុករក។ ការដំណើរការផ្ញើអត្ថបទដែលបានពិនិត្យ និងសំណួរទៅម៉ាស៊ីន AI ហើយរក្សាទុកក្នុងការសន្ទនាឯកជន។","desktopPrivacy":"អានតែឯកសារដែលបានជ្រើស។ ការដំណើរការផ្ញើអត្ថបទដែលបានពិនិត្យ និងសំណួរទៅ Ollama ក្នុងម៉ាស៊ីន ហើយរក្សាទុកក្នុងកុំព្យូទ័រនេះ។","reading":"កំពុងអានឯកសារ…","loaded":"បានបញ្ចូលអត្ថបទ។ សូមពិនិត្យអត្ថបទដែលបានស្រង់ចេញ មុនដំណើរការវិភាគ។","fileError":"ជ្រើសឯកសារមិនទទេ ១–៣៖ TXT/MD/CSV/JSON, DOCX/XLSX/PPTX ឬ PDF។ ទំហំសរុបមិនលើស ២ MiB ឯកសារអត្ថបទ ១២,០០០ បៃ អត្ថបទស្រង់ចេញ ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់។ ស្រង់តែអត្ថបទ Office និង PDF។","invalid":"បញ្ចូលអត្ថបទមិនទទេ មិនលើស ២,៥០០ តួអក្សរ និង ៨០ បន្ទាត់។","questionLabel":"សំណួរអំពីប្រភព","questionPlaceholder":"តើអ្នកចង់ដឹងអ្វី?","questionInvalid":"បញ្ចូលសំណួរមួយ មិនលើស ៣០០ តួអក្សរ។","clear":"សម្អាតប្រភព","characters":"តួអក្សរ","lines":"បន្ទាត់","pdfInvalid":"ឯកសារ PDF នេះខូច ឬមិនគាំទ្រ។","pdfLimit":"PDF លើស ២០ ទំព័រ ២,៥០០ តួអក្សរ ឬ ៨០ បន្ទាត់។ សូមជ្រើសអត្ថបទខ្លីជាងនេះ។","pdfNoText":"រកមិនឃើញអត្ថបទដែលអាចជ្រើសរើសបាន។ PDF ស្កេនត្រូវការ OCR ដែលមិនទាន់មាន។","pdfPassword":"មិនទទួល PDF ការពារដោយពាក្យសម្ងាត់ ឬអ៊ិនគ្រីបទេ។","pdfEngine":"ម៉ាស៊ីន PDF ក្នុងឧបករណ៍មិនអាចប្រើបាន។ សូមបង្កើត ឬដំឡើង Samith AI ម្តងទៀត។","pdfTimeout":"ការស្រង់ PDF អស់ពេលកំណត់។ សូមជ្រើស PDF តូចជាងនេះ។"};
Object.assign(copy.en,{export:'Export text',exported:'Conversation exported.',copy:'Copy',copied:'Copied'});
Object.assign(copy.km,{export:'នាំចេញជាអត្ថបទ',exported:'បាននាំចេញការសន្ទនា។',copy:'ចម្លង',copied:'បានចម្លង'});
Object.assign(copy.en,{reportCoverage:'Cited source lines:',reportUncited:'Uncited source lines:',reportInspectUncited:'Review uncited lines',exportReportMd:'Latest report (.md)',exportReportJson:'Latest report (.json)',reportSources:'Inspect cited source lines',reportWarning:'Line references are not fact verification.',searchMessages:'Search conversations',searchQuery:'Search titles and messages',searchSubmit:'Search',searchResults:'Matching conversations',searchHelp:'Search local saved conversations, including message text. No AI request is made.',searchInvalid:'Enter a search phrase of 1–100 characters.',searchDraft:'Open this conversation and discard the unsent draft?',noResults:'No matching conversations.',reuse:'Use as draft',reused:'Message placed in the draft. Review it before sending.',exportFormat:'Export format',exportTxt:'Text (.txt)',exportMd:'Markdown (.md)',exportJson:'JSON (.json)',exportFile:'Export'});
Object.assign(copy.km,{reportCoverage:'បន្ទាត់ប្រភពដែលបានយោង៖',reportUncited:'បន្ទាត់ប្រភពដែលមិនបានយោង៖',reportInspectUncited:'ពិនិត្យបន្ទាត់ដែលមិនបានយោង',exportReportMd:'របាយការណ៍ចុងក្រោយ (.md)',exportReportJson:'របាយការណ៍ចុងក្រោយ (.json)',reportSources:'ពិនិត្យបន្ទាត់ប្រភពដែលបានយោង',reportWarning:'លេខបន្ទាត់យោងមិនមែនជាការផ្ទៀងផ្ទាត់ការពិតទេ។',searchMessages:'ស្វែងរកការសន្ទនា',searchQuery:'ស្វែងរកចំណងជើង និងសារ',searchSubmit:'ស្វែងរក',searchResults:'ការសន្ទនាដែលត្រូវគ្នា',searchHelp:'ស្វែងរកការសន្ទនាដែលបានរក្សាទុកក្នុងម៉ាស៊ីន រួមទាំងអត្ថបទសារ។ មិនផ្ញើសំណើទៅ AI ទេ។',searchInvalid:'បញ្ចូលពាក្យស្វែងរកពី ១ ដល់ ១០០ តួអក្សរ។',searchDraft:'បើកការសន្ទនានេះ ហើយបោះបង់សេចក្ដីព្រាងមិនទាន់ផ្ញើ?',noResults:'រកមិនឃើញការសន្ទនាដែលត្រូវគ្នា។',reuse:'ប្រើជាសេចក្ដីព្រាង',reused:'បានដាក់សារក្នុងសេចក្ដីព្រាង។ សូមពិនិត្យមុនផ្ញើ។',exportFormat:'ទ្រង់ទ្រាយនាំចេញ',exportTxt:'អត្ថបទ (.txt)',exportMd:'Markdown (.md)',exportJson:'JSON (.json)',exportFile:'នាំចេញ'});
const getPref=(key)=>{try{return localStorage.getItem(key)}catch{return null}};
const setPref=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let lang=getPref('samith-lang')==='km'?'km':'en', modelList=[],selectedModel='', state={conversations:[],selectedId:null}, working=false, loading=false, storage=true, view='chat', engine='checking', systemInfo=null, noticeKey='',noticeError=false, activeKind='',pendingPrompt='',partialReply='',catalog=[],downloadKey='',downloadProgress=null,cancelling=false;
const t=key=>copy[lang][key]??copy.en[key]??key;
const chat=()=>state.conversations.find(c=>c.id===state.selectedId);
let documentReadId=0,readingDocument=false;
const hasDraft=()=>!!$('prompt').value.trim()||!!$('document-question').value.trim()||readingDocument;
const docMode=()=>$('task-mode').value==='document';
const docText=value=>value.replace(/\r\n?/g,'\n').trim();
const docValid=value=>{const text=docText(value);return !!text&&[...text].length<=2500&&text.split('\n').length<=80&&!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(text)&&!/[\uD800-\uDFFF]/u.test(text);};
function documentNotice(value,error=false){$('document-status').textContent=value;$('document-status').dataset.error=String(error);}
function resetDocumentRead(){documentReadId++;readingDocument=false;$('document-file').value='';documentNotice('');}
const asksQuestion=()=>docMode()&&$('task-primary').value==='ask';
const questionValid=()=>{const value=$('document-question').value;return !!value.trim()&&[...value].length<=300&&!/[\x00-\x1F\x7F]/.test(value)&&!/[\uD800-\uDFFF]/u.test(value);};
const chosenTask=()=>$('task-mode').value==='assistant'?null:{kind:$('task-mode').value,primary:$('task-primary').value,secondary:$('task-secondary').value,...(asksQuestion()?{question:$('document-question').value.trim()}:{})};
const sameLanguages=()=>$('task-mode').value==='translator'&&$('task-primary').value===$('task-secondary').value;
function renderTask(reset=false){
 const mode=$('task-mode').value,strings=taskLabels[lang],opts=strings[mode];
 $('task-label').textContent=strings.tool;
 for(const option of $('task-mode').options)option.textContent=option.value==='assistant'?strings.assistant:strings[option.value].label;
 $('task-options').hidden=mode==='assistant';
 if(!$('document-panel').hidden&&mode!=='document'){$('prompt').value='';$('document-question').value='';}
 $('document-panel').hidden=mode!=='document';resetDocumentRead();
 $('document-label').textContent=strings.document.file;$('document-question-label').textContent=strings.document.questionLabel;$('document-question').placeholder=strings.document.questionPlaceholder;$('document-privacy').textContent=strings.document.desktopPrivacy;
 $('welcome').querySelector('h1').textContent=mode==='assistant'?t('greeting'):opts.label;
 $('welcome').querySelector('p').textContent=mode==='assistant'?t('intro'):opts.placeholder;
 $('welcome').querySelector('.starters').hidden=mode!=='assistant';
 $('prompt').maxLength=mode==='assistant'?4000:mode==='document'?5000:3600;
 $('prompt').placeholder=mode==='assistant'?t('placeholder'):opts.placeholder;
 $('send-label').textContent=mode==='assistant'?t('send'):strings.run;
 if(mode!=='assistant'){
   const primary=reset?'':$('task-primary').value,secondary=reset?'':$('task-secondary').value;
   $('task-primary-label').textContent=opts.primaryLabel;$('task-secondary-label').textContent=opts.secondaryLabel;
   $('task-primary').replaceChildren(...Object.entries(opts.primary).map(([v,label])=>new Option(label,v)));
   $('task-secondary').replaceChildren(...Object.entries(opts.secondary).map(([v,label])=>new Option(label,v)));
   if(Object.hasOwn(opts.primary,primary))$('task-primary').value=primary;
   if(Object.hasOwn(opts.secondary,secondary))$('task-secondary').value=secondary;
   else if(mode==='translator')$('task-secondary').value='km';
 }
 sync();
}
function resetTask(){$('task-mode').value='assistant';renderTask();}
$('task-mode').addEventListener('change',()=>renderTask(true));
$('document-question').addEventListener('input',sync);
$('document-clear').addEventListener('click',()=>{
 if(!docMode()||working||!storage)return;
 $('prompt').value='';$('document-question').value='';resetDocumentRead();sync();$('prompt').focus();
});
$('task-primary').addEventListener('change',sync);$('task-secondary').addEventListener('change',sync);
const narrow=matchMedia('(max-width:700px)');
const collapse=v=>{$('workspace').dataset.collapsed=String(v);$('sidebar-toggle').setAttribute('aria-expanded',String(!v));};
collapse(narrow.matches);narrow.addEventListener('change',e=>collapse(e.matches));
$('sidebar-toggle').addEventListener('click',()=>collapse($('workspace').dataset.collapsed!=='true'));
const theme=v=>{root.dataset.theme=v;$('theme').setAttribute('aria-pressed',String(v==='dark'));};
theme(getPref('samith-theme')|| (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
$('theme').addEventListener('click',()=>{const v=root.dataset.theme==='dark'?'light':'dark';theme(v);setPref('samith-theme',v);});
function setNotice(key,error=false){noticeKey=key;noticeError=error;$('notice').textContent=key?t(key):'';$('notice').dataset.error=String(error);}
function error(key){setNotice(key==='unavailable'?'modelError':key||'error',true);}
function sync(){
 $('stop-chat').hidden=activeKind!=='chat';$('stop-chat').disabled=cancelling;
 $('stop-pull').hidden=activeKind!=='pull';$('stop-pull').disabled=cancelling;
 for(const id of ['assistant-nav','models-nav','setup','setup-models','installer-models','installer-dialog','open-models'])$(id).disabled=working;
 $('catalog').querySelectorAll('button').forEach(b=>b.disabled=working||loading||engine==='unavailable'||engine==='checking'||b.dataset.installed==='true');
 const questionMissing=asksQuestion()&&!questionValid();
 $('document-question-wrap').hidden=!asksQuestion();
 if($('document-question-wrap').hidden)$('document-question').value='';
 $('document-question').disabled=working||!storage;
 const excerpt=docText($('prompt').value),labels=taskLabels[lang].document;
 $('document-review').hidden=!docMode()||(!excerpt&&!readingDocument&&!$('document-question').value);
 $('document-count').textContent=[...excerpt].length+'/2500 '+labels.characters+' · '+(excerpt?excerpt.split('\n').length:0)+'/80 '+labels.lines;
 $('document-clear').textContent=labels.clear;$('document-clear').disabled=working||!storage;
 const invalidTask=chosenTask()&&(sameLanguages()||(docMode()?(!!$('prompt').value.trim()&&!docValid($('prompt').value))||questionMissing:[...$('prompt').value.trim()].length>3600));
 $('send').disabled=readingDocument||working||loading||!storage||!selectedModel||!$('prompt').value.trim()||!!invalidTask;
 for(const id of ['task-mode','task-primary','task-secondary'])$(id).disabled=working||!storage;
 $('document-file').disabled=working||!storage||readingDocument;
 $('task-hint').textContent=docMode()?(questionMissing?taskLabels[lang].document.questionInvalid:invalidTask?taskLabels[lang].document.invalid:taskLabels[lang].document.help):sameLanguages()?taskLabels[lang].same:invalidTask?taskLabels[lang].invalid:taskLabels[lang].help;
 $('task-hint').dataset.error=String(!!invalidTask);
 $('prompt').readOnly=working||!storage;
 for(const id of ['new','rename','delete','export','export-format','search-open']) $(id).disabled=working||!storage;
 $('messages').querySelectorAll('button').forEach(button=>button.disabled=working||!storage||(button.dataset.reuse==='true'&&hasDraft()));
 $('search-submit').disabled=working||!storage||!$('search-query').value.trim();
 $('knowledge-open').disabled=working||loading||readingDocument;
 $('model').disabled=working||loading||!modelList.length;$('refresh').disabled=working||loading;
 $('history').querySelectorAll('button').forEach(b=>b.disabled=working||!storage);
}
function setView(next){
 view=next;$('chat-panel').hidden=next!=='chat';$('models-panel').hidden=next!=='models';
 for(const [id,active] of [['assistant-nav',next==='chat'],['models-nav',next==='models']]){
   $(id).classList.toggle('selected',active);if(active)$(id).setAttribute('aria-current','page');else $(id).removeAttribute('aria-current');
 }
 if(narrow.matches) collapse(true);
}
$('assistant-nav').addEventListener('click',()=>setView('chat'));
$('models-nav').addEventListener('click',()=>{setView('models');if(!modelList.length&&!working)refreshModels();});
for(const id of ['setup','setup-models'])$(id).addEventListener('click',()=>$('setup-dialog').showModal());
$('close-setup').addEventListener('click',()=>$('setup-dialog').close());
function applyLanguage(){
 root.lang=lang;$('language').value=lang;
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 renderTask();$('search-query').placeholder=t('searchQuery');$('sidebar-toggle').setAttribute('aria-label',t('toggle'));$('theme').setAttribute('aria-label',t('theme'));$('close-setup').setAttribute('aria-label',t('close'));
 renderHistory();renderChat();renderModels();renderDownload();setNotice(noticeKey,noticeError);sync();
}
$('language').addEventListener('change',()=>{lang=$('language').value;setPref('samith-lang',lang);applyLanguage();});
function renderHistory(){
 const list=$('history');list.replaceChildren();
 for(const c of state.conversations){
   const button=document.createElement('button');button.type='button';button.className='chat-item';button.classList.toggle('selected',c.id===state.selectedId);button.textContent=c.title||t('untitled');button.title=button.textContent;
   button.addEventListener('click',async()=>{if(await change(()=>api.selectChat(c.id))){$('prompt').value='';resetTask();sync();setView('chat');}});list.append(button);
 }
}
function clearSearch(){
 $('search-results').replaceChildren();$('search-status').textContent='';$('search-status').dataset.error='false';
}
$('search-open').addEventListener('click',()=>{
 if(working||!storage)return;clearSearch();$('search-query').value='';$('search-dialog').showModal();sync();$('search-query').focus();
});
$('search-close').addEventListener('click',()=>$('search-dialog').close());
$('search-dialog').addEventListener('close',()=>{clearSearch();$('search-query').value='';sync();});
$('search-query').addEventListener('input',()=>{clearSearch();sync();});
$('search-form').addEventListener('submit',event=>{
 event.preventDefault();if(working||!storage||!$('search-dialog').open)return;clearSearch();
 let matches;
 try{matches=globalThis.SamithConversationExport.searchLocal(state.conversations,$('search-query').value);}
 catch{$('search-status').dataset.error='true';$('search-status').textContent=t('searchInvalid');return;}
 $('search-status').textContent=matches.length?t('searchResults')+': '+matches.length:t('noResults');
 for(const result of matches){
   const button=document.createElement('button');button.type='button';button.className='chat-item';button.textContent=result.title||t('untitled');
   button.addEventListener('click',async()=>{
     if(working||!storage)return;
     if(hasDraft()&&!window.confirm(t('searchDraft')))return;
     $('search-dialog').close();
     if(await change(()=>api.selectChat(result.id))){$('prompt').value='';resetTask();sync();setView('chat');}
   });
   $('search-results').append(button);
 }
});
function renderChat(){
 const current=chat(), messages=[...(current?.messages??[]),...(pendingPrompt?[{role:'user',content:pendingPrompt}]:[]),...(partialReply?[{role:'assistant',content:partialReply}]:[])];
 globalThis.SamithConversationExport.updateReportFormats($('export-format'),current?.messages??[]);
 $('chat-tools').hidden=!current;$('chat-title').textContent=current?.title||t('untitled');
 $('welcome').hidden=messages.length>0;$('messages').hidden=messages.length===0;$('messages').replaceChildren();
 for(const [index,message] of messages.entries()){
   const el=document.createElement('article');el.className='message';el.dataset.role=message.role;
   const label=document.createElement('strong'),body=document.createElement('p');
   label.textContent=t(message.role==='user'?'you':'reply');body.textContent=message.content;
   el.append(label,body);
   if(index<(current?.messages.length??0)){
     const evidence=globalThis.SamithConversationExport.evidenceDetails(document,current.messages,index,copy[lang]);
     if(evidence)el.append(evidence);
     const tools=document.createElement('div'),button=document.createElement('button');
     tools.className='message-tools';button.className='subtle';button.type='button';button.textContent=t('copy');button.disabled=working;
     button.addEventListener('click',async()=>{try{const result=await api.copyMessage(current.id,index);if(!result.ok)throw Error();button.textContent=t('copied');}catch{error('error');}});
     const reuse=document.createElement('button');reuse.type='button';reuse.className='subtle';reuse.dataset.reuse='true';reuse.textContent=t('reuse');reuse.disabled=working||hasDraft();
     reuse.addEventListener('click',()=>{
       if(working||!storage||hasDraft())return;
       resetTask();$('prompt').value=message.content;setNotice('reused');sync();$('prompt').focus();
     });
     tools.append(button,reuse);el.append(tools);
   }
   $('messages').append(el);
 }
 $('content').scrollTop=$('content').scrollHeight;
}
function renderModels(){
 $('engine-status').dataset.state=engine==='ready'?'ready':engine==='checking'?'checking':'error';
 $('engine-label').textContent=t(engine);
 const select=$('model');select.replaceChildren(new Option(t('selectModel'),''));
 for(const m of modelList)select.add(new Option(m.name,m.name));
 select.value=selectedModel;
 $('model-list').replaceChildren();
 for(const m of modelList){
   const row=document.createElement('div');row.className='model-row';
   const label=document.createElement('strong'),size=document.createElement('small'),button=document.createElement('button');
   label.textContent=m.name;size.textContent=(m.size/1024**3).toFixed(1)+' GB';button.className='secondary';button.textContent=t('select');button.type='button';button.disabled=working;
   button.addEventListener('click',()=>{if(working)return;selectedModel=m.name;renderModels();setView('chat');sync()});
   row.append(label,size,button);$('model-list').append(row);
 }
 $('model-note').textContent=engine==='empty'?t('noModels'):engine==='unavailable'?t('modelError'):'';
 renderCatalog();
 $('system-value').textContent=systemInfo?`${systemInfo.platform==='darwin'?'macOS':systemInfo.platform==='win32'?'Windows':systemInfo.platform} · ${systemInfo.arch} · ${systemInfo.ramGiB} ${t('ram')}`:'—';
}
function renderCatalog(){
 const list=$('catalog');list.replaceChildren();
 for(const item of catalog){
   const installed=modelList.some(m=>m.name===item.name),row=document.createElement('div'),label=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('small'),button=document.createElement('button');
   row.className='model-row catalog-row';name.textContent=item.name;meta.textContent=item.sizeLabel+' · '+item.license;label.append(name,meta);
   button.className='secondary';button.type='button';button.dataset.installed=String(installed);button.textContent=t(installed?'installed':'download');
   button.disabled=installed||working||loading||engine==='unavailable'||engine==='checking';
   button.addEventListener('click',()=>download(item.name));row.append(label,button);list.append(row);
 }
}
function renderDownload(){
 const show=!!downloadKey||activeKind==='pull';$('download-progress').hidden=!show;
 const info=downloadProgress,bar=$('progress-bar');
 $('download-status').textContent=t(downloadKey||'manifest');
 bar.hidden=activeKind!=='pull'||!info||info.stage!=='downloading'||!info.total||info.completed===null;
 if(!bar.hidden){const amount=Math.floor(100*info.completed/info.total);bar.value=amount;$('download-status').textContent=t('pulling')+' '+amount+'%';}
 sync();
}
async function download(name){
 if(working||loading)return;
 working=true;activeKind='pull';downloadKey='manifest';downloadProgress=null;cancelling=false;renderDownload();
 try{
   const result=await api.pull(name);
   if(result.ok){modelList=result.data;selectedModel=modelList.some(m=>m.name===name)?name:modelList[0]?.name??'';engine=modelList.length?'ready':'empty';downloadKey='downloadComplete';}
   else downloadKey=result.error==='cancelled'?'downloadCancelled':'downloadError';
 }catch{downloadKey='downloadError';}
 finally{working=false;activeKind='';downloadProgress=null;cancelling=false;renderModels();renderDownload();}
}
api.onPullProgress(info=>{
 if(activeKind!=='pull'||cancelling||!info)return;
 downloadProgress=info;downloadKey=info.stage==='downloading'?'pulling':info.stage;renderDownload();
});
api.onChatProgress(text=>{
 if(activeKind!=='chat'||cancelling||typeof text!=='string')return;
 partialReply=text;renderChat();
});
async function stop(kind){
 if(activeKind!==kind||cancelling)return;
 cancelling=true;sync();
 try{const result=await api.cancel(kind);if(!result.ok||!result.data){cancelling=false;sync();}}
 catch{cancelling=false;sync();}
}
$('stop-chat').addEventListener('click',()=>stop('chat'));
$('stop-pull').addEventListener('click',()=>stop('pull'));
for(const id of ['installer-models','installer-dialog'])$(id).addEventListener('click',async()=>{
 try{const result=await api.openInstaller();if(!result.ok)throw Error();}catch{downloadKey='installerError';renderDownload();$('setup-dialog').close();setView('models');}
});
$('open-models').addEventListener('click',()=>{$('setup-dialog').close();setView('models');refreshModels();});
let modelEvent=0;
async function refreshModels(){
 if(loading||working)return;loading=true;const sequence=++modelEvent;engine='checking';renderModels();sync();
 try{
   const result=await api.models();if(sequence!==modelEvent)return;
   modelList=result.ok?result.data:[];selectedModel=modelList.some(m=>m.name===selectedModel)?selectedModel:(modelList[0]?.name??'');engine=result.ok?(modelList.length?'ready':'empty'):'unavailable';
 }catch{modelList=[];selectedModel='';engine='unavailable';}
 finally{loading=false;renderModels();sync();}
}
$('refresh').addEventListener('click',refreshModels);
$('model').addEventListener('change',e=>{selectedModel=e.target.value;sync();});
async function change(operation){
 if(working||!storage)return false;working=true;sync();setNotice('');
 try{const result=await operation();if(!result.ok){error(result.error);return false;}state=result.data;renderHistory();renderChat();return true;}
 catch{error('error');return false;}finally{working=false;sync();}
}
$('new').addEventListener('click',async()=>{if(await change(()=>api.newChat())){$('prompt').value='';resetTask();setView('chat');$('prompt').focus();}});
$('export').addEventListener('click',async()=>{
 const current=chat();if(!current||working)return;
 working=true;sync();setNotice('');
 try{const result=await api.exportChat(current.id,$('export-format').value);if(!result.ok){error(result.error);return;}if(result.data)setNotice('exported');}
 catch{error('error');}finally{working=false;sync();}
});
$('rename').addEventListener('click',async()=>{
 const current=chat();if(!current)return;
 // In-window dialog rather than navigator prompt (which Electron may disable).
 const dialog=document.createElement('dialog'),label=document.createElement('label'),input=document.createElement('input'),buttons=document.createElement('div'),cancel=document.createElement('button'),save=document.createElement('button');
 label.textContent=t('renamePrompt');input.value=current.title||t('untitled');input.maxLength=100;label.append(input);cancel.textContent=t('close');save.textContent=t('rename');cancel.type=save.type='button';cancel.className='secondary';save.className='secondary';buttons.append(cancel,save);dialog.append(label,buttons);document.body.append(dialog);
 const close=()=>{dialog.close();dialog.remove()};cancel.addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close()});save.addEventListener('click',async()=>{const value=input.value.trim();if(!value)return;close();await change(()=>api.renameChat(current.id,value));});dialog.showModal();input.focus();input.select();
});
$('delete').addEventListener('click',async()=>{
 const current=chat();if(!current)return;
 if(window.confirm(t('deleteConfirm'))&&await change(()=>api.deleteChat(current.id))){$('prompt').value='';resetTask();sync();}
});
document.querySelectorAll('[data-starter]').forEach(b=>b.addEventListener('click',()=>{if(!working&&storage){resetTask();$('prompt').value=t(b.dataset.starter+'Prompt');sync();$('prompt').focus();}}));
$('prompt').addEventListener('input',()=>{if(docMode())resetDocumentRead();sync();});
$('document-file').addEventListener('change',async()=>{
 const files=Array.from($('document-file').files||[]);
 if(!files.length||!docMode()||working||!storage)return;
 const id=++documentReadId;readingDocument=true;$('prompt').value='';documentNotice(taskLabels[lang].document.reading);sync();
 try{
   const text=await globalThis.SamithOfficeText.readSelection(files,()=>id===documentReadId&&docMode());
   if(id!==documentReadId||!docMode()||!docValid(text))return;
   $('prompt').value=text;documentNotice(taskLabels[lang].document.loaded);
 }catch(error){
   if(id===documentReadId&&docMode()){const labels=taskLabels[lang].document;documentNotice(Object.hasOwn(labels,error?.code)?labels[error.code]:labels.fileError,true);}
 }finally{
   if(id===documentReadId){readingDocument=false;$('document-file').value='';sync();}
 }
});
$('composer').addEventListener('submit',async e=>{
 e.preventDefault();const prompt=$('prompt').value.trim(),model=selectedModel,task=chosenTask();
 if(readingDocument||working||loading||!storage||!prompt||!model)return;
 if(task&&(sameLanguages()||(docMode()?(!docValid(prompt)||(asksQuestion()&&!questionValid())):[...prompt].length>3600)))return;
 working=true;sync();setNotice('working');
 try{
   if(!chat()||(task&&chat().messages.length)){const created=await api.newChat();if(!created.ok){error(created.error);return;}state=created.data;renderHistory();}
   pendingPrompt=prompt;partialReply='';activeKind='chat';cancelling=false;renderChat();sync();
   const result=await api.send(state.selectedId,model,prompt,task);
   if(!result.ok){error(result.error);return;}
   state=result.data;$('prompt').value='';$('document-question').value='';resetDocumentRead();setNotice('');
 }catch{error('error');}
 finally{working=false;activeKind='';pendingPrompt='';partialReply='';cancelling=false;renderHistory();renderChat();sync();$('prompt').focus();}
});
const resultData=async pending=>{
 const result=await pending;if(!result?.ok)throw Object.assign(Error('Knowledge request failed'),{code:result?.error});return result.data;
};
globalThis.SamithKnowledgeLibrary.mount({
 platform:'desktop',indexEnabled:true,semanticEnabled:true,canOpen:()=>!working&&!loading&&!readingDocument,
 readDraft:()=>docMode()&&!readingDocument&&docValid($('prompt').value)?docText($('prompt').value):null,
 useDraft:(body,confirmation,compare=false,question=null,action=null)=>{
   if(working||loading||!storage||readingDocument||!docValid(body))return false;
   if(hasDraft()&&!window.confirm(confirmation))return false;
   $('task-mode').value='document';renderTask(true);if(question!==null)$('task-primary').value='ask';else if(action==='summarize'||action==='report')$('task-primary').value=action;else if(compare)$('task-primary').value='compare';$('document-question').value=question??'';$('prompt').value=body;
   documentNotice(taskLabels[lang].document.loaded);sync();setView('chat');return true;
 },focusDraft:()=>$('prompt').focus(),
 transport:{
  list:q=>resultData(api.knowledgeList(q)),show:id=>resultData(api.knowledgeShow(id)),
  selection:picks=>resultData(api.knowledgeSelection(picks)),
  exportEvidence:(picks,format,question)=>resultData(api.knowledgeExport(picks,format,question)),
  semantic:q=>resultData(api.knowledgeSemantic(q)),
  indexState:()=>resultData(api.knowledgeIndexState()),
  indexBuild:(id,revision)=>resultData(api.knowledgeIndexBuild(id,revision)),
  indexRemove:(id,revision)=>resultData(api.knowledgeIndexRemove(id,revision)),
  indexSearch:q=>resultData(api.knowledgeIndexSearch(q)),
  create:(title,body)=>resultData(api.knowledgeCreate(title,body)),
  update:(id,revision,title,body)=>resultData(api.knowledgeUpdate(id,revision,title,body)),
  remove:(id,revision)=>resultData(api.knowledgeDelete(id,revision))
 }
});
(async()=>{
 applyLanguage();
 try{const result=await api.state();if(result.ok){state=result.data;renderHistory();renderChat();}else{storage=false;error('storage');}const sys=await api.system();if(sys.ok)systemInfo=sys.data;const available=await api.catalog();if(available.ok)catalog=available.data;}
 catch{storage=false;error('storage');}
 sync();await refreshModels();
})();
})();
