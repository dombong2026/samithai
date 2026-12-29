const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Node {
 constructor(tag,value=''){this.tag=tag;this.value=value;this.children=[]}
 append(...xs){this.children.push(...xs)}
 set textContent(x){this.value=x;this.children=[]}
 get textContent(){return this.value+this.children.map(n=>n.textContent).join('')}
 query(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.query(tag)])}
}
const src=fs.readFileSync('public/assets/ai-v2.js','utf8');
const snippet=src.slice(src.indexOf('    function inlineText('),src.indexOf('    function iconAction('));
const context=vm.createContext({document:{createElement:t=>new Node(t),createTextNode:t=>new Node('#text',t)}});
vm.runInContext(snippet,context);
function render(value,formatted=true,pending=false){const n=new Node('article');context.appendMessageBody(n,value,formatted,pending);return n}
let n=render('## **Heading**\n\n1. **Create a server:**\n   - Nested action\n\n> Quoted\n\n---\n\n```js\nconst literal = "**stars**";\n```\n\n<script>alert(1)</script>\n\n| Item | Cost |\n| --- | --- |\n| Tea | 2 |');
assert.equal(n.query('h3')[0].textContent,'Heading');
assert.equal(n.query('ol')[0].query('ul')[0].query('li')[0].textContent,'Nested action');
assert.equal(n.query('strong')[1].textContent,'Create a server:');
assert.equal(n.query('code')[0].textContent,'const literal = "**stars**";');
assert.equal(n.query('script').length,0);assert(n.textContent.includes('<script>alert(1)</script>'));
assert.equal(n.query('td').length,2);assert.equal(n.query('th').length,2);
for(const fragment of ['**','**Head','**Heading*','**Heading**']){n=render('1. '+fragment,true,true);assert(!n.textContent.includes('*'),fragment)}
assert.equal(render('literal \\*star\\*').textContent,'literal *star*');
assert.equal(render('## ***Strong heading***').query('h3')[0].textContent,'Strong heading');
assert.equal(render('## C#').query('h3')[0].textContent,'C#');
assert.equal(render('a_b_c and 2 * 3').textContent,'a_b_c and 2 * 3');
assert.equal(render('**Evidence**\n[ L1 ]',false).textContent,'**Evidence**\n[ L1 ]');
console.log('PASS: formatter assertions for complete/incomplete markdown, XSS literal, evidence, code, nested lists, quotes, tables and escaped punctuation');
