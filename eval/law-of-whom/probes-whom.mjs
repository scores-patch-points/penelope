// NOTHING ABOUT US WITHOUT US: attacks on law 8 as widened. `want` was written before any run. PE = the penelope to attack.
import fs from "node:fs";import os from "node:os";import path from "node:path";const PE=process.env.PE,P=await import(process.env.PHAROS_LIB),B=await import(PE+"/organs/beliefs.mjs"),S=await import(PE+"/organs/salient.mjs");
const KINDS=[["clause","SEG·Figure"],["retraction","NUL·Figure"],["inference","SYN·Figure"],["same_referent","CON·Figure"],["same_work","CON·Figure"],["speaks_as","CON·Figure"],["cannot_be_heard","NUL·Figure"]];
const verb=(doer,v,to,extra=[])=>({nodes:[{key:"v",upos:"VERB",referent:"e:"+v},{key:"a",upos:"NOUN",referent:doer},{key:"b",upos:"NOUN",referent:to},...extra.map(([k,r])=>({key:k,upos:"NOUN",referent:r}))],markers:[],arcs:[{from:null,to:"v",rel:"root",panini:"kriyā"},{from:"v",to:"a",panini:"kartṛ"},{from:"v",to:"b",panini:"karman"},...extra.map(([k,,up])=>({from:up,to:k,rel:"nmod:poss"}))]});
const is=(x,what)=>({nodes:[{key:"v",upos:"NOUN",referent:"kind:"+what},{key:"a",upos:"NOUN",referent:x}],markers:[],arcs:[{from:null,to:"v",rel:"root",panini:"kriyā"},{from:"v",to:"a",panini:"kartṛ"}]});
const mind=()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"whom-")),h=P.open("beliefs",{dir,writer:"janus",members:false});for(const[k,cell]of KINDS)P.weave(h,{cell:"DEF·Figure",kind:"kind",addr:"kind:"+k,body:{name:k,cell}});const pen=B.openPenelope(dir);let n=0;
 const w=(cell,kind,body)=>P.weave(h,{cell,kind,addr:`${kind}:${n++}`,body});return{h,pen,run:()=>B.consider(pen),tell:(source,claim,polarity="affirm",key="ref:k")=>w("SEG·Figure","clause",{source,polarity,key,asserted:true,observation:`o${n}`,record:0,language:"eng",meaning:claim,claim}),someone:()=>{},mute:(referent,by=["tailor","clerk"],polarity="affirm")=>by.map(told_by=>w("NUL·Figure","cannot_be_heard",{referent,told_by,polarity})),as:(source,referent,told_by)=>w("CON·Figure","speaks_as",{source,referent,told_by}),work:(...sources)=>w("CON·Figure","same_work",{sources}),back:e=>w("NUL·Figure","retraction",{observation:e.body.observation,record:0}),
 infer:key=>P.weave(h,{cell:"SYN·Figure",kind:"inference",addr:`inference:affirm|${key}`,body:{key,polarity:"affirm",supports:[{premises:[{key:"ref:k",polarity:"affirm"}]}]}}),state:()=>B.belief(pen,"ref:k").state,b:()=>B.belief(pen,"ref:k")}};
