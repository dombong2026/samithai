'use strict';
const {LocalError}=require('./local-ollama.cjs');
const {compileDocument}=require('./document-prompt.cjs');
const MAX_INPUT=3600;
const OPTIONS={
  "writer": {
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
};
const ACTIONS={
  "writer": {
    "draft": "Draft a polished original text using the user's brief.",
    "rewrite": "Rewrite the supplied text while preserving its meaning.",
    "summarize": "Summarize the supplied text without adding facts.",
    "outline": "Create a useful outline for the supplied topic or text."
  },
  "developer": {
    "explain": "Explain the supplied code or programming concept.",
    "review": "Review the supplied code for correctness, security and maintainability.",
    "debug": "Diagnose the described issue and suggest a fix and tests.",
    "implement": "Propose an implementation and relevant tests for the requested feature."
  }
};
function compileTask(input,task){
    if(typeof input!=='string'||!input.trim()||[...input].length>4000)throw new LocalError('invalid');
    input=input.trim();
    if(task===undefined||task===null)return input;
    if(typeof task!=='object'||Array.isArray(task)||![3,4].includes(Object.keys(task).length)||
        !['kind','primary','secondary'].every(key=>Object.hasOwn(task,key)&&typeof task[key]==='string')||
        [...input].length>MAX_INPUT)throw new LocalError('invalid');
    const {kind,primary,secondary}=task;
    const isQuestion=kind==='document'&&primary==='ask';
    if(isQuestion?(Object.keys(task).length!==4||!Object.hasOwn(task,'question')||typeof task.question!=='string'):Object.keys(task).length!==3)throw new LocalError('invalid');
    if(kind==='document')return compileDocument(input,primary,secondary,isQuestion?task.question:null);
    if(!Object.hasOwn(OPTIONS,kind))throw new LocalError('invalid');
    const options=OPTIONS[kind];
    if(!Object.hasOwn(options.primary,primary)||!Object.hasOwn(options.secondary,secondary)||
        (kind==='translator'&&primary===secondary))throw new LocalError('invalid');
    const first=options.primary[primary],second=options.secondary[secondary];
    const instruction=kind==='writer'
        ? ACTIONS[kind][primary]+' Tone: '+second+'. Return the requested writing; do not invent facts.'
        : kind==='developer'
        ? ACTIONS[kind][primary]+' Language: '+second+'. Return explanation and code as text only; do not claim to run commands or tests.'
        : (primary==='auto'?'Detect the source language and translate to '+second:'Translate from '+first+' to '+second)+'. Preserve meaning, names and formatting. Return only the translation.';
    return instruction+'\n\nUser input:\n'+input;
}
module.exports={compileTask,MAX_INPUT};
