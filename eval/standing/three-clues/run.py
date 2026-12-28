# the rule of PREREG.md.  python3 -I run.py <CorefUD data folder>
import sys,re,glob,collections,itertools,random
ROLES={"nsubj","obj","iobj","obl"}; docs=[]; T=None; S=[]
def flush():
    global S
    if not S or T is None: S=[]; return
    ix={f[0]:i for i,f in enumerate(S)}; op=collections.defaultdict(list); sp=[]
    for i,f in enumerate(S):
        e=next((a[7:] for a in f[9].split("|") if a.startswith("Entity=")),None)
        if not e: continue
        for m in re.finditer(r"\(([^()]*)\)|\(([^()]*)|([^()]+)\)",e):
            full,o,c=m.groups(); q=(full if full is not None else o if o is not None else c).split("-",8); k=q[0]
            if c is not None:
                if op[k]: a,q=op[k].pop(); sp.append((a,i,k,q))
            elif full is not None: sp.append((i,i,k,q))
            else: op[k].append((i,q))
    for a,b,k,q in sp:
        r=T.setdefault(k,dict(page=collections.Counter(),kind=collections.Counter(),names=set(),slots=set()))
        if len(q)>8 and q[8]: r["page"][q[8]]+=1
        if len(q)>1: r["kind"][q[1]]+=1
        for j in range(a,b+1):
            h=ix.get(S[j][6])
            if "." in S[j][0] or (h is not None and a<=h<=b): continue
            if S[j][3]=="PROPN":
                n=" ".join(f[2].casefold() for f in S[a:b+1] if f[3] not in("DET","PUNCT","PART"))
                if n: r["names"].add(n)
            rel=S[j][7]
            if rel.split(":")[0] in ROLES and h is not None and S[h][3]=="VERB": r["slots"].add(S[h][2]+"@"+rel)
            break
    S=[]
for p in sorted(glob.glob(sys.argv[1]+"/CorefUD_English-GUM/*.conllu")):
    for l in open(p,encoding="utf8"):
        if l.startswith("# newdoc"): flush(); T={}; docs.append((l.split("=")[1].strip(),T))
        elif l[0]=="\n": flush()
        elif l[0]!="#":
            f=l.rstrip("\n").split("\t")
            if "-" not in f[0]: S.append(f)
    flush(); T=None
top=lambda c:min(c,key=lambda k:(-c[k],k)) if c else None
L=[[dict(d=d,page=top(r["page"]),kind=top(r["kind"]),names=r["names"],slots=r["slots"]) for r in E.values() if r["page"]] for d,E in docs]
true=collections.Counter(); P=[]
for A,B in itertools.combinations(L,2):
    for a in A:
        for b in B: true[a["page"]]+=a["page"]==b["page"]
    pr=[(a,b) for a in A for b in B if a["names"]&b["names"]]; ca=collections.Counter(id(a) for a,_ in pr); cb=collections.Counter(id(b) for _,b in pr)
    P+=[(a,b,ca[id(a)]>1 or cb[id(b)]>1,a["kind"]!=b["kind"]) for a,b in pr]
true=+true; tot=sum(true.values())
def show(n,C):
    ok=[(a,b) for a,b in C if a["page"]==b["page"]]; g=collections.defaultdict(list)
    for a,b in C: g[min(a["page"],b["page"]) if a["page"]!=b["page"] else a["page"]].append(a["page"]==b["page"])
    f=collections.Counter(a["page"] for a,_ in ok); eq=sum(sum(v)/len(v) for v in g.values())/max(1,len(g))
    print(f"{n}: right {len(ok)}/{len(C)} = {len(ok)/max(1,len(C)):.1%}, by page {eq:.1%} | found {len(ok)/tot:.1%}, by page {sum(f[k]/true[k] for k in true)/len(true):.1%}"); return len(ok)/max(1,len(C)),eq
print("documents",len(L),"linked things",sum(map(len,L)),"with a name",sum(bool(x["names"]) for E in L for x in E),"with a slot",sum(bool(x["slots"]) for E in L for x in E),"| true pairs",tot,"of",len(true),"pages")
nb=[(a,b) for a,b,r,k in P if not r and not k]; sup=lambda a,b:bool(a["slots"]&b["slots"])
show("name",[(a,b) for a,b,_,_ in P]); show("name, no rival",[(a,b) for a,b,r,_ in P if not r]); show("name, kind agrees",[(a,b) for a,b,_,k in P if not k]); show("name+block",nb)
show("name+support",[(a,b) for a,b,_,_ in P if sup(a,b)]); show("all three",[(a,b) for a,b in nb if sup(a,b)])
R=random.Random(20261228); byd={E[0]["d"]:E for E in L if E}; acc=[]
for _ in range(20):
    C=[(a,b) for a,b in nb if sup(a,R.choice(byd[b["d"]]))]; acc.append((sum(a["page"]==b["page"] for a,b in C),len(C)))
print("control: right",sum(x for x,_ in acc),"/",sum(n for _,n in acc),f"= {sum(x for x,_ in acc)/max(1,sum(n for _,n in acc)):.1%}")
W=collections.Counter((tuple(sorted((a["page"],b["page"]))),tuple(sorted(a["names"]&b["names"]))[0]) for a,b in nb if a["page"]!=b["page"])
print("wrong calls of name+block:",sum(W.values()),"of",len(W),"kinds"); [print("  ",n,x[1],"|",*x[0]) for x,n in W.most_common(40)]