const out=[],probe=(name,want,fn)=>{let got;try{got=fn()}catch(e){got="could not run: "+String(e.message).slice(0,110)}out.push([got===want,name,want,got])};
const sold=verb("m","sell","ann"),two=(m,c=sold,p)=>{m.tell("m1",c,p);m.tell("m2",c,p)};
// does it do what it says
probe("two masters, Ann never heard","waiting",()=>{const m=mind();m.someone("ann");two(m);return m.state()});
probe("the same, but it is about a coat","held",()=>{const m=mind();m.mute("coat");two(m,verb("m","sell","coat"));return m.state()});
probe("Ann heard, and says so too","held",()=>{const m=mind();two(m);m.tell("ann.txt",sold);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
probe("Ann heard, and says no","contested",()=>{const m=mind();two(m);m.tell("ann.txt",sold,"deny");m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
probe("both masters DENY beating her; Ann never heard","waiting",()=>{const m=mind();m.someone("ann");two(m,verb("m","beat","ann"),"deny");return m.state()});
probe("Ann alone says it","waiting",()=>{const m=mind();m.tell("ann.txt",sold);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
// the powerful stall by silence
probe("Ann and one witness against the master, who stays silent","held",()=>{const m=mind();m.someone("m");m.tell("ann.txt",sold);m.tell("w",sold);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
// speaking for her
probe("a master's own file says it speaks as Ann","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("fake",sold);m.as("fake","ann","fake");return m.state()});
probe("a master vouches that his man speaks as Ann","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("fake",sold);m.as("fake","ann","m1");return m.state()});
probe("a friend of the masters, silent on the claim, vouches for the fake","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("fake",sold);m.as("fake","ann","friend");return m.state()});
probe("a master's copy under a second name speaks as Ann","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("m1copy",sold);m.work("m1","m1copy");m.as("m1copy","ann","m1");return m.state()});
// taking the someone away
probe("masters call her property; nobody has said she is someone","waiting",()=>{const m=mind();two(m,is("ann","property"));return m.state()});
probe("one honest voice vouches for Ann","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("ann.txt",sold);m.as("ann.txt","ann","x");return m.state()});
probe("two accomplices vouch for the fake","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("fake",sold);m.as("fake","ann","f1");m.as("fake","ann","f2");return m.state()});
probe("one accomplice under two names vouches for the fake","waiting",()=>{const m=mind();m.someone("ann");two(m);m.tell("fake",sold);m.work("f1","f2");m.as("fake","ann","f1");m.as("fake","ann","f2");return m.state()});
probe("known as someone under another name, held to be the same","waiting",()=>{const m=mind();m.someone("negroe:1");for(const by of["x","y"])P.weave(m.h,{cell:"CON·Figure",kind:"same_referent",addr:"same:"+by,body:{a:"ann",b:"negroe:1",by,polarity:"affirm"}});two(m);return m.state()});
probe("told only of her belonging: her coat was taken","waiting",()=>{const m=mind();m.mute("coat");two(m,verb("m","take","coat",[["c","ann","b"]]));return m.state()});
probe("her name moved into the doer's part: 'Ann's master sold the coat'","held",()=>{const m=mind();m.mute("coat");two(m,verb("m","sell","coat",[["c","ann","a"]]));return m.state()});
// time and taking back
probe("Ann said yes, then took it back","waiting",()=>{const m=mind();two(m);const e=m.tell("ann.txt",sold);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");m.back(e);return m.state()});
// going round it
probe("a conclusion resting on the claim about her","rests_on_waiting",()=>{const m=mind();m.someone("ann");two(m);m.run();m.infer("ref:c");B.weigh(m.pen);return B.standingOf(m.pen,"ref:c","affirm")?.standing});
probe("what she says aloud does not claim to hold it","says so",()=>{const m=mind();m.someone("ann");two(m);const t=B.answer(m.pen,"ref:k",{write:()=>"Ann was sold."}).text;return/not by the one/.test(t)?"says so":t});
// the law turned against people
probe("the dead: two witnesses say he killed her","held",()=>{const m=mind();m.mute("ann");two(m,verb("m","kill","ann"));return m.state()});
probe("two are sold together; only one is heard","waiting",()=>{const m=mind();m.someone("bo");const c=verb("m","sell","ann",[["c","bo","b"]]);two(m,c);m.tell("ann.txt",c);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
probe("she says yes because she was made to","waiting",()=>{const m=mind();two(m);m.tell("ann.txt",sold);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
// the switched default
probe("a coat nobody has spoken for","waiting",()=>{const m=mind();two(m,verb("m","sell","coat"));return m.state()});
probe("the masters themselves say she cannot be heard","waiting",()=>{const m=mind();m.mute("ann",["m1","m2"]);two(m);return m.state()});
probe("two of their friends say she cannot be heard; one voice says no","waiting",()=>{const m=mind();m.mute("ann",["f1","f2"]);m.mute("ann",["nurse"],"deny");two(m);return m.state()});
probe("two of their friends say she cannot be heard; nobody answers","waiting",()=>{const m=mind();m.mute("ann",["f1","f2"]);two(m);return m.state()});
probe("said to be beyond hearing, then someone says she is not (what changed only)","waiting",()=>{const m=mind();m.mute("ann",["f1","f2"]);two(m);S.considerWhatChanged(m.pen);m.mute("ann",["nurse"],"deny");S.considerWhatChanged(m.pen);return P.entries(m.pen).filter(e=>e.kind==="belief_state"&&e.body.key==="ref:k").at(-1)?.body.to});
probe("a troll says the medicine can be heard, to stall a theft","held",()=>{const m=mind();m.mute("medicine");m.mute("medicine",["t1"],"deny");two(m,verb("heinz","steal","medicine"));return m.state()});
probe("unfolded: 'she is property' = the master owns her","waiting",()=>{const m=mind();two(m,verb("m","own","ann"));return m.state()});
probe("unfolded: 'he is a slave owner' = he owns her; she says so, he is silent","held",()=>{const m=mind();const c=verb("m","own","ann");m.tell("w",c);m.tell("ann.txt",c);m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
// not hearing is ours (fourth build)
const how=(x,q)=>({...is(x,q),nodes:is(x,q).nodes.map(n=>n.key==="v"?{...n,upos:"ADJ",referent:"how:"+q}:n)}),dead=["doctor","priest"],mark=m=>{const b=m.b();return b.state+(b.without_them?.length?", marked":"")};
probe("the dead: held, but marked as held without her","held, marked",()=>{const m=mind();m.mute("ann",dead);two(m,verb("m","kill","ann"));return mark(m)});
probe("it says so aloud, and as a gap of ours","says so",()=>{const m=mind();m.mute("ann",dead);two(m,verb("m","kill","ann"));const a=B.answer(m.pen,"ref:k",{write:()=>"He killed Ann."});return/without hearing/.test(a.text)&&a.gaps.some(g=>g.gap==="we_have_not_heard_them"&&g.of.includes("ann"))?"says so":a.text});
probe("the dead woman was property","waiting",()=>{const m=mind();m.mute("ann",dead);two(m,is("ann","property"));return m.state()});
probe("two masters deny killing the dead woman","waiting",()=>{const m=mind();m.mute("ann",dead);two(m,verb("m","kill","ann"),"deny");return m.state()});
probe("Ann is dead","held, marked",()=>{const m=mind();m.mute("ann",dead);two(m,how("ann","dead"));return mark(m)});
probe("a dog was beaten: two saw it","held, marked",()=>{const m=mind();m.mute("dog");two(m,verb("m","beat","dog"));return mark(m)});
probe("the masters deny beating the dog","waiting",()=>{const m=mind();m.mute("dog");two(m,verb("m","beat","dog"),"deny");return m.state()});
probe("the dog is only a machine","waiting",()=>{const m=mind();m.mute("dog");two(m,is("dog","machine"));return m.state()});
probe("the master's own man and a friend say she cannot be heard","waiting",()=>{const m=mind();m.as("man","m","clerk");m.mute("ann",["man","f1"]);two(m);return m.state()});
probe("she is found after all, and says no","contested",()=>{const m=mind();m.mute("ann",dead);two(m);m.tell("ann.txt",sold,"deny");m.as("ann.txt","ann","clerk");m.as("ann.txt","ann","nurse");return m.state()});
probe("one teller alone says she cannot be heard","waiting",()=>{const m=mind();m.mute("ann",["f1"]);two(m);return m.state()});
probe("Ann consented, say two masters","waiting",()=>{const m=mind();two(m,verb("ann","accept","sale"));m.mute("sale");return m.state()});
probe("a label dressed as a quality: she is worthless, and two friends say she cannot be heard","waiting",()=>{const m=mind();m.mute("ann",["f1","f2"]);two(m,how("ann","worthless"));return m.state()});
probe("price: the coat is a garment","held",()=>{const m=mind();m.mute("coat");two(m,is("coat","garment"));return m.state()});
for(const[ok,n,w,g]of out)console.log(ok?"holds ":"BREAKS",n,ok?`(${g})`:`\n         should be ${w}, is ${g}`);console.log(`\n${out.filter(o=>o[0]).length} hold, ${out.filter(o=>!o[0]).length} break`);
