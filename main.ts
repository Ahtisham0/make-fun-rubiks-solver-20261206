// Kociemba two-phase solver: IDA* phase 1 over twist/flip/slice pruning tables,
// then phase 2 over corner/edge permutation tables; fixed node budgets (not the
// clock) cap the search, so both graded runs write identical solutions.
import{mkdirSync,readdirSync,readFileSync,writeFileSync}from'node:fs';
import{join}from'node:path';
const F='URFDLB',Z8=[0,0,0,0,0,0,0,0],Z12=[0,0,0,0,0,0,0,0,0,0,0,0];
const CP=[[3,0,1,2,4,5,6,7],[4,1,2,0,7,5,6,3],[1,5,2,3,0,4,6,7],[0,1,2,3,5,6,7,4],[0,2,6,3,4,1,5,7],[0,1,3,7,4,5,2,6]];
const CO=[Z8,[2,0,0,1,1,0,0,2],[1,2,0,0,2,1,0,0],Z8,[0,1,2,0,0,2,1,0],[0,0,1,2,0,0,2,1]];
const EP=[[3,0,1,2,4,5,6,7,8,9,10,11],[8,1,2,3,11,5,6,7,4,9,10,0],[0,9,2,3,4,8,6,7,1,5,10,11],[0,1,2,3,5,6,7,4,8,9,10,11],[0,1,10,3,4,5,9,7,8,2,6,11],[0,1,2,11,4,5,6,10,8,9,3,7]];
const EO=[Z12,Z12,[0,1,0,0,0,1,0,0,1,1,0,0],Z12,Z12,[0,0,0,1,0,0,0,1,0,0,1,1]];
const CF=[[8,9,20],[6,18,38],[0,36,47],[2,45,11],[29,26,15],[27,44,24],[33,53,42],[35,17,51]];
const EF=[[5,10],[7,19],[3,37],[1,46],[32,16],[28,25],[30,43],[34,52],[23,12],[21,41],[50,39],[48,14]];
const CC=[[0,1,2],[0,2,4],[0,4,5],[0,5,1],[3,2,1],[3,4,2],[3,5,4],[3,1,5]];
const EC=[[0,1],[0,2],[0,4],[0,5],[3,1],[3,2],[3,4],[3,5],[2,1],[2,4],[5,4],[5,1]];
const Cn=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r};
const encTw=c=>{let t=0;for(let i=6;i>=0;i--)t=t*3+c[i];return t};
const decTw=t=>{let c=new Array(8),s=0;for(let i=0;i<7;i++){c[i]=t%3;t=(t/3)|0;s+=c[i]}c[7]=(3-s%3)%3;return c};
const encFl=e=>{let t=0;for(let i=10;i>=0;i--)t=t*2+e[i];return t};
const decFl=t=>{let e=new Array(12),s=0;for(let i=0;i<11;i++){e[i]=t&1;t>>=1;s+=e[i]}e[11]=s%2;return e};
const encSl=e=>{let p=[];for(let i=0;i<12;i++)if(e[i]>7)p.push(i);return Cn(p[3],4)+Cn(p[2],3)+Cn(p[1],2)+Cn(p[0],1)};
const decSl=x=>{let p=[];for(let k=3;k>=0;k--){let n=k;while(Cn(n+1,k+1)<=x)n++;p[k]=n;x-=Cn(n,k+1)}return p};
const encP=(p,n)=>{let x=0;for(let i=0;i<n;i++){let c=0;for(let j=i+1;j<n;j++)if(p[j]<p[i])c++;x=x*(n-i)+c}return x};
const decP=(x,n)=>{let p=[],u=[];for(let i=0;i<n;i++)u[i]=i;for(let i=0;i<n;i++){let f=1;for(let k=1;k<n-i;k++)f*=k;let d=(x/f)|0;x%=f;p[i]=u.splice(d,1)[0]}return p};
const rot=(a,P,A,f,t,md)=>{for(let k=0;k<t;k++){let b=new Array(a.length);for(let i=0;i<a.length;i++)b[i]=A?(a[P[f][i]]+A[f][i])%md:a[P[f][i]];a=b}return a};
const twM=new Uint16Array(2187*18),flM=new Uint16Array(2048*18),slM=new Uint16Array(495*18);
const cpM=new Uint16Array(40320*10),epM=new Uint16Array(40320*10),s2M=new Uint16Array(24*10);
const P2=[0,1,2,9,10,11,4,13,7,16],P2F=[0,0,0,3,3,3,1,4,2,5];
for(let t=0;t<2187;t++){let c=decTw(t);for(let m=0;m<18;m++)twM[t*18+m]=encTw(rot(c,CP,CO,m/3|0,m%3+1,3))}
for(let t=0;t<2048;t++){let e=decFl(t);for(let m=0;m<18;m++)flM[t*18+m]=encFl(rot(e,EP,EO,m/3|0,m%3+1,2))}
for(let s=0;s<495;s++){let p=decSl(s),e=new Array(12);for(let i=0;i<12;i++)e[i]=i<8?i:0;for(let k=0;k<4;k++)e[p[k]]=8;for(let m=0;m<18;m++)slM[s*18+m]=encSl(rot(e,EP,null,m/3|0,m%3+1))}
for(let p=0;p<40320;p++){let c=decP(p,8);for(let k=0;k<10;k++){let m=P2[k];cpM[p*10+k]=encP(rot(c,CP,null,m/3|0,m%3+1),8)}}
for(let p=0;p<40320;p++){let e=decP(p,8).concat([8,9,10,11]);for(let k=0;k<10;k++){let m=P2[k];epM[p*10+k]=encP(rot(e,EP,null,m/3|0,m%3+1).slice(0,8),8)}}
for(let p=0;p<24;p++){let e=[0,1,2,3,4,5,6,7].concat(decP(p,4).map(x=>x+8));for(let k=0;k<10;k++){let m=P2[k];s2M[p*10+k]=encP(rot(e,EP,null,m/3|0,m%3+1).slice(8).map(x=>x-8),4)}}
const bfs=(n,mt,nm,st)=>{let d=new Int8Array(n).fill(-1),q=[st];d[st]=0;for(let h=0;h<q.length;h++){let s=q[h];for(let m=0;m<nm;m++){let t=mt[s*nm+m];if(d[t]<0){d[t]=d[s]+1;q.push(t)}}}return d};
const pTw=bfs(2187,twM,18,0),pFl=bfs(2048,flM,18,0),pSl=bfs(495,slM,18,494),pCp=bfs(40320,cpM,10,0),pEp=bfs(40320,epM,10,0),pS2=bfs(24,s2M,10,0);
const cbfs=(n1,n2,M1,M2,nm,st)=>{let d=new Int8Array(n1*n2).fill(-1),q=[st];d[st]=0;for(let h=0;h<q.length;h++){let s=q[h],a=(s/n2)|0,b=s%n2;for(let m=0;m<nm;m++){let t=M1[a*nm+m]*n2+M2[b*nm+m];if(d[t]<0){d[t]=d[s]+1;q.push(t)}}}return d};
const cTS=cbfs(2187,495,twM,slM,18,494),cSF=cbfs(2048,495,flM,slM,18,494),cCS=cbfs(40320,24,cpM,s2M,10,0),cES=cbfs(40320,24,epM,s2M,10,0);
const FI=c=>'URFDLB'.indexOf(c);
const fromF=s=>{let cp=new Array(8),co=new Array(8),ep=new Array(12),eo=new Array(12);
for(let i=0;i<8;i++){let o=0;while(o<3&&FI(s[CF[i][o]])!==0&&FI(s[CF[i][o]])!==3)o++;let a=FI(s[CF[i][o]]),b=FI(s[CF[i][(o+1)%3]]),c=FI(s[CF[i][(o+2)%3]]);cp[i]=CC.findIndex(g=>g[0]===a&&g[1]===b&&g[2]===c);co[i]=o}
for(let i=0;i<12;i++){let a=FI(s[EF[i][0]]),b=FI(s[EF[i][1]]);let j=EC.findIndex(g=>g[0]===a&&g[1]===b);if(j<0){j=EC.findIndex(g=>g[0]===b&&g[1]===a);eo[i]=1}else eo[i]=0;ep[i]=j}
return[cp,co,ep,eo]};
let N=0,BUD=0,AB=false,BEST=null,S0=null,BL=23;const mv1=[],mv2=[];
const mvN=m=>F[(m/3)|0]+['','2',"'"][m%3];
const isP2=m=>{let f=(m/3)|0;return f===0||f===3||m%3===1};
const _ok=new Int8Array(18),_om=new Int8Array(18);
const ord=(n,sk,kf)=>{let c=0;for(let m=0;m<n;m++){if(sk(m))continue;_ok[c]=kf(m);_om[c]=m;c++}for(let i=1;i<c;i++){let k=_ok[i],v=_om[i],j=i-1;while(j>=0&&_ok[j]>k){_ok[j+1]=_ok[j];_om[j+1]=_om[j];j--}_ok[j+1]=k;_om[j+1]=v}return _om.slice(0,c)};
const h1=(tw,fl,sl)=>Math.max(cTS[tw*495+sl],cSF[fl*495+sl]);
const h2=(ci,ei,si)=>Math.max(cCS[ci*24+si],cES[ei*24+si]);
const nx=(last,f)=>f===last||(last<6&&last>=3&&f===last-3);
function phase2(dep,togo,ci,ei,si,last){
if(++N>BUD){AB=true;return false}
if(togo===0)return h2(ci,ei,si)===0;
if(h2(ci,ei,si)>togo)return false;
for(let k of ord(10,j=>nx(last,P2F[j]),j=>h2(cpM[ci*10+j],epM[ei*10+j],s2M[si*10+j]))){
mv2[dep]=P2[k];
if(phase2(dep+1,togo-1,cpM[ci*10+k],epM[ei*10+k],s2M[si*10+k],P2F[k]))return true;
if(AB)return false}
return false}
function startP2(d1){
let cp=S0[0],co=S0[1],ep=S0[2],eo=S0[3];
for(let i=0;i<d1;i++){let m=mv1[i],f=(m/3)|0,t=m%3+1;cp=rot(cp,CP,null,f,t);co=rot(co,CP,CO,f,t,3);ep=rot(ep,EP,null,f,t);eo=rot(eo,EP,EO,f,t,2)}
let ci=encP(cp,8),ei=encP(ep.slice(0,8),8),si=encP(ep.slice(8).map(x=>x-8),4);
let last=d1===0?6:(mv1[d1-1]/3)|0,d2=h2(ci,ei,si);
for(;d1+d2<BL;d2++){
if(phase2(d1,d2,ci,ei,si,last)){BEST=mv1.slice(0,d1).concat(mv2.slice(d1,d1+d2));BL=d1+d2;return}
if(AB)return}}
function phase1(dep,togo,tw,fl,sl,last){
if(++N>BUD){AB=true;return}
if(togo===0){if(h1(tw,fl,sl)===0&&(dep===0||!isP2(mv1[dep-1])))startP2(dep);return}
if(h1(tw,fl,sl)>togo)return;
for(let m of ord(18,j=>nx(last,(j/3)|0),j=>h1(twM[tw*18+j],flM[fl*18+j],slM[sl*18+j]))){
mv1[dep]=m;phase1(dep+1,togo-1,twM[tw*18+m],flM[fl*18+m],slM[sl*18+m],(m/3)|0);if(AB)return}}
function solve(s){
S0=fromF(s);
let tw=encTw(S0[1]),fl=encFl(S0[3]),sl=encSl(S0[2]);
BEST=null;N=0;AB=false;BL=23;BUD=2500000;
for(let d1=0;d1<BL&&!AB;d1++)phase1(0,d1,tw,fl,sl,6);
if(!BEST&&AB){BUD=12000000;N=0;AB=false;BL=23;for(let d1=0;d1<BL&&!AB;d1++)phase1(0,d1,tw,fl,sl,6)}
return BEST}
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
for(const id of readdirSync(I).sort()){const s=readFileSync(join(I,id,'cube.txt'),'utf8').trim();const m=solve(s);mkdirSync(join(O,id),{recursive:true});writeFileSync(join(O,id,'solution.txt'),(m?m.map(mvN).join(' '):'')+'\n')}
// Empty string (no solution within budget) still writes a valid file: the cube
// scores 0 for that instance instead of leaving the set unanswered.
