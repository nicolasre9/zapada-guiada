// App original (etapa 1), ahora como módulo empaquetado por Next.
// Las partes que pasan a src/core/ se importan desde ahí.
export function iniciar() {
const $=i=>document.getElementById(i),OPEN=[64,59,55,50,45,40];
const pick=a=>a[Math.random()*a.length|0],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* ---------- música: notas, tonos y acordes ---------- */
const NS=['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'],NB=['Do','Reb','Re','Mib','Mi','Fa','Solb','Sol','Lab','La','Sib','Si'],CS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],CB=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const NOM=[...NS],CI=[...CS],md=(a,n=12)=>((a%n)+n)%n;
/* f escala completa, p pentatónica, t tres notas, j distancia a su mayor relativa */
const MO={menor:{n:'menor',f:[0,2,3,5,7,8,10],p:[0,3,5,7,10],t:[0,3,5],m:1,j:3},mayor:{n:'mayor',f:[0,2,4,5,7,9,11],p:[0,2,4,7,9],t:[0,2,4],m:0,j:0},dorico:{n:'dórico',f:[0,2,3,5,7,9,10],p:[0,3,5,7,10],t:[0,3,5],m:1,j:10},mixo:{n:'mixolidio',f:[0,2,4,5,7,9,10],p:[0,2,4,7,9],t:[0,2,4],m:0,j:5},frigio:{n:'frigio',f:[0,1,3,5,7,8,10],p:[0,3,5,7,10],t:[0,3,5],m:1,j:8},armonica:{n:'menor armónica',f:[0,2,3,5,7,8,11],p:[0,3,5,7,8],t:[0,3,5],m:1,j:3},blues:{n:'blues',f:[0,3,5,6,7,10],p:[0,3,5,7,10],t:[0,3,5],m:1,j:3}};
/* s sufijo, t notas de reposo, e agregados */
const QU={M:{s:'',t:[0,4,7],e:[]},m:{s:'m',t:[0,3,7],e:[]},'7':{s:'7',t:[0,4,7],e:[10]},m7:{s:'m7',t:[0,3,7],e:[10]},j:{s:'maj7',t:[0,4,7],e:[11]},s2:{s:'sus2',t:[0,2,7],e:[]},s4:{s:'sus4',t:[0,5,7],e:[]},a9:{s:'add9',t:[0,4,7],e:[2]},ma9:{s:'madd9',t:[0,3,7],e:[2]},'9':{s:'9',t:[0,4,7],e:[10,2]},m9:{s:'m9',t:[0,3,7],e:[10,2]},j9:{s:'maj9',t:[0,4,7],e:[11,2]},jl:{s:'maj7#11',t:[0,4,7],e:[11,6]},'6':{s:'6',t:[0,4,7],e:[9]},m6:{s:'m6',t:[0,3,7],e:[9]},'5':{s:'5',t:[0,7],e:[]},d:{s:'dim',t:[0,3,6],e:[]},h:{s:'m7b5',t:[0,3,6],e:[10]},au:{s:'aug',t:[0,4,8],e:[]}};
const chm={};
function acorde(id){if(chm[id])return chm[id];const[r0,q]=id.split(':'),r=+r0,Q=QU[q],up=(x,lo)=>lo+md(x-lo),fi=Q.t.includes(6)?6:Q.t.includes(8)?8:7,p=[...Q.t,...Q.e].map(x=>up(r+x,53));if(p.length<4)p.push(up(r,60));
 return chm[id]={id,r,q,t:Q.t,fi,te:Q.t.includes(4)?4:Q.t.includes(3)?3:Q.t.includes(2)?2:Q.t.includes(5)?5:0,p:p.slice(0,5),b:28+md(r-4),get n(){return CI[r]+Q.s}}}
const iv=(m,c)=>md(m-c.r);
/* reposo: nota del acorde; tensión: medio tono arriba de una de ellas */
const kind=(m,c)=>{const i=iv(m,c);return c.t.includes(i)?'r':c.t.includes(md(i-1))?'t':'c'};
/* si el acorde trae una nota que no es del tono, el mapa la suma y saca la vecina que chocaría */
function adapta(set,c,k,full){const s=new Set(set);for(const x of c.t.map(i=>md(c.r+i)))if(!full.includes(x)){if(k.mo!='blues'){const v=[md(x-1),md(x+1)].filter(y=>s.has(y)&&y!=k.r&&y!=md(k.r+7)&&!c.t.includes(md(y-c.r)));if(v.length)s.delete(v[0])}s.add(x)}return[...s]}
const SX=[[/^(maj7#11|maj7\(#11\)|lyd)$/i,'jl'],[/^(M7|maj7|Maj7|MAJ7|ma7|△7?|Δ7?|7M|maj)$/,'j'],[/^(M9|maj9|Maj9)$/,'j9'],[/^(m|min|mi|-)$/,'m'],[/^(m7b5|m7\(b5\)|ø7?|min7b5|-7b5)$/i,'h'],[/^(m7|min7|mi7|-7)$/,'m7'],[/^(m9|min9|m11|min11|m7\(9\)|m7\/9)$/,'m9'],[/^(m6|min6)$/,'m6'],[/^(madd9|m\(add9\)|madd2|m2)$/i,'ma9'],[/^(add9|\(add9\)|add2|2)$/i,'a9'],[/^$|^M$/,'M'],[/^(7|7b9|7#9|7#5|7b5|dom7)$/,'7'],[/^(9|13|11|7\(9\)|7\/9)$/,'9'],[/^sus2$/i,'s2'],[/^(sus4?|7sus4?|9sus4?)$/i,'s4'],[/^5$/,'5'],[/^(dim7?|°7?|o7?|º7?)$/i,'d'],[/^(6|6\/9|69)$/,'6'],[/^(aug|\+|#5|\+5)$/i,'au']];
const suf=s=>SX.find(([x])=>x.test(s))?.[1],LA={C:0,D:2,E:4,F:5,G:7,A:9,B:11},ES={do:0,re:2,mi:4,fa:5,sol:7,la:9,si:11};
function leeUno(w){w=w.replace('♯','#').replace('♭','b').replace(/\/(?!9)[A-G][#b]?$|\/(do|re|mi|fa|sol|la|si)[#b]?$/i,'');const al=x=>x=='#'?1:x=='b'?-1:0;let m=w.match(/^([A-G])([#b]?)(.*)$/);if(m&&!/^Do/.test(w)){const q=suf(m[3]);if(q)return md(LA[m[1]]+al(m[2]))+':'+q}
 m=w.match(/^(do|re|mi|fa|sol|la|si)([#b]?)(.*)$/i);if(m){const q=suf(m[3]);if(q)return md(ES[m[1].toLowerCase()]+al(m[2]))+':'+q}return null}
/* "Am | F  C x2 | %" -> lista de acordes, uno por compás */
function lee(t){const c=[],mal=[];for(const w of t.replace(/[()\[\]](?=x\d|$|\s)/g,' ').split(/[\s|,;]+|\s[-–—>]+\s/).filter(x=>x&&!/^[-–—>:]+$/.test(x))){const x=w.match(/^x(\d+)$/i);if(x&&c.length){for(let i=1;i<Math.min(16,+x[1]);i++)c.push(c[c.length-1]);continue}if(w=='%'&&c.length){c.push(c[c.length-1]);continue}const q=leeUno(w);q?c.push(q):mal.push(w)}return{c:c.slice(0,32),mal,mas:c.length>32}}
function tonoDe(ids){const C=ids.map(acorde),dom=C.filter(c=>'79'.includes(c.q)).length;let b={r:9,mo:'menor'},bs=-1e9;
 for(let r=0;r<12;r++)for(const mo of['menor','mayor','dorico','mixo','frigio','armonica']){const M=MO[mo],F=M.f.map(x=>md(x+r));let s=mo=='menor'||mo=='mayor'?1.6:mo=='armonica'?-1.5:0;
  for(const c of C)for(const x of[...c.t,...QU[c.q].e])s+=(F.includes(md(c.r+x))?1:-2.2)*(c.t.includes(x)?1:.6)*4/Math.max(4,C.length);
  const ok=c=>c.r==r&&(!c.t.includes(3)&&!c.t.includes(4)||c.t.includes(M.m?3:4));if(ok(C[0]))s+=3.2;if(ok(C[C.length-1]))s+=2;s+=C.filter(ok).length/C.length*3;if(s>bs){bs=s;b={r,mo}}}
 if(dom>=C.length*.6&&C.length>2){const n={};C.forEach(c=>n[c.r]=(n[c.r]||0)+1);const r=C[0].r;if(n[r]>=C.length/4)b={r,mo:'blues'}}return b}
function ponNombres(k){const f=[5,10,3,8,1].includes(md(k.r+MO[k.mo].j));NOM.splice(0,12,...(f?NB:NS));CI.splice(0,12,...(f?CB:CS))}
/* acordes propios del tono, con lo que hace sentir cada uno */
const SEm=['Descansa. Es la casa.','Inquieta, pide moverse.','Aclara, entra luz.','Se pone íntimo y triste.','Oscurece y tira hacia la casa.','Abre el paisaje, nostálgico.','Empuja hacia adelante.'],SEj=['Descansa. Es la casa.','Suave, prepara el movimiento.','Melancólico, de paso.','Abre y levanta.','Empuja fuerte hacia la casa.','Se pone triste sin irse lejos.','Inquieta, pide moverse.'];
function propios(k){const f=MO[k.mo].f;if(k.mo=='blues')return[[0,'7'],[5,'7'],[7,'7'],[0,'m7'],[3,'M'],[10,'M'],[8,'7']].map(([x,q])=>md(k.r+x)+':'+q);return f.map((x,i)=>{const t=md(f[(i+2)%7]-x),q=md(f[(i+4)%7]-x);return md(k.r+x)+':'+(q==6?'d':q==8?'au':t==3?'m':'M')})}
function siente(id,k){const c=acorde(id),d=md(c.r-k.r),M=c.t.includes(4),mn=MO[k.mo].m;if(d==0)return'Descansa. Es la casa.';if(d==1&&M)return'Oscuro y amenazante, muy de metal.';if(mn&&d==5&&M)return k.mo=='blues'?'Cambia de aire y vuelve.':'Sorprende: es el brillo dórico.';if(d==7&&M)return'Tensa y pide volver a la casa.';if(!mn&&d==10)return'Rockero, afloja la tensión.';if(c.t.includes(6))return'Inquieta, pide moverse.';const f=MO[mn?'menor':'mayor'].f.indexOf(d);return f<0?'No es del tono: da color y sorpresa.':(mn?SEm:SEj)[f]}
const pega=(a,b,k)=>{const A=acorde(a),B=acorde(b),d=md(B.r-A.r);if(a==b||B.t.includes(6))return 0;return({5:3,2:2,10:2,8:2,9:2,7:1.5}[d]||0)+(B.r==k.r?1:0)};

/* ---------- posiciones de guitarra ---------- */
/* de 6ª a 1ª: trastes (-1 no se toca) y dedos */
const X=-1,AB={'0:M':[[X,3,2,0,1,0],[0,3,2,0,1,0]],'2:M':[[X,X,0,2,3,2],[0,0,0,1,3,2]],'4:M':[[0,2,2,1,0,0],[0,2,3,1,0,0]],'7:M':[[3,2,0,0,0,3],[2,1,0,0,0,3]],'9:M':[[X,0,2,2,2,0],[0,0,1,2,3,0]],'5:M':[[X,X,3,2,1,1],[0,0,3,2,1,1]],'9:m':[[X,0,2,2,1,0],[0,0,2,3,1,0]],'2:m':[[X,X,0,2,3,1],[0,0,0,2,3,1]],'4:m':[[0,2,2,0,0,0],[0,2,3,0,0,0]],
'4:7':[[0,2,0,1,0,0],[0,2,0,1,0,0]],'9:7':[[X,0,2,0,2,0],[0,0,2,0,3,0]],'2:7':[[X,X,0,2,1,2],[0,0,0,2,1,3]],'7:7':[[3,2,0,0,0,1],[3,2,0,0,0,1]],'0:7':[[X,3,2,3,1,0],[0,3,2,4,1,0]],'11:7':[[X,2,1,2,0,2],[0,2,1,3,0,4]],'9:m7':[[X,0,2,0,1,0],[0,0,2,0,1,0]],'4:m7':[[0,2,2,0,3,0],[0,1,2,0,3,0]],'2:m7':[[X,X,0,2,1,1],[0,0,0,2,1,1]],'11:m7':[[X,2,0,2,0,2],[0,1,0,2,0,3]],
'0:j':[[X,3,2,0,0,0],[0,3,2,0,0,0]],'2:j':[[X,X,0,2,2,2],[0,0,0,1,1,1]],'7:j':[[3,2,0,0,0,2],[3,2,0,0,0,1]],'9:j':[[X,0,2,1,2,0],[0,0,2,1,3,0]],'4:j':[[0,2,1,1,0,0],[0,3,1,2,0,0]],'5:j':[[X,X,3,2,1,0],[0,0,3,2,1,0]],
'9:s2':[[X,0,2,2,0,0],[0,0,1,2,0,0]],'2:s2':[[X,X,0,2,3,0],[0,0,0,1,3,0]],'9:s4':[[X,0,2,2,3,0],[0,0,1,2,3,0]],'2:s4':[[X,X,0,2,3,3],[0,0,0,1,3,4]],'4:s4':[[0,2,2,2,0,0],[0,2,3,4,0,0]],'0:a9':[[X,3,2,0,3,0],[0,2,1,0,3,0]],'7:a9':[[3,2,0,2,0,3],[3,1,0,2,0,4]],'4:a9':[[0,2,4,1,0,0],[0,2,4,1,0,0]],'9:ma9':[[X,0,2,4,1,0],[0,0,2,4,1,0]],'4:ma9':[[0,2,4,0,0,0],[0,1,3,0,0,0]],'5:jl':[[X,X,3,2,0,0],[0,0,3,2,0,0]],'7:6':[[3,2,0,0,0,0],[2,1,0,0,0,0]],'2:m9':[[X,X,0,5,6,0],[0,0,0,1,2,0]],'4:5':[[0,2,2,X,X,X],[0,1,2,0,0,0]],'9:5':[[X,0,2,2,X,X],[0,0,1,2,0,0]]};
const FE={M:[[0,2,2,1,0,0],[1,3,4,2,1,1]],m:[[0,2,2,0,0,0],[1,3,4,1,1,1]],'7':[[0,2,0,1,0,0],[1,3,1,2,1,1]],m7:[[0,2,0,0,0,0],[1,3,1,1,1,1]],j:[[0,X,1,1,0,X],[1,0,3,4,2,0]],s4:[[0,2,2,2,0,0],[1,2,3,4,1,1]],'5':[[0,2,2,X,X,X],[1,3,4,0,0,0]]};
const FA={M:[[X,0,2,2,2,0],[0,1,2,3,4,1]],m:[[X,0,2,2,1,0],[0,1,3,4,2,1]],'7':[[X,0,2,0,2,0],[0,1,3,1,4,1]],m7:[[X,0,2,0,1,0],[0,1,3,1,2,1]],j:[[X,0,2,1,2,0],[0,1,3,2,4,1]],s2:[[X,0,2,2,0,0],[0,1,3,4,1,1]],s4:[[X,0,2,2,3,0],[0,1,2,3,4,1]],'5':[[X,0,2,2,X,X],[0,1,3,4,0,0]],d:[[X,0,1,2,1,X],[0,1,2,4,3,0]],h:[[X,0,1,0,1,X],[0,1,3,2,4,0]],a9:[[X,0,-1.5,-3,0,X],[0,3,2,1,4,0]],m9:[[X,0,-2,0,0,X],[0,2,1,3,4,0]],j9:[[X,0,-1.5,1,0,X],[0,2,1,4,3,0]],'9':[[X,0,-1.5,0,0,0],[0,2,1,3,3,3]],'6':[[X,0,2,2,2,2],[0,1,3,3,3,3]],m6:[[X,0,X,-1.5,1,0],[0,2,0,1,4,3]],au:[[X,0,-1.5,-2,-2,X],[0,3,2,1,1,0]]};
/* -1.5 quiere decir "un traste antes", para no confundirlo con la cuerda que no se toca */
const mueve=([f,d],n)=>{const g=f.map(x=>x===X?X:x==-1.5?n-1:x+n),ab=g.some(x=>x==0);return g.some((x,i)=>f[i]!==X&&x<0)?null:[g,g.map((x,i)=>x>0?d[i]:0)]};
const formas={};
function forma(id){if(id in formas)return formas[id];const[r0,q]=id.split(':'),r=+r0;if(AB[id])return formas[id]=AB[id];const o=[FE[q]&&[md(r-4),FE[q]],FA[q]&&[md(r-9),FA[q]]].filter(Boolean).map(([n,F])=>{let m=n;while(m<14){const x=mueve(F,m);if(x&&(m>0||!['a9','m9','j9','9','m6','au'].includes(q)))return[m,x];m+=12}return null}).filter(Boolean).sort((a,b)=>a[0]-b[0]);return formas[id]=o.length?o[0][1]:null}
const ATM={M:['a9','j','j9','6','s2'],m:['ma9','m9','m7','s2'],'7':['9'],m7:['m9'],j:['j9','a9'],'5':['s2']},AES={'5:j':'jl','5:M':'jl','7:M':'6','2:m':'m9'};
/* forma simple y, si hay una que no choque con el tono, otra con más atmósfera */
function versiones(id,full){const c=acorde(id),o=[[c.n,...forma(id)]],cab=q=>full.length<7&&c.q=='7'&&q=='9'||[...QU[q].t,...QU[q].e].every(x=>full.includes(md(c.r+x))||c.t.includes(x))&&!(QU[q].t.join()!=c.t.join()&&c.t.some(x=>!QU[q].t.includes(x)&&!['s2','s4'].includes(q)));const l=[AES[id],...(ATM[c.q]||[])].filter(Boolean);const q=l.find(q=>cab(q)&&forma(c.r+':'+q)&&(AB[c.r+':'+q]||!l.some(z=>AB[c.r+':'+z]&&cab(z))));if(q)o.push([CI[c.r]+QU[q].s,...forma(c.r+':'+q),c.r+':'+q]);return o}

/* ---------- géneros ---------- */
const PT={'Arpegio amplio':'B.4.3.2.1.2.3.4.','Arpegio corto':'B.3.2.3.1.3.2.3.','Bajo y rasgueo':'B...R..RB...R.R.','Rasgueo abierto':'R...R.R...R.R.R.','Pulso apagado':'R.X.X.R.X.X.R.X.','Un golpe y eco':'R.....R.........','Contratiempo':'..K...K...K...K.','Funk':'X.KXX.K.X.XKX.K.','Shuffle':'Q.Q.Z.Z.Q.Q.Z.Z.','Quintas':'O.....O...O.O...','Quintas apagadas':'M.MMM.MMO...M.M.','Arpegio lento':'B...3...2...1...'};
const BR=[['R','Rasgueo'],['K','Rasgueo corto'],['X','Apagado'],['B','Bajo'],['4','4ª'],['3','3ª'],['2','2ª'],['1','1ª'],['O','Quinta'],['M','Quinta apagada'],['Q','Shuffle 5ª'],['Z','Shuffle 6ª'],['.','Borrar']];
/* k bombo, s redoblante, h platillo: x fuerte, o suave. b bajo: r fundamental, 3, 5, 7, 8 octava */
const GE={
balada:{n:'Balada',bpm:66,p:'Arpegio amplio',snd:'limpia',pad:1,k:'x.....x.........',k2:'x.....x...x.....',s:'........x.......',h:'o.o.o.o.o.o.o.o.',b:'r.....r.r.......',b4:'r.....r.r.....5.',wi:1},
ambiental:{n:'Ambiental',bpm:60,p:'Arpegio lento',snd:'limpia',pad:1.3,k:'o...............',s:'',h:'....o.......o...',b:'r...............',wi:1},
blues:{n:'Blues',bpm:76,sw:1,p:'Shuffle',snd:'crunch',pad:.3,k:'x.......x.......',k2:'x.....x.x.......',s:'....x.......x...',h:'x.o.x.o.x.o.x.o.',b:'r...3...5...7...',b4:'r...3...5...8...',wi:0},
rock:{n:'Rock',bpm:112,p:'Quintas',snd:'crunch',pad:.25,k:'x.....x.x.......',k2:'x..x....x.x.....',s:'....x.......x...',h:'x.o.x.o.x.o.x.o.',b:'r.r.r.r.r.r.r.r.',b4:'r.r.r.r.r.r.5.8.',wi:.8},
metal:{n:'Metal',bpm:126,p:'Quintas apagadas',snd:'pesada',pad:0,k:'x.xox.xox...x.o.',s:'....x.......x...',h:'x...x...x...x...',b:'r.rrr.rrr...r.r.',wi:.6},
funk:{n:'Funk',bpm:98,p:'Funk',snd:'limpia',pad:.2,k:'x..x......x.....',k2:'x.....x...x..x..',s:'....x..o.o..x...',h:'xoxoxoxoxoxoxoxo',b:'r..r..8...r.5.8.',wi:0},
pop:{n:'Pop',bpm:94,p:'Rasgueo abierto',snd:'limpia',pad:.7,k:'x.......x.x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',b:'r.....r.r.....r.',b4:'r.....r.r...5.5.',wi:.6},
reggae:{n:'Reggae',bpm:76,p:'Contratiempo',snd:'limpia',pad:.25,k:'........x.......',s:'........x.......',h:'o.x.o.x.o.x.o.x.',b:'r..r..5...r.8...',wi:0}};
/* ---------- canciones ---------- */
const TE=[
['Vuelta a casa','balada',9,'menor','Fmaj7 G Am Am','La pregunta queda en el aire y la respuesta cae en la casa. Es la más fácil para sentir que una frase cierra.'],
['Niebla','balada',9,'menor','Am Fmaj7 C G','Nunca termina de cerrar: el último acorde empuja a empezar de nuevo.'],
['Abismo','balada',9,'menor','Am Em Fmaj7 Dm','Casi todo menor. Bajá la velocidad y dejá notas largas.'],
['Dos lunas','balada',9,'dorico','Am D Am D','Dos acordes y un brillo raro, el dórico. Para solos largos y flotantes; se nota con la escala completa.'],
['Cadencia andaluza','balada',9,'menor','Am G F E','Baja por escalones. En el último acorde el mapa cambia una nota: ahí está toda la tensión.'],
['Espacio','ambiental',2,'mayor','Dmaj7 Dmaj7 Gmaj7 Gmaj7','Casi no pasa nada, y esa es la gracia. Notas largas y mucho eco.'],
['Glaciar','ambiental',6,'menor','F#m7 Dmaj7 F#m7 E','Frío y quieto, en un tono que se usa menos.'],
['Blues de 12 compases','blues',9,'blues','A7 D7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7','La forma clásica. El mapa suma la tercera de cada acorde: buscala cuando cambia.'],
['Blues menor','blues',9,'menor','Am7 Am7 Am7 Am7 Dm7 Dm7 Am7 Am7 F7 E7 Am7 E7','Doce compases lentos y oscuros.',60],
['Ruta de noche','rock',4,'menor','E5 G5 A5 E5','Quintas y aire. Acá cualquier nota de la pentatónica anda.'],
['Estadio','rock',2,'mixo','D C G D','Mayor pero con barro: el segundo acorde le saca lo dulce.'],
['Fragua','metal',4,'frigio','E5 F5 E5 G5','Lo oscuro sale del semitono entre los dos primeros acordes.'],
['Marcha','metal',2,'armonica','Dm Bb Gm A','Dramático, con el último acorde pidiendo volver.',118],
['Sótano','funk',4,'dorico','Em7 Em7 A7 A7','Dos acordes, mucho ritmo. Pocas notas y bien cortas.'],
['Ventana abierta','pop',0,'mayor','C G Am F','Luminosa. En mayor, la pentatónica suena sola.'],
['Otoño','pop',7,'mayor','G D Em C','La misma luz, otro color de guitarra.'],
['Vereda al sol','reggae',7,'mayor','G C G D','La guitarra va a contratiempo: dejale lugar.']];
const tema=i=>{const[n,g,r,mo,t,x,bpm]=TE[i],c=lee(t).c;return{n,g,k:{r,mo},a:0,c,v:c.map(()=>g=='balada'&&i!=4||g=='ambiental'?1:0),bpm:bpm||GE[g].bpm,p:null,rf:null,id:'t'+i,t:x}};

const yy=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1],nm=x=>NOM[md(x)];
const LV=['3 notas','5 notas','Pentatónica','Escala completa'],lvT=i=>{const{r,mo}=S.song.k,M=MO[mo],o=l=>yy(l.map(x=>nm(x+r))),mas=o(M.p.filter(x=>!M.t.includes(x))),col=o(M.f.filter(x=>!M.p.includes(x)));return[`${o(M.t)}, en todo el mástil. Con estas tres alcanza para hacer frases: lo que cambia es el ritmo y dónde terminás.`,`Sumás ${mas}. Las frases usan solo las cuerdas del medio, que son las más cómodas.`,'Las mismas cinco notas, pero las frases ya usan todas las cuerdas.',mo=='blues'?`Aparece ${col}, la nota del blues: va de paso, entre dos vecinas.`:`Aparecen ${col}, que son las que más color y tensión traen.`][i]+(S.song.c.some(c=>acorde(c).t.some(x=>!M.f.includes(md(acorde(c).r+x-r))))?' Cuando un acorde trae una nota de afuera del tono, el mapa la suma solo mientras dura ese acorde.':'')};
const IV=['fundamental','segunda bajada','novena','tercera menor','tercera mayor','cuarta','cuarta aumentada','quinta','sexta bajada','sexta','séptima menor','séptima mayor'],GR=['1','b2','9','b3','3','4','#4','5','b6','6','b7','7'];
const CON=[['Una nota por compás','Elegí un punto de reposo en cada acorde y dejalo sonar hasta que cambie.',0],['Tocá uno, callá uno','Un compás con notas, el siguiente en silencio. El eco llena el hueco.',0],['Tres veces igual','Repetí la misma idea tres veces y en la cuarta cambiale solo el final.',0],['Una sola nota','Elegí una y hacé todo con el ritmo: corta, larga, repetida, con vibrato.',0],['Nunca en el uno','Esperá el primer golpe y entrá después. La frase respira mejor.',0],['Quedate en el color','Buscá un punto verde y sostenelo hasta que el acorde cambie por debajo.',1],['Solo dos cuerdas','Elegí dos cuerdas vecinas y no salgas de ahí.',1],['De grave a agudo','Empezá abajo y guardá la nota más aguda para el último compás.',2],['Tensá y soltá','Tocá un punto coral y enseguida bajá a donde apunta la flecha.',3],['Un solo golpe de púa','Cada vez que cambies de traste en la misma cuerda, hacelo ligado.',0],['Un bend por frase','Guardalo para la nota más importante y sostenelo arriba.',0],['Llegá deslizando','Que la primera nota de cada frase venga de un slide.',0]];
const RH=[[[0,6],[6,2],[8,14]],[[4,2],[6,2],[8,6],[16,10]],[[0,4],[4,2],[6,8],[18,2],[20,8]],[[2,2],[4,2],[6,2],[8,8],[20,2],[22,8]],[[0,8],[12,2],[14,2],[16,12]],[[0,3],[3,3],[6,2],[8,6],[16,3],[19,3],[22,8]],[[6,2],[8,2],[10,2],[12,4],[16,12]],[[0,2],[2,6],[8,2],[10,6],[16,2],[18,10]]];

const RG0=['todo','medio'];
let S={v3:1,ran:'todo',afin:'est',gate:-48,parl:false,dev:'',zona:'todo',aj:'banda',ay:'modo',luces:'',v2:1,dif:4,df:{n:2,f:1,j:2,t:2},up:false,who:'turno',len:0,song:null,mis:[],riff:null,rfs:[],snd:'auto',mode:'libre',lvl:1,int:1,lab:'nota',bpm:66,vol:{l:75,c:68,a:60,b:65,d:60},demo:false,ear:false,left:false,tec:{h:1,p:1,s:1,b:1,v:1}};
try{const o=JSON.parse(localStorage.zapada||'{}');S={...S,...o,ran:RG0.includes(o.ran)?o.ran:'todo',vol:{...S.vol,...o.vol},tec:{...S.tec,...o.tec}};if(!o.v2)S.mode='libre';if(S.lab=='dedo')S.lab='nota';if(!o.v3&&S.zona!='todo')S.zona=String(+S.zona+1);S.v3=1;if(S.zona!='todo'&&!(+S.zona>=0&&+S.zona<7))S.zona='todo';
 /* versión anterior: una progresión fija o "mi base", siempre en La menor */
 if(!S.song&&o.prog){const i=['casa','niebla','abismo','luna'].indexOf(o.prog);if(o.prog=='mia'&&o.mia){const c=lee(o.mia.c.map(x=>x=='F'?'Fmaj7':x).join(' ')).c;S.song={n:'Mi base',g:'balada',k:tonoDe(c),a:1,c,v:o.mia.v,bpm:o.bpm||66,p:o.mia.p,rf:null,id:''}}else if(i>=0)S.song={...tema(i),bpm:o.bpm||66};S.snd='auto';S.prog=S.mia=undefined}}catch(e){}
try{if(!S.song||!S.song.c.length||!GE[S.song.g]||!MO[S.song.k.mo])throw 0;S.song.c.forEach(c=>{if(!QU[c.split(':')[1]])throw 0})}catch(e){S.song=tema(0)}S.bpm=S.song.bpm;
let sel=0,brush='R',BO=0,BC=[],CF=[],PCm={},FUm={},VRm={};
const save=()=>{if(S.song.id[0]=='m'&&S.mis[+S.song.id.slice(1)])S.mis[+S.song.id.slice(1)]=JSON.parse(JSON.stringify(S.song));try{localStorage.zapada=JSON.stringify(S)}catch(e){}};
/* BO: en qué compás de la canción empieza la ventana de cuatro que está sonando */
const NC=()=>S.song.c.length,ix=b=>md(BO+b,NC()),cid=b=>S.song.c[ix(b)],ch=b=>acorde(cid(b)),vers=i=>VRm[S.song.c[i]]??=versiones(S.song.c[i],CF),sh_=i=>{const v=vers(i);return v[Math.min(S.song.v[i]||0,v.length-1)]},shape=b=>sh_(ix(b)),cn=b=>shape(b)[0];
const conBO=(b,f)=>{const o=BO;BO=b;try{return f()}finally{BO=o}},TO=()=>S.song.k.r,casa=()=>{const k=S.song.k,i=S.song.c.findIndex(c=>acorde(c).r==k.r&&!acorde(c).t.includes(6));return i<0?k.r+':'+(MO[k.mo].m?'m':'M'):S.song.c[i]},muda=()=>S.mode=='base'||S.mode=='riff';
/* notas del mapa sobre cada acorde (PC) y escala completa sobre ese acorde (FU) */
const PC=c=>PCm[c.id]??=(()=>{const l=adapta(BC,c,S.song.k,CF);if(!l.some(m=>kind(m,c)=='r'))l.push(c.r);return new Set(l)})(),FU=c=>FUm[c.id]??=new Set(adapta(CF,c,S.song.k,CF)),vale=(m,c)=>PC(c).has(m%12),MP=c=>MAPN.filter(n=>vale(n.m,c));
let MAPN=[];const ALL=[];const tr=f=>f?'traste '+f:'al aire';for(let s=1;s<7;s++)for(let f=0;f<18;f++)ALL.push({i:ALL.length,s,f,m:OPEN[s-1]+f});
const ZN=[[0,3],[3,6],[5,8],[7,10],[9,12],[12,15],[14,17]];
/* primer y último traste a la vista, y qué zonas entran ahí */
const RG={todo:[0,17],medio:[3,12]},LI=()=>RG[S.ran][0],LS=()=>RG[S.ran][1],NF=()=>LS()-LI()+1,ZK=()=>ZN.map((z,i)=>i).filter(i=>ZN[i][0]>=LI()&&ZN[i][1]<=LS()),veci=z=>[z-1,z+1].filter(i=>ZK().includes(i));
/* MAPN: lo que se ve; pz(z): de dónde salen las frases en cada zona */
function mk(){const V=S.mode=='solo'?Math.max(2,S.lvl):S.lvl,k=S.song.k,M=MO[k.mo],f=l=>l.map(x=>md(x+k.r));ponNombres(k);BC=f(V<1?M.t:V<3?M.p:M.f);CF=f(M.f);PCm={};FUm={};VRm={};const pcs=[...new Set(S.song.c.flatMap(c=>[...PC(acorde(c))]))];MAPN=ALL.filter(n=>n.f>=LI()&&n.f<=LS()&&pcs.includes(n.m%12));LAD=[...new Set(MAPN.map(n=>n.m))].sort((a,b)=>a-b)}
let LAD=[];const byM=l=>[...l].sort((a,b)=>a.m-b.m);
const piso=b=>b<5?47:54;
function pz(z){let[a,b]=ZN[z],l;do l=MAPN.filter(n=>n.f>=a&&n.f<=b&&n.m>piso(b));while(l.length<3&&(a--,b++,b<22));const q=S.lvl<2?l.filter(n=>n.s>1&&n.s<5):l;return byM(q.length>2?q:l)}

/* ---------- dificultad ---------- */
const DF=[[1,0,1,0],[2,0,1,1],[2,1,1,1],[2,1,2,2],[3,1,2,2],[3,2,2,2],[4,2,2,2],[4,3,3,2],[5,3,3,3],[5,3,4,3]],DN=['','Muy fácil','Muy fácil','Fácil','Fácil','Intermedia','Intermedia','Difícil','Difícil','Avanzada','Avanzada'];
const DP=[['n','Cantidad de notas',1,5,['','Muy pocas','Pocas','Algunas','Muchas','Muchísimas']],['f','Figuras',0,3,['Negras y corcheas','Corcheas a contratiempo','Con tresillos','Con semicorcheas']],['j','Distancia entre notas',1,4,['','Siempre vecinas','Algún salto','Saltos','Saltos grandes']],['t','Técnicas',0,3,['Ninguna','Pocas','Varias','Todas las posibles']]];
const NN=[0,3,5,7,10,14],q3=4/3,CE=[[['H'],['R'],[[0,4]],[[0,4]],[[0,2],[2,2]],[[0,2],[2,2]]],[['H'],['R'],[[2,2]],[[0,2],[2,2]],[[0,2],[2,2]],[[0,4]]],[['H'],[[2,2]],[[0,2],[2,2]],[[0,q3],[q3,q3],[2*q3,q3]],[[0,q3],[q3,q3],[2*q3,q3]],[[0,4]]],[['H'],[[0,2],[2,2]],[[0,q3],[q3,q3],[2*q3,q3]],[[0,1],[1,1],[2,1],[3,1]],[[0,2],[2,1],[3,1]],[[0,1],[1,1],[2,2]]]];
/* dos compases: una celda por tiempo, a veces repetida para que tenga motivo, y una nota final larga con aire */
function rhy(n,f,fin){let best,be=99;for(let t=0;t<40;t++){const F=fin||pick(n>8?[20,24]:n>5?[16,20]:[12,16,16,20]),l=[],cs=[];
  for(let i=0;i<F/4;i++){const c=i>1&&Math.random()<.5?cs[i-2]:pick(CE[f]);cs.push(c);if(c[0]=='H'){const z=l[l.length-1];if(z&&z[0]+z[1]>i*4-.01)z[1]+=4}else if(c[0]!='R')for(const[b,d]of c)l.push([i*4+b,d])}
  if(!l.length)continue;l.push([F,Math.min(31-F,14)]);const e=Math.abs(l.length-n)+Math.random()*.6;if(e<be){be=e;best=l}}return best}
const rhs=(n,f,fin)=>Array.from({length:10},()=>rhy(n,f,fin));
const JS=[0,[-1,-1,1,1,1,0],[-2,-1,-1,-1,1,1,1,2,0],[-3,-2,-2,-1,-1,1,1,2,2,3],[-4,-3,-2,-1,1,2,3,4]];

/* ---------- frases ---------- */
function gen(off,close,O={}){const P=O.P||pz(zz),N=P.length,Q=S.df,RR=O.RH||[...rhs(NN[Q.n],Q.f),...(Q.f==1?RH.filter(x=>Math.abs(x.length-NN[Q.n])<2):[])];let best,bs=-1e9;
 for(let t=0;t<140;t++){const r=pick(RR);let i=Math.random()*N|0,s=Math.random()*2.5;const ix=r.map((e,k)=>{if(k)i=clamp(i+pick(O.st&&Q.j<3?O.st:JS[Q.j]),0,N-1);return i});
  if(r===RH[7]){ix[2]=ix[0];ix[3]=ix[1]}
  r.forEach(([b,d],k)=>{const m=P[ix[k]].m,c=ch(off+(b>>4)),o=ch(2+(b>>4)),last=k==r.length-1;if(!vale(m,c))s-=d>2?8:4;
   if(d>3){if(kind(m,c)=='t')s-=6;if(!off&&kind(m,o)=='t')s-=2}
   if(k&&ix[k]==ix[k-1])s-=2;if(k&&ix[k]!=ix[k-1]&&P[ix[k]].s==P[ix[k-1]].s&&Math.abs(r[k-1][0]+r[k-1][1]-b)<.01)s+=.8*Math.min(1,6/r.length);if(k&&Math.abs(m-P[ix[k-1]].m)>5)s+=Q.j==4?.5:Q.j==3?-.2:-1.5;
   if(last){const q=kind(m,c);if(close)s+=q=='r'?(iv(m,c)==7?2:4):-6;else if(kind(m,o)=='r'&&P.filter(n=>kind(n.m,o)=='r').length<2)s-=4;else s+=q=='c'?3:iv(m,c)==7?2:q=='r'?0:-6;if(!close&&m%12==TO())s-=3}});
  if(new Set(ix).size<Math.min(3,r.length))s-=3;if(O.hi)ix.forEach((x,k)=>{s+=x/N*O.hi*r[k][1]/6;if(S.tec.b&&r[k][1]>5&&P[x].f>6&&P[x].s<3)s+=1.5});
  if(s>bs){bs=s;best=r.map(([b,d],k)=>({b,d,P,n:P[ix[k]]}))}}
 return encaja(orn(best.map(e=>({...e,m:e.n.m,t:'',x:''})),off,close,1),off)}
/* corrige lo que el acorde de abajo no banca: notas fuera de su mapa y notas largas en tensión */
function encaja(l,off){let q=0;const a=l.map(e=>{const c=ch(off+(e.b>>4)),mal=n=>!vale(n.m,c)||(e.d>3&&kind(n.m,c)=='t'),bm=e.x=='b'&&(!FU(c).has(e.m%12)||kind(e.m,c)=='t');if(!mal(e.n)&&!bm)return{...e};q=1;const i=e.P.indexOf(e.n);let z=e.n;if(mal(z))for(let d=1;d<e.P.length;d++){const o=[e.P[i-d],e.P[i+d]].find(n=>n&&!mal(n));if(o){z=o;break}}return{...e,n:z,m:z.m,x:z.f&&S.tec.v&&e.x?'v':'',go:0}});if(!q)return l;
 a.forEach((e,k)=>{if(!e.t)return;const p=a[k-1],d=p?e.n.f-p.n.f:0;if(!p||p.n.s!=e.n.s||p.x=='b'||!d||(e.t=='h'&&d<0)||(e.t=='p'&&d>0)||(e.t=='s'&&(Math.abs(d)<2||!e.n.f||!p.n.f))||Math.abs(d)>5)e.t=''});return a}
/* t: cómo se llega (h, p, s) sin púa; x: qué se le hace a la nota (b bend, v vibrato); m: lo que suena */
function orn(l,off,close,pb=1){const tq=[0,.35,.8,1][S.df.t];pb*=[0,.35,.75,1][S.df.t];l.forEach((e,k)=>{if(e.ok)return;e.ok=1;const p=l[k-1],c=ch(off+(e.b>>4)),last=k==l.length-1,T=S.tec;e.t=e.x='';e.m=e.n.m;
 if(p&&p.n.s==e.n.s&&p.x!='b'&&Math.abs(p.b+p.d-e.b)<.01&&(S.df.t>2||!(p.t&&l[k-2]?.t))&&Math.random()<tq){const d=e.n.f-p.n.f,o=[];if(d>0&&T.h)o.push('h','h');if(d<0&&T.p)o.push('p','p');if(Math.abs(d)>1&&T.s&&p.d>=2&&e.n.f&&p.n.f)o.push('s');if(d&&o.length)e.t=pick(o)}
 if(e.d>5){const g=e.n.m+2,q=kind(g,c);if(T.b&&!e.t&&e.n.s<4&&e.n.f>6&&FU(c).has(g%12)&&q!='t'&&(!last||(close?q=='r':g%12!=TO()))&&!l.some(z=>z.x=='b')&&Math.random()<pb){e.x='b';e.m=g}else if(T.v&&S.df.t&&e.n.f)e.x='v'}});return l}
const fin=(P,pv,c,close,no=[])=>{const w=n=>Math.abs(n.m-pv)+(n.m==pv?4:0)+(no.includes(n.m)?5:0)+(close&&iv(n.m,c)==7?2:0)+(vale(n.m,c)?0:70)+(kind(n.m,c)==(close?'r':'c')?0:kind(n.m,c)=='t'?60:close?40:9);return[...P].sort((x,y)=>w(x)-w(y))[0]};
function ending(call){const a=call.map(e=>({...e}));a.forEach((e,k)=>{const c=ch(2+(e.b>>4)),i=e.P.indexOf(e.n);
  if(k<a.length-1){if(e.d>3&&kind(e.m,c)=='t'){if(e.x!='b'&&i>0)e.n=e.P[i-1];e.ok=0;if(e.go&&e.n.s!=a[k-1].n.s)e.go=0}else if(k&&!a[k-1].ok)e.ok=0;return}
  e.ok=0;e.go=0;e.n=fin(e.P,a[k-1].n.m,c,true,[call[k].n.m,call[k].m])});return encaja(slides(orn(a,2,true)),2)}
/* go: nota a la que se llega cambiando de zona por la misma cuerda */
function slides(l){l.forEach((e,k)=>{if(!e.go)return;const p=l[k-1];if(p.n.s!=e.n.s||p.x=='b'){e.go=0;if(['h','p','s'].includes(e.t)&&(p.n.s!=e.n.s||p.x=='b'))e.t='';return}e.t=S.tec.s&&S.df.t&&e.n.f&&p.n.f&&Math.abs(e.n.f-p.n.f)>1?'s':'';if(e.x=='b'){e.x=S.tec.v&&e.n.f?'v':'';e.m=e.n.m}});return l}
function travel(l,z,off,close){const B=pz(z),up=ZN[z][0]>Math.min(...l[0].P.map(n=>n.f))?1:-1,N=l.length,ks=l.map((e,k)=>k).slice(1).sort((a,b)=>Math.abs(a-N*.5)-Math.abs(b-N*.5)+(Math.random()-.5));
 for(const k of ks){const p=l[k-1],e=l[k],c=ch(off+(e.b>>4)),last=k==N-1;if(Math.abs(p.b+p.d-e.b)>.01||p.d<2)continue;
  const T=B.filter(n=>{const d=(n.f-p.n.f)*up,q=kind(n.m,c);return n.s==p.n.s&&d>1&&d<6&&(e.d<4||q!='t')&&vale(n.m,c)&&(!last||(close?q=='r':q!='t'&&n.m%12!=TO()))});if(!T.length)continue;
  const a=l.map(x=>({...x})),o=l.map(x=>x.P.indexOf(x.n));let i=B.indexOf(pick(T));a[k]={...a[k],P:B,n:B[i],go:1,ok:0};if(a[k-1].x=='b')a[k-1].ok=0;
  for(let j=k+1;j<N;j++){const d=o[j]-o[j-1]||1,cj=ch(off+(a[j].b>>4));let x=clamp(i+d,0,B.length-1);if(x==i)x=clamp(i-d,0,B.length-1);if(a[j].d>3&&kind(B[x].m,cj)=='t')x=x>0?x-1:x+1;i=x;a[j]={...a[j],P:B,n:B[i],ok:0,go:0}}
  if(!last){const z=a[N-1];z.n=fin(B,a[N-2].n.m,ch(off+(z.b>>4)),close,close?[]:LAD.filter(m=>m%12==TO()))}
  if(a[k-1].x=='b'){a[k-1].x='';a[k-1].m=a[k-1].n.m;a[k-1].ok=1}return encaja(slides(orn(a,off,close)),off)}return l}
let zz=2;const all4=()=>S.zona=='todo';
function newBase(){zz=all4()?pick([0,1,1,2,2,2,3,3,4,5,6].filter(z=>z!=zz&&ZK().includes(z))):+S.zona;const l=gen(0,false);if(!all4()||l.length<3||Math.random()>.7)return l;const z=pick(veci(zz)),t=travel(l,z,0,false);if(t!=l)zz=z;return t}
function newAns(){const l=gen(2,true);return all4()&&l.length>2&&Math.random()<.6?travel(l,pick(veci(zz)),2,true):l}
/* ---------- solo entero ---------- */
const box=(a,b,s1,s2,mx=99)=>byM(MAPN.filter(n=>n.f>=a&&n.f<=b&&n.s>=s1&&n.s<=s2&&n.m>piso(b)&&n.m<=mx));
/* tres a cinco notas alrededor de una fundamental, en las cuerdas del medio */
function nido(a,b,x=0){let Q=[],bs=1e9;for(const t of MAPN.filter(n=>n.m%12==TO()&&n.f>=a&&n.f<=b&&n.s>2&&n.s<5))for(let u=Math.max(a,t.f-3);u<=t.f&&u+3<=Math.max(b,u);u++){const P=byM(MAPN.filter(n=>n.f>=u&&n.f<=u+3&&n.s>2&&n.s<5&&Math.abs(n.m-t.m)<8+x&&vale(n.m,acorde(casa())))),w=Math.abs(P.length-4-x)*2+Math.abs(u-5)*.6+Math.abs(t.s-3.5)*.1;if(P.length>2&&w<bs){bs=w;Q=P}}return Q.length?Q:box(a,b,2,4)}
/* notas de cada momento; si alguna no alcanza para descansar en todos los acordes, se abre */
/* hasta dónde trepa el solo: por el medio del mástil o, si hay lugar, más allá del 12 */
const TRE=[{sub:[7,10],c1:72,c2:74,cli:[9,12],tz:4,v:[7,12]},{sub:[9,12],c1:75,c2:77,cli:[12,15],tz:5,v:[9,15]}];let tr_=TRE[0];
const llega=P=>P.length>2&&S.song.c.every(c=>P.some(n=>kind(n.m,acorde(c))=='r'&&vale(n.m,acorde(c))));
function secP(i,j){const abre=(...l)=>l.find(llega)||l[l.length-1];if(all4())return[()=>abre(nido(3,9),nido(3,9,2),box(5,8,2,4)),()=>j||!S.len?box(7,10,2,4):box(5,8,2,4),()=>abre(box(...tr_.sub,1,3,tr_.c1),box(...tr_.sub,1,3,tr_.c2),box(...tr_.sub,1,4,tr_.c2)),()=>box(...tr_.cli,1,3),()=>abre(nido(3,9,1),nido(3,9,3),box(5,8,2,4))][i]();
 const[a,b]=ZN[+S.zona],Q=box(a,b,1,4),top=Q[Q.length-1].m;return[()=>abre(nido(a,b),box(a,b,3,4),box(a,b,2,4)),()=>abre(box(a,b,2,4),Q),()=>abre(box(a,b,1,3,top-1),Q.slice(0,-1)),()=>abre(box(a,b,1,2),Q),()=>abre(nido(a,b,1),box(a,b,3,4),box(a,b,2,4))][i]()}
const SEC=[
{n:'Arranque',e:.2,I:0,t:['Tocá una idea corta y dejala respirar. Guardala: es la que vas a usar en todo el solo.','Repetila casi igual, para que se reconozca. El silencio también cuenta.'],pr:'Tres notas y mucho aire.'},
{n:'Desarrollo',e:.45,I:1,t:['Volvé a tu idea y cambiale una sola cosa: el final, el ritmo o una nota más arriba.','La misma idea otra vez, empezando desde una nota más aguda.'],pr:'Volvé a tu idea, un poco más arriba.'},
{n:'Subida',e:.72,I:1,f:1,t:['Frases más cortas y más seguidas, siempre hacia lo agudo. Acá van bien los ligados y los slides.','Seguí subiendo, sin llegar todavía a la nota más alta.'],pr:'Más notas, siempre hacia lo agudo.'},
{n:'Clímax',e:1,I:2,t:['Una nota aguda y larga, con bend o vibrato. Que llegue y se quede.','Sostené arriba. No hace falta correr: acá manda el sonido.'],pr:'Buscá la nota más aguda de la zona clara.'},
{n:'Cierre',e:.22,I:0,t:['Soltá. Volvé a la idea del principio y terminá en {T}, dejándola sonar.'],pr:'Soltá todo y volvé a la idea del principio.'}];
const LEN=[[1,1,1,1,1],[2,2,1,2,1]];
const R3=[[[0,2],[2,2],[4,4],[8,2],[10,2],[12,4],[16,2],[18,2],[20,2],[22,8]],[[2,2],[4,2],[6,2],[8,6],[18,2],[20,2],[22,2],[24,7]],[[0,3],[3,3],[6,2],[8,2],[10,6],[16,3],[19,3],[22,2],[24,7]]],R4=[[[0,14],[16,4],[20,11]],[[0,10],[12,2],[14,2],[16,14]],[[4,12],[16,6],[22,9]]],R1=[RH[0],RH[1],RH[4]];
let SO=null,selS=0,loopS=false,all=[];
/* mismo ritmo y mismo dibujo que la idea, corrido dentro de otra zona */
function vary(l,P,up,off,close){const g=m=>LAD.indexOf(m),o=l.map(e=>g(e.n.m)),pi=P.map(n=>g(n.m)),lo=pi[0],hi=pi[pi.length-1];let sh=up,bs=1e9;for(let q=-9;q<13;q++){const x=o.reduce((a,v)=>a+Math.max(0,lo-v-q,v+q-hi),0)*4+Math.abs(q-up);if(x<bs){bs=x;sh=q}}
 const a=l.map((e,k)=>{const w=o[k]+sh;let i=0;pi.forEach((v,x)=>{if(Math.abs(v-w)<Math.abs(pi[i]-w))i=x});return{...e,ok:0,go:0,t:'',x:'',P,n:P[i]}});
 a.forEach((e,k)=>{const c=ch(off+(e.b>>4)),i=P.indexOf(e.n);if(k<a.length-1){if(e.d>3&&kind(e.n.m,c)=='t')e.n=P[i?i-1:1];return}e.n=fin(P,a[k-1].n.m,c,close)});return encaja(orn(a,off,close),off)}
function embel(l,P){if(S.df.n<3)return l;return l.flatMap((e,k)=>{if(k==l.length-1||e.d<4||Math.random()>.65)return[e];const Q=e.P,i=Q.indexOf(e.n),h=e.d/2;return[{...e,d:h},{...e,b:e.b+h,d:h,n:Q[clamp(i+pick([-1,1]),0,Q.length-1)]}]})}
function compose(){tr_=TRE[LS()>14&&Math.random()<.65?1:0];const Q=S.df,n0=NN[Q.n],Z0=secP(0,0);let nb=0;const id=conBO(0,()=>gen(0,false,{P:Z0,RH:Q.n<3&&Q.f==1?R1:rhs(Math.min(8,NN[Math.max(1,Q.n-1)]),Q.f)}));SO=[];
 const U=Q.n==2&&Q.f==1?R3:rhs(Math.min(17,n0+(Q.n>1?3:1)),Q.f,24),T4=Q.n<3?R4:[...R4,...rhs(Math.max(5,n0-2),Q.f,12),...rhs(Math.max(5,n0-2),Q.f,12)],F=all4();
 LEN[S.len].forEach((n,sec)=>{for(let j=0;j<n;j++){const bo=md(nb++*4,NC());conBO(bo,()=>{let call,ans,P=secP(sec,j),V=P;
  if(sec==0){call=j?vary(id,P,0,0,false):id;ans=vary(id,P,0,2,true)}
  else if(sec==1){const P1=F&&!S.len?box(5,8,2,4):P;if(P1!=P)V=box(5,10,2,4);call=vary(embel(id,P),P1,1+j,0,false);ans=vary(embel(id,P),P,1+j,2,true)}
  else if(sec==2){const st=[-1,-1,1,1,1,1,2];call=gen(0,false,{P,RH:U,st,hi:1});ans=gen(2,false,{P,RH:U,st,hi:F?0:2});if(F){const a=travel(ans,tr_.tz,2,false);if(Math.max(...a.map(e=>e.m))<tr_.c2)ans=a;V=box(...tr_.v,1,5,tr_.c1)}}
  else if(sec==3){const top=P[P.length-1].m-(F?2:0);let k=0;do call=gen(0,false,{P,RH:T4,hi:5});while(++k<40&&Math.max(...call.map(e=>e.m))<top);if(Math.max(...call.map(e=>e.m))<top){const e=call.reduce((a,b)=>b.d>a.d?b:a),c=ch(e.b>>4),q=call.indexOf(e);e.n=[...P].reverse().find(n=>kind(n.m,c)!='t'&&vale(n.m,c))||e.n;e.ok=0;if(call[q+1])call[q+1].ok=0;orn(call,0,false)}ans=gen(2,true,{P,RH:j==n-1?T4:U,hi:4})}
  else{call=vary(id,P,0,0,false);ans=vary(id,P,0,2,true);const z=ans[ans.length-1],pv=ans[ans.length-2].n.m,L=byM(MAPN.filter(n=>n.m%12==TO()&&n.m>54&&P.some(q=>Math.abs(q.f-n.f)<4)&&vale(n.m,ch(3))&&kind(n.m,ch(3))!='t'));z.n=L.sort((a,b)=>Math.abs(a.m-pv)-Math.abs(b.m-pv))[0]||z.n;z.m=z.n.m;z.t='';z.x=S.tec.v&&S.df.t&&z.n.f?'v':'';z.d=32-z.b}
  SO.push({sec,j,call,ans,P:V,bo})})}})}
const curP=()=>{if(!SO)compose();return ph[cur.R]?.P||SO.find(x=>x.sec==curS()).P};
const curS=()=>run&&ph[cur.R]?.sec!=null?ph[cur.R].sec:selS,zn=()=>MAPN;
const seeA=()=>S.mode=='riff'?true:S.mode=='preg'?S.demo:S.mode=='solo'&&S.who=='ej',seeC=()=>S.mode=='preg'||S.mode=='riff'||(S.mode=='solo'&&S.who!='yo');
const part=(p,o)=>!p?.call||!seeC()?[]:o<32?p.call:seeA()?p.ans:[];
let R0=0,ph={},force=false,hold=false,base=null,phase=0;
function round(R){ // prepara la ronda R
 const bo=md(R*4,NC());
 if(S.mode=='base'){ph[R]={bo};return}
 if(S.mode=='riff'){ph[R]=rondaR(bo);return}
 if(S.mode=='solo'){if(!SO)compose();const l=serie();ph[R]=l[R%l.length];return}
 if(S.mode=='libre'){const l=CON.filter(c=>c[2]<=S.lvl),o=ph[R-1];ph[R]={bo,con:o&&R%2&&!force?o.con:pick(l.filter(c=>!o||c!==o.con))};force=false;return}
 conBO(bo,()=>{if(!base||force||(phase>2&&!hold)){if(S.up&&phase>2&&!force&&S.dif<10)setDif(S.dif+1);base=newBase();phase=0;force=false}
 const k=phase++%3,call=encaja(base,0);ph[R]={bo,k,call,ans:k==0?encaja(call,2):k==1?ending(call):newAns()}})}
const serie=()=>loopS?SO.filter(x=>x.sec==selS):SO,rondaR=bo=>conBO(bo,()=>({bo,call:armar(S.riff,0),ans:armar(S.riff,2)}));
/* el acorde que sigue, aunque la vuelta próxima arranque en otro compás */
const sig=b=>{if(b<3||!run)return[cn(b+1),ch(b+1)];const bo=S.mode=='solo'&&SO?serie()[(cur.R+1)%serie().length].bo:BO+4;return conBO(bo,()=>[cn(0),ch(0)])};

/* ---------- sonido ---------- */
let C,bus={},cache={},noise,srcs=new Set;
function audio(){if(C){C.resume();return}
 C=new(window.AudioContext||window.webkitAudioContext)();const G=v=>{const g=C.createGain();g.gain.value=v;return g},F=(t,f,g=0,q=.7)=>{const b=C.createBiquadFilter();b.type=t;b.frequency.value=f;b.gain.value=g;b.Q.value=q;return b},sh=k=>{const w=C.createWaveShaper(),c=new Float32Array(2048);for(let i=0;i<2048;i++)c[i]=Math.tanh(k*(i/1023.5-1));w.curve=c;w.oversample='4x';return w};
 const comp=C.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=4;bus.out=G(.9);bus.out.connect(comp).connect(C.destination);
 const len=C.sampleRate*3.4|0,ir=C.createBuffer(2,len,C.sampleRate);for(let c=0;c<2;c++){const a=ir.getChannelData(c);let l=0;for(let i=0;i<len;i++){const x=i/len;l+=(1-.75*x)*((Math.random()*2-1)-l);a[i]=l*(1-x)**3.2}}
 const cv=C.createConvolver();cv.buffer=ir;const wet=G(.5);cv.connect(wet).connect(bus.out);
 const dl=C.createDelay(2),fb=G(.38),dlp=F('lowpass',2400);dl.connect(dlp).connect(fb).connect(dl);dlp.connect(bus.out);dlp.connect(cv);bus.dl=dl;
 noise=C.createBuffer(1,C.sampleRate*2,C.sampleRate);{const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
 for(const k of'labdc'){bus[k]=G(0);bus[k].connect(bus.out)}
 const snd=(f,to,v)=>{const g=G(v);f.connect(g).connect(to)};snd(bus.l,dl,.34);snd(bus.l,cv,.38);snd(bus.a,cv,.42);snd(bus.c,cv,.42);snd(bus.d,cv,.2);
 bus.li=G(1);bus.li.connect(F('highpass',160)).connect(sh(7)).connect(F('peaking',1100,4,.8)).connect(F('lowpass',3200)).connect(G(.3)).connect(bus.l);
 bus.wi=G(1);bus.wi.connect(F('highpass',90)).connect(sh(18)).connect(F('lowpass',2600)).connect(G(.2)).connect(bus.a);
 bus.ci=G(.55);bus.ci.connect(F('lowpass',5200)).connect(bus.c);snd(bus.ci,dl,.12);
 bus.cr=G(.8);const c1=G(.34);bus.cr.connect(F('highpass',110)).connect(sh(4)).connect(F('lowpass',3400)).connect(c1).connect(bus.c);snd(c1,dl,.12);
 bus.hv=G(1);const c2=G(.2);bus.hv.connect(F('highpass',95)).connect(F('peaking',750,5,.7)).connect(sh(26)).connect(F('peaking',420,-4,.8)).connect(F('lowpass',3900)).connect(c2).connect(bus.c);snd(c2,dl,.05);
 bus.pd=F('lowpass',1000);bus.pd.connect(G(.16)).connect(bus.a);
 /* nodos encadenados con connect devuelven el destino, así que cada entrada queda en su variable */
 sync();vols()}
const sync=()=>{if(C)bus.dl.delayTime.setTargetAtTime(Math.min(1.9,45/S.bpm),C.currentTime,.05)};
const vols=()=>{if(C)for(const k of'labdc')bus[k].gain.setTargetAtTime((S.vol[k]/100)**1.6,C.currentTime,.03)};
function buf(m,T,br){const key=m+'|'+T;if(cache[key])return cache[key];const sr=C.sampleRate,per=sr/hz(m),n=sr*Math.min(T*.6,9)|0,y=new Float32Array(n),x=per-.5,D=Math.floor(x),fr=x-D,g=10**(-3*per/(sr*T)),P=Math.ceil(per),pk=Math.round(per*.16),e=new Float32Array(P);
 let l=0;for(let i=0;i<P;i++){l+=br*((Math.random()*2-1)-l);e[i]=l}
 for(let i=0;i<n;i++){const v=i<P?e[i]-(i>=pk?e[i-pk]*.7:0):0,a=i<D?0:y[i-D],b=i<D+1?0:y[i-D-1],c=i<D+2?0:y[i-D-2];y[i]=v+g*.5*((1-fr)*(a+b)+fr*(b+c))}
 let mx=0;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(y[i]));for(let i=0;i<n;i++)y[i]*=.8/mx;
 const b=C.createBuffer(1,n,sr);b.copyToChannel(y,0);return cache[key]=b}
const hz=m=>440*2**((m-69)/12),reg=s=>{srcs.add(s);s.onended=()=>srcs.delete(s);return s};
function str(m,t,d,v,to,T,br,vib){const s=reg(C.createBufferSource()),g=C.createGain();s.buffer=buf(m,T,br);g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+d);g.gain.linearRampToValueAtTime(0,t+d+.1);
 if(vib){const o=reg(C.createOscillator()),a=C.createGain();o.frequency.value=5.1;a.gain.setValueAtTime(0,t+.3);a.gain.linearRampToValueAtTime(.0075,t+.9);o.connect(a).connect(s.playbackRate);o.start(t);o.stop(t+d+.1)}
 s.connect(g).connect(to);s.start(t);s.stop(t+d+.12)}
const lead=(m,t,d)=>str(m,t,d,.9,bus.li,16,.6,d>.5);
/* en blues las corcheas van con balanceo: la segunda llega tarde */
const W_=b=>{if(!GE[S.song.g].sw||Math.abs(b-Math.round(b))>.01)return b;const i=Math.round(b),x=md(i,4);return i-x+(x<2?x*4/3:8/3+(x-2)*2/3)};
function chain(l,k,t,sp,to=bus.li){const a=l[k],B=a.n.m,R=m=>2**((m-B)/12);let j=k;while(l[j+1]?.t)j++;const E=t+(W_(l[j].b+l[j].d)-W_(a.b))*sp*.97,s=reg(C.createBufferSource()),g=C.createGain(),pr=s.playbackRate;
 s.buffer=buf(B,16,.6);pr.setValueAtTime(1,t);g.gain.setValueAtTime(.9,t);
 for(let i=k;i<=j;i++){const e=l[i],T=t+(W_(e.b)-W_(a.b))*sp,Z=i==j?E:t+(W_(l[i+1].b)-W_(a.b))*sp;
  if(i>k){if(e.t=='s'){pr.setValueAtTime(R(l[i-1].m),T-.11);pr.linearRampToValueAtTime(R(e.n.m),T)}else{pr.setValueAtTime(R(e.n.m),T);g.gain.setValueAtTime(e.t=='h'?.86:.8,T)}}
  let V=T+.3;if(e.x=='b'){const u=Math.min(.42,e.d*sp*.35);pr.setValueAtTime(R(e.n.m),T+.09);pr.linearRampToValueAtTime(R(e.m),T+.09+u);V=T+.25+u}
  if((e.x=='v'||(e.x=='b'&&S.tec.v))&&Z-V>.25){const o=reg(C.createOscillator()),q=C.createGain();o.frequency.value=5.2;q.gain.setValueAtTime(0,V);q.gain.linearRampToValueAtTime(.013*R(e.m),V+.35);o.connect(q).connect(pr);o.start(V);o.stop(Z)}}
 g.gain.setValueAtTime(j==k?.9:.8,E);g.gain.linearRampToValueAtTime(0,E+.1);s.connect(g).connect(to);s.start(t);s.stop(E+.12)}
function osc(ty,f0,f1,t,d,v,to,cut,at=.005){const o=reg(C.createOscillator()),g=C.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);if(f1!=f0)o.frequency.exponentialRampToValueAtTime(f1,t+d*.5);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(.001,t+d);let x=o;if(cut){const f=C.createBiquadFilter();f.frequency.value=cut;x=o.connect(f)}x.connect(g).connect(to);o.start(t);o.stop(t+d+.02)}
function nz(t,d,v,ty,f){const s=reg(C.createBufferSource()),g=C.createGain(),q=C.createBiquadFilter();s.buffer=noise;q.type=ty;q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(bus.d);s.start(t);s.stop(t+d)}
function pad(c,t,d,v=1){if(!v)return;for(const m of c.p)for(const z of[-5,6]){const o=reg(C.createOscillator()),g=C.createGain();o.type='sawtooth';o.frequency.value=hz(m);o.detune.value=z;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2*v,t+d*.3);g.gain.setValueAtTime(.2*v,t+d*.85);g.gain.linearRampToValueAtTime(0,t+d*1.15);o.connect(g).connect(bus.pd);o.start(t);o.stop(t+d*1.15+.02)}}
const LO=[40,45,50,55,59,64],GOL='RKXB4321OMQZ',patr=()=>S.song.p||PT[GE[S.song.g].p],gb=()=>({limpia:bus.ci,crunch:bus.cr,pesada:bus.hv})[S.snd=='auto'?GE[S.song.g].snd:S.snd];
/* qué cuerdas y trastes toca cada golpe; o: orden en que las recorre la púa */
function golpe(k,i,b){const f=shape(b)[1],c=ch(b),on=[0,1,2,3,4,5].filter(x=>f[x]>=0);if(k=='.')return[];if('OMQZ'.includes(k)){const n0=md(c.r-4),x=n0>7?1:0,n=x?md(c.r-9):n0,v=c.fi-5;return k=='O'?[[x,n],[x+1,n+v],[x+2,n+2]]:[[x,n],[x+1,n+(k=='Z'?4:v)]]}
 if('RXK'.includes(k))return(i%2?on.slice(-4).reverse():k=='K'?on.slice(-4):on).map(x=>[x,f[x]]);const x=k=='B'?on[0]:6-k;return f[x]>=0?[[x,f[x]]]:[]}
function hit(b,i,t,sp){const P=patr(),k=P[i];if(k=='.')return;let j=i+1;while(j<16&&P[j]=='.')j++;if(!'RXKOMQZ'.includes(k)){j=i+1;while(j<16&&!'RXKOMQZ'.includes(P[j]))j++}const d=(W_(j)-W_(i))*sp*.98,to=gb(),hv=to==bus.hv?.8:1,l=golpe(k,i,b),up=i%2;
 l.forEach(([x,f],n)=>{const m=LO[x]+f;if(k=='R')str(m,t+n*(up?.008:.014),d,(up?.26:.34)*hv,to,6,.5);else if(k=='K')str(m,t+n*.007,Math.min(d,.16),.4,to,2.2,.6);else if(k=='X')str(m,t+n*.005,.07,.42*hv,to,.25,.5);else if(k=='O')str(m,t+n*.005,d,.42*hv,to,7,.55);else if(k=='M')str(m,t+n*.003,Math.min(.1,d),.66*hv,to,.28,.4);else if(k=='Q'||k=='Z')str(m,t+n*.004,d*.86,.46,to,3,.5);else str(m,t,d,k=='B'?.62:.5,to,6,.5)});if(k=='X')nz(t,.03,.05,'bandpass',1800)}
const VB={r:()=>0,3:c=>c.te,5:c=>c.fi,7:()=>10,8:()=>12};
/* riff de la fábrica, si la banda lo toca: se arma de a dos compases */
let RL=[];
function band(st,t,sp){const i=st&15,b=(st>>4)&3,R=st>>6,c=ch(b),g=GE[S.song.g],X=S.mode=='solo'?SEC[ph[R].sec]:null,I=X?X.I:S.int==3?Math.min(2,(R%6)>>1):S.int,V=k=>g[k]?g[k][i]:'.';
 if(!i){pad(c,t,sp*16,I<1?Math.max(.5,g.pad):g.pad);if(I<1)osc('triangle',hz(c.b+12),hz(c.b+12),t,sp*15,.4,bus.b,400,.03);if(I>1&&g.wi)for(const z of[12,12+c.fi,24])str(c.b+z,t,sp*15.4,.5*g.wi,bus.wi,9,.6)}
 if(S.mode=='riff'||(S.song.rf&&S.mode!='base')){const rf=S.mode=='riff'?S.riff:S.song.rf;if(!(st&31)||!RL.length)RL=armar(rf,(st>>5&1)*2);if(S.mode!='riff'||!S.call)RL.forEach((e,k)=>{if(Math.floor(e.b+.001)==(st&31))tocaR(RL,k,t+(W_(e.b)-W_(st&31))*sp,sp)})}else hit(b,i,t,sp);
 if(I<1)return;
 {const B=b==3&&g.b4||g.b,k=B[i];if(k!='.'){let j=i+1;while(j<16&&B[j]=='.')j++;const d=Math.min(W_(j)-W_(i),7)*sp*.9,n=c.b+VB[k](c);osc('sawtooth',hz(n),hz(n),t,d*1.3,.4,bus.b,420,.01);osc('triangle',hz(n+12),hz(n+12),t,d*1.2,.3,bus.b,700,.01)}}
 const llena=b==3&&(I>1||X?.f)&&i>11&&g.s;{const K=(b%2&&g.k2||g.k)[i];if(K!='.')osc('sine',135,42,t,.28,K=='x'?.85:.5,bus.d)}
 if(!llena){const K=V('s');if(K&&K!='.'){const v=K=='x'?1:.3;nz(t,.3*(v<1?.4:1),.4*v,'highpass',1200);osc('triangle',195,140,t,.16,.4*v,bus.d)}}
 else if(i%2==0||sp>.17){osc('sine',[220,190,150,120][i-12],70,t,.25,.6,bus.d);nz(t,.08,.15,'highpass',1500)}
 {const K=V('h');if(K&&K!='.')nz(t,I>1&&g.wi?.2:.05,K=='x'?.1:.055,'highpass',I>1&&g.wi?6000:8000)}
 if(!i&&!b&&I>1)nz(t,1.9,.22,'highpass',4200)}

/* ---------- reloj ---------- */
let end=null;function finale(t){const c=acorde(casa());pad(c,t,5);osc('triangle',hz(c.b+12),hz(c.b+12),t,5,.45,bus.b,400,.02);versiones(c.id,CF)[0][1].forEach((f,x)=>{if(f>=0)str(LO[x]+f,t+x*.07,5,.5,bus.ci,6,.5)});nz(t,1.9,.14,'highpass',4500)}
let run=false,tm,nt,st=0,cnt=0,q=[],cur={b:0,R:-1,i:0},mark=null,rec=[],act=null;
function tick(){const look=document.hidden?1.7:.16;while(run&&nt<C.currentTime+look){const sp=15/S.bpm;
  if(cnt){osc('triangle',cnt==4?1500:1100,cnt==4?1500:1100,nt,.06,.3,bus.out);q.push({t:nt,c:5-cnt});nt+=sp*4;cnt--;continue}
  if(S.mode=='solo'&&!loopS&&st>=LEN[S.len].reduce((a,b)=>a+b)*64){if(end==null){finale(nt);end=nt+5.5;q.push({t:nt,f:1})}break}
  if(!(st&63))round(st>>6);const p=ph[st>>6],o=st&63,ts=nt+(W_(st)-st)*sp,bo0=BO;BO=p.bo;
  if(S.mode=='libre'&&jam)jamStep(st,ts,sp);
  if(S.mode!='riff'){const l=part(p,o),k=l.findIndex(e=>Math.floor(e.b+.001)==(o&31));if(k>=0&&!l[k].t)chain(l,k,nt+(W_(l[k].b)-(o&31))*sp,sp)}
  band(st,ts,sp);BO=bo0;q.push({t:ts,s:st,sp});nt+=sp;st++}if(end!=null&&C.currentTime>end)stop(true)}
function frame(){if(!run)return;const now=C.currentTime-(C.outputLatency||0);while(q[0]&&q[0].t<=now){const x=q.shift();if(x.n){act=x;dots();tabOn()}else if(x.c)$('play').textContent=x.c;else if(x.f){mark=null;act=null;moon(-1);{const i=S.song.c.indexOf(casa());BO=i<0?BO:i&~3;cur.b=i<0?cur.b:i&3}cur.R=-1;recap();sky();dots();tabOn();arcP(1e3)}else{if(!mark)$('play').textContent='Parar';mark=x;onStep(x.s)}}
 if(mark){const z=clamp((now-mark.t)/mark.sp,0,1);moon((mark.s&63)+z);if(S.mode=='solo')arcP((mark.s+z)/64)}requestAnimationFrame(frame)}
function start(){audio();jf=0;jr=0;jl=4;end=null;all=[];still();for(const m of new Set((S.mode=='solo'?SO.flatMap(x=>[...x.call,...x.ans]):S.mode=='preg'?base:[]).map(e=>e.n.m)))buf(m,16,.6);run=true;unsolo();st=0;ph={};phase=0;cnt=4;q=[];mark=null;rec=[];nt=C.currentTime+.15;$('play').textContent='…';tm=setInterval(tick,25);tick();requestAnimationFrame(frame)}
function stop(done){run=false;end=null;clearInterval(tm);for(const s of srcs)try{s.stop()}catch(e){}srcs.clear();mark=null;act=null;rec=[];cur={b:0,R:-1,i:0};BO=0;RL=[];still();quieto();$('play').textContent='Empezar';if(done!==true)idle();arc();sky();sheet();moon(-1);dots();tab()}
function still(){ph={};if(S.mode=='solo'){if(!SO)compose();ph[-1]=SO.find(x=>x.sec==selS);BO=ph[-1].bo}if(S.mode=='preg'){BO=0;base??=newBase();ph[-1]={bo:0,k:1,call:base,ans:ending(base)}}if(S.mode=='riff')ph[-1]=rondaR(BO)}
/* con la banda parada, qué acorde muestra el mapa */
function quieto(){if(S.mode=='base'){sel=Math.min(sel,NC()-1);BO=sel&~3;cur.b=sel&3;return}const i=[0,1,2,3].findIndex(b=>cid(b)==casa());cur.b=i<0?0:i}
function onStep(s){const R=s>>6,o=s&63,b=o>>4,i=o&15,nr=R!=cur.R,nb=b!=cur.b||nr,p=ph[R];
 let fb='';if(nr){if(S.mode=='preg'&&rec.length){const z=rec[rec.length-1],c=ch(z.o>>4);fb=`Terminaste en ${NOM[z.m%12]} sobre ${c.n}: ${IV[iv(z.m,c)]}, ${({r:'reposo. Suena cerrada.',c:'color. Queda flotando.',t:'tensión. Quedó pidiendo algo: después de esa, bajá un traste.'})[kind(z.m,c)]}`}const p0=ph[R-1];if(S.mode=='preg'&&p0?.k==0&&rec.length>1&&!S.demo){const a=p0.call.map(e=>e.m%12),q=rec.map(e=>e.m%12),D=Array.from({length:a.length+1},()=>Array(q.length+1).fill(0));a.forEach((x,i)=>q.forEach((y,j)=>D[i+1][j+1]=x==y?D[i][j]+1:Math.max(D[i][j+1],D[i+1][j])));const h=D[a.length][q.length];fb=h==a.length?`Te salieron las ${h} notas, en orden.`:`Te salieron ${h} de ${a.length} notas en orden.`}rec=[];BO=p.bo}
 cur={b,R,i};const a0=act;act=null;
 {const k=(o&31)+.5;act=part(p,o).find(e=>e.b<=k&&k<e.b+e.d)||(a0?.t2&&mark.t<a0.end-.02?a0:null)}
 if(S.mode=='solo'){const z=SEC[p.sec],T=z.t[p.j%z.t.length],nx=ph[R+1]||(!loopS&&SO&&SO[R+1]);
  const T2=T.replace('{T}',nm(TO()));if(nr){arcS();tell(S.who=='turno'?z.n+': escuchá una idea':z.n,T2)}if(S.who=='turno'&&o==32)tell(z.n+': te toca',T2);
  if(o==48&&!loopS&&nx&&nx.sec!=p.sec)tell('En un compás: '+SEC[nx.sec].n,SEC[nx.sec].pr);if(o==48&&!loopS&&!nx)tell('Último compás',`Buscá ${nm(TO())} y dejala sonar hasta el acorde final.`)}
 if(S.mode=='preg'&&p.call){
  if(nr)tell('Escuchá la pregunta',fb||'Fijate en el ritmo y en qué nota termina.');
  if(o==32||(nr&&o>32)){const z=p.ans[p.ans.length-1],c=ch(2+(z.b>>4)),w=`${NOM[z.m%12]}, ${IV[iv(z.m,c)]} de ${c.n}`;
   tell(['Te toca: imitala','Te toca: cambiale el final','Te toca: contestá con la tuya'][p.k],S.demo?['Se repite tal cual, pero los acordes de abajo cambiaron: escuchá cómo cambia la sensación.',`Empieza igual y termina en ${w}.`,`Una idea nueva que cierra en ${w}.`][p.k]:['Misma frase, mismo ritmo. No importa si te falta alguna nota.','Mismo comienzo. La última nota, en un punto de reposo.','Pocas notas. Dejá un silencio y terminá en reposo.'][p.k])}}
 if(S.mode=='libre'&&nr&&p.con&&(ph[R-1]?.con!==p.con))tell(p.con[0],p.con[1]);
 if(nr)sheet();if(S.mode=='base')now(ix(b),i);if(nr&&S.mode=='riff')rfU();if(nr||o==32)tab();else if(a0!==act)tabOn();if(nb)sky();if(nb||a0!==act||i==12)dots()}
const tell=(a,b)=>{$('s1').textContent=a;$('s2').textContent=b};
function recap(){let x='¿Se reconocía tu idea al volver? ¿Dejaste silencios? ¿La nota más aguda llegó recién en el clímax? Si alguna fue no, practicá esa parte sola.';
 if(all.length>5){const h=all.reduce((a,b)=>b.m>a.m?b:a),l=all[all.length-1];x=`Tu nota más aguda fue ${NOM[h.m%12]}, en ${SEC[h.sec].n.toLowerCase()}${h.sec==3?': justo donde tiene que estar':': probá guardarla para el clímax'}. Terminaste en ${NOM[l.m%12]}${l.m%12==TO()?', en casa':'; para cerrar del todo, buscá '+nm(TO())}.`}
 tell('Terminó el solo',x)}
function idle(){if(S.mode=='solo')return tell(SEC[selS].n,SEC[selS].t[0].replace('{T}',nm(TO())));if(S.mode=='base')return tell(S.song.n,S.song.t||'Todo lo demás se ajusta a estos acordes: el mapa, las frases, el solo y los riffs.');if(S.mode=='riff')return tell('Fábrica de riffs','Cambiá una pieza por vez hasta que aparezca algo tuyo. Después, zapá encima.');S.mode=='preg'?tell('Pregunta y respuesta','La página toca dos compases y te deja dos para contestar.'):tell('Zapada libre','Tocá donde quieras, acá o en tu guitarra.')}

/* ---------- acordes del compás ---------- */
function sky(){const b=cur.b;$('cn').textContent=cn(b);$('cx').textContent='después, '+sig(b)[0];[...$('bars').children].forEach((e,i)=>e.classList.toggle('now',i==b))}
function sheet(){const n=NC();$('bars').innerHTML=[0,1,2,3].slice(0,Math.max(n<4?n:4,run||S.mode!='base'?4:1)).map(b=>`<button data-b="${b}"><u><b></b></u>${cn(b)}</button>`).join('')+(n>4&&!run&&S.mode=='libre'?`<button data-p="1" aria-label="Compases ${ix(0)+1} a ${ix(3)+1} de ${n}. Ver los que siguen">›</button>`:'');sky()}
function moon(o){[...$('bars').querySelectorAll('u b')].forEach((e,b)=>e.style.width=o<0?0:clamp((o-b*16)/16,0,1)*100+'%')}
$('bars').onclick=e=>{const k=e.target.closest('button');if(!k)return;if(k.dataset.p){BO=BO+4>=NC()?0:BO+4;cur.b=0;sheet();dots();$('s2').textContent=`Compases ${ix(0)+1} a ${ix(3)+1} de ${NC()}.`;$('bars').querySelector('[data-p]').focus();return}const b=+k.dataset.b;if(S.mode=='base'){if(run)return;sel=ix(b);quieto();strum(sel);ui();sheet();return}if(run)return;audio();cur.b=b;const c=ch(b),t=C.currentTime+.02;pad(c,t,2.4);shape(b)[1].map((f,x)=>f<0?0:LO[x]+f).filter(Boolean).forEach((m,i)=>str(m,t+i*.14,2,.5,bus.ci,5,.5));sky();dots();$('s2').textContent=`${cn(b)}: las cuerdas bajan en las notas de este acorde.`};

/* ---------- improvisación de la página ---------- */
let jam=false,jf=0,jr=0,jl=4,jn=null;
const near=(n,c)=>MP(c).filter(z=>z!=n&&Math.abs(z.s-n.s)<2&&Math.abs(z.f-n.f)<4);
function jamStep(st,t,sp){if(st%2||st<jf)return;if(jr>0){jr-=2;return}if(Math.random()<.18)return;const c=ch((st>>4)&3),end=jl<2,pk=l=>{const w=l.map(z=>{const k=kind(z.m,c);return(end?(k=='r'?9:k=='c'?2:.05):k=='r'?2:k=='c'?3:.6)*(z.s>4?.35:1)*(jn&&z.m==jn.m?.2:1)});let x=Math.random()*w.reduce((a,b)=>a+b,0),i=0;while(i<l.length-1&&(x-=w[i])>0)i++;return l[i]};
 const N0=jn?near(jn,c):[],n=N0.length?pk(N0):pk(MP(c).filter(z=>z.s>2&&z.s<5&&z.f>4&&z.f<9)),b0=st&3,d=end?pick([8,10,12]):pick([2,2,2,4,4,6]),x=d>5&&S.tec.v&&n.f?'v':'',l=[{b:b0,d,n,m:n.m,t:'',x}];jn=n;
 if(!end&&d<5&&S.tec.s&&n.f&&Math.random()<.18){const z=MP(c).filter(y=>y.f&&y.s==n.s&&Math.abs(y.f-n.f)>2&&Math.abs(y.f-n.f)<6&&kind(y.m,c)!='t');if(z.length){const y=pick(z);l.push({b:b0+d,d:4,n:y,m:y.m,t:'s',x:''});jn=y}}
 if(l.length<2&&!end&&d<5){const z=near(n,c).filter(y=>y.s==n.s&&kind(y.m,c)!='t'&&(y.f>n.f?S.tec.h:S.tec.p));if(z.length&&Math.random()<.35){const y=pick(z),e={b:b0+d,d:2,n:y,m:y.m,t:y.f>n.f?'h':'p',x:''};l.push(e);jn=y}}
 chain(l,0,t,sp);for(const e of l)q.push({...e,t2:1,end:t+(W_(e.b+Math.min(e.d,5))-W_(b0))*sp,t:t+(W_(e.b)-W_(b0))*sp,x:e.x,k:e.t});q.sort((a,b)=>a.t-b.t);jf=st+l.reduce((a,e)=>a+e.d,0);if(--jl<1){jl=3+Math.random()*5|0;jr=8+Math.random()*10|0}}

/* ---------- tablatura ---------- */
let TL=[];const wave=(x,y,w)=>{let d=`M${x} ${y}`;for(let i=0;i<Math.max(2,Math.floor(w/7));i++)d+=`q3.5 ${i%2?6:-6} 7 0`;return d};
function tab(){const p=ph[cur.R],box=$('tb');box.hidden=!seeC();const RI=S.mode=='riff';box.style.display=box.hidden?'none':'';if(box.hidden||!p?.call)return;const me=run&&mark&&(mark.s&63)>=32,ans=me&&seeA();TL=ans?p.ans:p.call;
 $('th').textContent=RI?(me?'Compases 3 y 4':'Compases 1 y 2')+(S.riff.sg?', sobre '+cn(me?2:0)+' y '+cn(me?3:1):''):S.ear?'De oído: tablatura tapada':S.mode=='solo'?(me&&!ans?'La idea, para recordarla':SEC[p.sec].n+(ans?', segunda mitad':'')):ans?'Una respuesta':me?'La pregunta, para recordarla':'La frase';$('solo').style.visibility=$('slow').style.visibility=run?'hidden':'';$('dd').textContent=S.ear||RI?'':TL.length+' notas';
 const hw=e=>e.n.f>9?11:8;const oi_=S.ear&&!RI;let w=$('ts').clientWidth;if(!oi_)w=Math.round(Math.max(w,Math.min(1100,26+32*Math.max(...TL.map((e,k)=>k?(hw(e)+hw(TL[k-1])+2.5)/(e.b-TL[k-1].b):0)))));$('tab').style.width=w+'px';const X=b=>16+b*(w-26)/32,L=s=>34+(s-1)*16;$('tab').setAttribute('viewBox',`0 0 ${w} 142`);$('tab').classList.toggle('dim',me&&!ans);$('tab').classList.toggle('ri',RI);let h='';
 for(let s=1;s<7;s++)h+=`<line class="ln" x1="0" x2="${w}" y1="${L(s)}" y2="${L(s)}"/>`;for(const b of[0,16,32]){const x=b==32?w-1:b?X(b)-12:1;h+=`<line class="ln" x1="${x}" x2="${x}" y1="${L(1)}" y2="${L(6)}"/>`}
 for(let b=0;b<32;b+=4)h+=`<text class="ct" x="${X(b)}" y="138">${b/4%4+1}</text>`;
 if(!oi_)TL.forEach((e,k)=>{const x=X(e.b),y=L(e.n.s),q=TL[k-1],xe=X(e.b+e.d)-12,bw=hw(e);
  if(RI){const sx=e.pc?[[0,e.n.f],[1,e.n.f+e.q5-5],[2,e.n.f+(e.n.s==4?3:e.n.s==3?3:2)]].filter(([a])=>e.n.s-a>0):[[0,e.n.f]];h+=`<g id="t${k}" class="${e.mu?'mu':''}${e.id==nsel&&!run?' se':''}" data-e="${e.id}"><rect class="hi" x="${x-Math.max(bw,11)}" y="20" width="${Math.max(bw,11)*2}" height="106"/>`+sx.map(([a,f])=>`<rect class="bx" x="${x-bw}" y="${L(e.n.s-a)-9}" width="${bw*2}" height="18" rx="4"/><text class="nu" x="${x}" y="${L(e.n.s-a)+5.5}">${e.mu?'·':f}</text>`).join('')+'</g>'+(()=>{const ap=z=>z&&z.pm&&!z.mu;if(!ap(e)||ap(q))return'';let j=k;while(ap(TL[j+1]))j++;return`<text class="sm" x="${x}" y="22">PM</text>`+(j>k?`<path class="mk" stroke-dasharray="4 4" style="stroke-width:1.5" d="M${x+14} 18H${X(TL[j].b)+8}v5"/>`:'')})()}else h+=`<g id="t${k}"><rect class="bx" x="${x-bw}" y="${y-9}" width="${bw*2}" height="18" rx="${Math.min(5,bw/2)}"/><text class="nu" x="${x}" y="${y+(bw<5.5?4.6:5.5)}"${bw<5.5?' style="font-size:13px"':''}>${e.n.f}</text></g>`;
  if(e.t){const a=X(q.b)+9,z=x-9,m=(a+z)/2;h+=e.t=='s'?`<path class="mk" d="M${a+1} ${y+(q.n.f<e.n.f?5:-5)}L${z-1} ${y+(q.n.f<e.n.f?-5:5)}"/>`:`<path class="mk" d="M${a-5} ${y-10}Q${m} ${y-20} ${z+5} ${y-10}"/><text class="sm" x="${m}" y="${y-17}">${e.t}</text>`}
  if(e.x=='b')h+=`<path class="mk" d="M${x+10} ${y}C${x+24} ${y} ${x+26} ${y-6} ${x+26} ${y-17}M${x+21} ${y-13}l5 -6l5 6"/><text class="sm" x="${x+56}" y="${y-9}">1 tono</text>`;
  if(e.x=='v'&&!TL[k+1]?.t&&xe-x>26)h+=`<path class="mk" d="${wave(x+12,y,Math.min(70,xe-x-12))}"/>`;else if(e.x=='v')h+=`<path class="mk" d="${wave(x+12,y+9,14)}"/>`});
 $('tab').innerHTML=h;tabOn()}
function tabOn(){document.querySelectorAll('#tab .on').forEach(e=>e.classList.remove('on'));const k=TL.indexOf(act);if(k>=0){$('t'+k)?.classList.add('on');const R=$('ts');if(R.scrollWidth>R.clientWidth+4)R.scrollLeft=16+act.b*(R.scrollWidth-26)/32-R.clientWidth/2}}
let tms=[];function unsolo(){tms.forEach(clearTimeout);tms=[];for(const s of srcs)try{s.stop()}catch(e){}srcs.clear();act=null}
function playAlone(l,sp,at=0){const t=C.currentTime+.06+at;l.forEach((e,k)=>{if(!e.t)e.rf?tocaR(l,k,t+W_(e.b)*sp,sp):chain(l,k,t+W_(e.b)*sp,sp);tms.push(setTimeout(()=>{act=e;tabOn();dots()},(at+.06+W_(e.b)*sp)*1000))});const z=l[l.length-1];tms.push(setTimeout(()=>{act=null;tabOn();dots()},(at+(z.b+z.d)*sp)*1000))}
$('solo').onclick=()=>{audio();unsolo();playAlone(TL,15/S.bpm)};$('slow').onclick=()=>{audio();unsolo();playAlone(TL,25/S.bpm)};

/* ---------- técnicas ---------- */
const G5={s:3,f:5,m:60},G7={s:3,f:7,m:62},E=(b,d,n,t='',x='',m=n.m)=>({b,d,n,t,x,m,ok:1});
const TC=[['h','Hammer-on','Ligado ascendente. Tocás el 5 con púa y martillás el 7 con otro dedo, sin volver a tocar la cuerda. En algunas tablaturas aparece como 5-(7).','5','7','<path d="M44 20Q75 2 106 20"/>',[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'h')]]],
['p','Pull-off','Ligado descendente. Con los dos dedos puestos, tocás el 7 y lo soltás tirando apenas la cuerda hacia abajo: suena el 5 solo.','7','5','<path d="M44 20Q75 2 106 20"/>',[[E(0,4,G7),E(4,7,G5)],[E(0,4,G7),E(4,7,G5,'p')]]],
['s','Slide','Tocás el 5 y arrastrás el mismo dedo hasta el 7 sin aflojar la presión. Se oye el recorrido.','5','7','<path d="M56 38L94 22"/>',[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'s')]]],
['b','Bend','Tocás el 7 y empujás la cuerda hacia arriba hasta que suene como el 9. Usá tres dedos juntos para tener fuerza y afiná de oído.','7','','<path d="M52 30C74 30 78 24 78 8M72 13l6 -7l6 7"/>',[[E(0,8,G7)],[E(0,11,G7,'','b',64)]]],
['v','Vibrato','Con la nota sonando, hacé bends chiquitos y parejos, siempre volviendo al punto de partida. Lento, en balada.','7','',`<path d="${wave(52,30,70)}"/>`,[[E(0,8,G7)],[E(0,12,G7,'','v')]]]];
function tecs(){$('tl').innerHTML=TC.map(([k,n,d,a,b,g])=>`<div><h3>${n}</h3><svg viewBox="0 0 150 54" aria-hidden="true"><line x1="0" x2="150" y1="30" y2="30"/><rect x="27" y="18" width="22" height="24"/><text x="38" y="37">${a}</text>${b?`<rect x="101" y="18" width="22" height="24"/><text x="112" y="37">${b}</text>`:''}${g}</svg><p>${d}</p><button data-k="${k}">Escuchar la diferencia</button></div>`).join('');$('tk').innerHTML=TC.map(([k,n])=>`<label class="ck"><input type="checkbox" id="c${k}" data-k="${k}"${S.tec[k]?' checked':''}>${n}</label>`).join('')}
$('tl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(run)stop();audio();unsolo();const x=TC.find(t=>t[0]==b.dataset.k),z=x[6][0].at(-1),sp=.14;playAlone(x[6][0],sp);playAlone(x[6][1],sp,(z.b+z.d)*sp+.7)};
$('tk').onchange=e=>{const k=e.target.dataset.k;if(!k)return;S.tec[k]=e.target.checked?1:0;save();SO=null;if(run)force=true;else{base=null;still();sheet();tab()}};
tecs();

/* ---------- el mar ---------- */
const TN={h:'hammer-on',p:'pull-off',s:'slide'},NT=$('nt');NT.innerHTML=ALL.map(n=>`<button data-i="${n.i}"><i></i></button>`).join('');const EL=[...NT.children];
$('sl').innerHTML=['Mi','Si','Sol','Re','La','Mi'].map((n,i)=>`<span>${i+1}ª ${n}</span>`).join('');
const quiet=matchMedia('(prefers-reduced-motion:reduce)'),gid=n=>(n.s-1)*18+n.f,ok60=n=>n.f>=LI()&&n.f<=LS();
let W=0,H=0,A0=0,tap=null,tt,last=null,lastT=-9,trail=[],sw=[],ener=.2,zc=7,dawn=.3,hv=ALL.map(()=>0),bp=[],seen=null,ph2=[],vis=true,T=0;
let ZZ=1;const MU=300,U=f=>(f-LI()+.5)/NF(),Pt=(u,z)=>[W*((S.left?.485:.515)+((S.left?1-u:u)-.5)*(1-.045*z)*.9),H*(.875-.49*z)];
const note=(n)=>{if(!ok60(n))return;last=n;lastT=T;trail=[...trail,{i:gid(n),t:T}].slice(-14);sw=[...sw,{n,k:kind(n.m,ch(cur.b)),t:T}].slice(-9);ener=Math.min(1,ener+.08);$('pos').textContent=`${n.s}ª cuerda, ${tr(n.f)}`;[...$('sl').children].forEach((e,i)=>e.classList.toggle('on',i==n.s-1));
 const R=$('scr');if(R.scrollWidth>R.clientWidth+4){const x=Pt(U(n.f),.5)[0]-R.scrollLeft;if(x<90||x>R.clientWidth-50)R.scrollTo({left:x+R.scrollLeft-R.clientWidth/2,behavior:'smooth'})}};
function neck(){const e=$('inn');e.style.minWidth=NF()*(NF()>10?63:70)+'px';W=e.clientWidth;H=e.clientHeight;if(!W)return;const r=Math.min(2,devicePixelRatio||1),c=$('mar');c.width=W*r;c.height=H*r;c.getContext('2d').setTransform(r,0,0,r,0,0);[...$('sl').children].forEach((e,i)=>e.style.top=H*(.875-.49*(5-i)/5)+'px');ZZ=clamp(Math.min(H*.098/46,W*.86/NF()/(NF()>10?54:69)),.72,1.12);NT.style.setProperty('--z',ZZ);if(!last){const R=$('scr');if(R.scrollWidth>R.clientWidth+4)R.scrollLeft=Pt(U(6.5),.5)[0]-R.clientWidth/2-20}dots();sea(0,true)}
function dots(){const c=ch(cur.b),nx=run&&cur.i>=12?sig(cur.b)[1]:null,MC=MP(c),M=new Set(MC.map(n=>n.i)),gh=new Set(),hide=S.ear&&run,Z=S.mode=='solo'?new Set(curP().map(gid)):null;
 for(const n of MC)if(kind(n.m,c)=='t'&&n.f>LI()&&!M.has(n.i-1))gh.add(n.i-1);
 const a=act&&!hide?act.n:null;if(act!==seen){seen=act;if(a)note(a)}const ai=a&&ok60(a)?gid(a):-1;
 ALL.forEach((n,i)=>{const k=kind(n.m,c),on=i==ai||i==tap,e=EL[i],vis=M.has(i)||gh.has(i)||on;let w='';if(!vis)w='off';else{w=k;if(gh.has(i))w+=' g';if(on)w+=' on';else if(nx&&kind(n.m,nx)=='r')w+=' nx';if(Z?!Z.has(i):last&&Math.abs(n.f-last.f)>3)w+=' dim'}if(e.className!=w)e.className=w;
  const t=S.lab=='grado'?GR[iv(n.m,c)]:S.lab=='traste'?n.f:NOM[n.m%12];if(e.firstChild.textContent!=t){e.firstChild.textContent=t;e.firstChild.style.fontSize=String(t).length>3?'14px':''}e.setAttribute('aria-label',`${NOM[n.m%12]}, cuerda ${n.s}, ${tr(n.f)}, ${({r:'reposo',c:'color',t:'tensión'})[k]}`)});
 $('tn').textContent=act&&!hide?[TN[act.k??act.t],act.x=='b'?'bend hasta '+NOM[act.m%12]:act.x=='v'?'vibrato':''].filter(Boolean).join(' + '):''}
function play1(n,mic){if(!mic){audio();if(jam){jam=false;txt()}lead(n.m,C.currentTime+.005,run?.9:1.6)}const c=ch(cur.b),k=kind(n.m,c);tap=n.i;note(n);dots();clearTimeout(tt);tt=setTimeout(()=>{tap=null;dots()},420);ph2.push(k);
 const msg=vale(n.m,c)?`${NOM[n.m%12]} sobre ${cn(cur.b)}: ${IV[iv(n.m,c)]}, ${({r:'reposo',c:'color',t:'tensión. Ahora '+(n.f?'bajá un traste, a ':'resolvé en otra cuerda, en ')+NOM[(n.m+11)%12]})[k]}.`:`${NOM[n.m%12]} no está entre las notas del mapa sobre ${cn(cur.b)}. Si te gustó, usala de paso.`;
 if(run&&mark){const o=Math.max(0,(mark.s&63)+clamp((C.currentTime-(C.outputLatency||0)-mark.t)/mark.sp,0,1)-(mic?.09/mark.sp:0));if(S.mode=='libre'||(S.mode=='solo'&&S.who=='yo')||o>=31){rec.push({o,m:n.m,k});if(S.mode=='solo')all.push({m:n.m,sec:curS()});$('s2').textContent=msg}}else $('s2').textContent=msg}
NT.onpointerdown=e=>{const b=e.target.closest('button');if(b&&e.button<1)play1(ALL[b.dataset.i])};NT.onkeydown=e=>{if((e.key=='Enter'||e.key==' ')&&!e.repeat){const b=e.target.closest('button');if(b){e.preventDefault();play1(ALL[b.dataset.i])}}};
function closeP(){if(ph2.length>2){const k=ph2[ph2.length-1];S.luces=(S.luces+k).slice(-40);save();if(S.mode=='libre')$('s2').textContent=`Frase de ${ph2.length} notas: ${({r:'cerró en reposo.',c:'quedó flotando.',t:'quedó abierta, en tensión.'})[k]} Se prendió una luz en la costa.`}ph2=[]}
const bump=(u,z)=>{const q=clamp(z*5,0,5),a=Math.floor(q),f=q-a,i=clamp((u+.4)/1.8*MU,0,MU-.01),j=i|0,g=i-j,v=r=>{const A=bp[Math.min(5,r)];return A[j]+(A[j+1]-A[j])*g},s=f*f*(3-2*f);return v(a)*(1-s)+v(a+1)*s};
const hgt=(u,z,t)=>{let h=Math.sin(u*7+t*.6+z*4)*1.7;for(const w of sw){const g=T-w.t;if(g>4.5)continue;const dx=(u-U(w.n.f))*1.5,dz=(z-(6-w.n.s)/5)*.8,d=Math.sqrt(dx*dx+dz*dz),q=d-g*.24;h+=Math.exp(-q*q*300)*Math.exp(-g*.9)*(w.k=='t'?11*Math.cos(q*90):w.k=='c'?10:8)}return h+bump(u,z)*Math.min(1,H/620)};
const mixc=(p,q,u)=>'rgb('+p.map((v,i)=>Math.round(v+(q[i]-v)*u)).join(',')+')';
function sea(dt,now){if(!W)return;const x=$('mar').getContext('2d'),t=quiet.matches?3:T,c=ch(cur.b),MC=MP(c),M=new Set(MC.map(n=>n.i)),bs=muda(),hy=bs?H*.74:H*.265,an=now||quiet.matches?1:Math.min(1,dt*2.4);
 if(ph2.length&&T-lastT>1.9)closeP();ener=Math.max(.05,ener-dt*.05);dawn+=(Math.min(1,.22+S.luces.length*.02)-dawn)*(now?1:dt*.4);const a=dawn;
 ALL.forEach((n,i)=>{const k=kind(n.m,c),g=M.has(i)?(k=='t'?21:k=='r'?-10:0):0;hv[i]+=(g-hv[i])*an});bp=[0,1,2,3,4,5].map(r=>{const o=new Float32Array(MU+2),an_=.4/NF();for(let f=LI();f<=LS();f++){const v=hv[(5-r)*18+f];if(Math.abs(v)<.05)continue;const a=(U(f)-3*an_+.4)/1.8*MU|0,b=Math.ceil((U(f)+3*an_+.4)/1.8*MU);for(let j=Math.max(0,a);j<=Math.min(MU+1,b);j++){const d=(j/MU*1.8-.4-U(f))/an_;o[j]+=v*Math.exp(-d*d)}}return o});
 const sk=x.createLinearGradient(0,0,0,hy);sk.addColorStop(0,mixc([24,40,44],[62,86,92],a));sk.addColorStop(1,mixc([70,88,88],[226,164,128],a));x.fillStyle=sk;x.fillRect(0,0,W,hy+2);x.fillStyle=mixc([170,160,140],[250,222,188],a);x.beginPath();x.arc(W*.5,hy+30-a*60,30,0,7);x.fill();
 x.fillStyle=mixc([40,58,60],[120,104,98],a);x.beginPath();x.moveTo(0,hy+2);x.lineTo(0,hy-12);x.bezierCurveTo(W*.1,hy-34,W*.2,hy-26,W*.27,hy-11);x.bezierCurveTo(W*.32,hy-4,W*.36,hy-3,W*.4,hy+2);x.fill();
 [...S.luces].reverse().forEach((k,i)=>{const X=W*(.02+((i*.618)%1)*.33),Y=hy-3-((i*7)%10);x.fillStyle=k=='r'?'#fbe3c0':k=='c'?'#a9d0d0':'#f0826a';x.globalAlpha=.75+.25*Math.sin(t*1.3+i);x.beginPath();x.arc(X,Y,2.3,0,7);x.fill()});x.globalAlpha=1;
 const wg=x.createLinearGradient(0,hy,0,H*.9);wg.addColorStop(0,mixc([30,60,62],[70,92,92],a*.6));wg.addColorStop(1,'#132628');x.fillStyle=wg;x.fillRect(0,hy,W,H-hy);if(bs)return;
 const at=(u,z)=>{const p=Pt(u,z);return[p[0],p[1]-hgt(u,z,t)]},line=(z,col,al,wd)=>{x.beginPath();const N=wd>1?NF()*13:110;for(let i=0;i<=N;i++){const p=at(i/N*1.3-.15,z);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.strokeStyle=col;x.globalAlpha=al;x.lineWidth=wd;x.stroke()};
 for(let r=0;r<5;r++)for(const q of[.33,.67])line((r+q)/5,'#8fb3b1',.13,1);
 let lo,hi;if(S.mode=='solo'){const f=curP().map(n=>n.f);lo=Math.min(...f)-.5;hi=Math.max(...f)+.5}else{if(last)zc+=(last.f-zc)*(quiet.matches?1:Math.min(1,dt*3));lo=Math.max(LI()-.5,zc-2.5);hi=Math.min(LS()+.5,zc+2.5)}
 if(last||S.mode=='solo'){x.globalAlpha=.1;x.fillStyle='#f7dfc2';x.beginPath();[[lo,-.07],[hi,-.07],[hi,1.07],[lo,1.07]].forEach(([f,z],i)=>{const p=Pt(U(f),z);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.fill()}
 for(let f=Math.max(0,LI()-1);f<=LS();f++){x.beginPath();for(let i=0;i<=20;i++){const p=at(U(f+.5),i/20);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.strokeStyle='#c9dcda';x.globalAlpha=f?f>lo-.7&&f<hi+.2?.42:.2:.85;x.lineWidth=f?1.4:6;x.stroke()}
 x.fillStyle='#c9dcda';for(const[f,z]of[[3,.5],[5,.5],[7,.5],[9,.5],[12,.3],[12,.7],[15,.5],[17,.5]]){if(f>LS())continue;const p=at(U(f),z);x.globalAlpha=.34;x.beginPath();x.ellipse(p[0],p[1],7,4,0,0,7);x.fill()}
 for(let s=1;s<7;s++)line((6-s)/5,'#f4efe4',.82,1+s*.42);x.globalAlpha=1;x.textAlign='center';
 for(let f=LI();f<=LS();f++){const on=f>lo&&f<hi,mk=[3,5,7,9,12,15,17].includes(f);x.font=(on||mk?'700 ':'500 ')+(on?18:15)+'px Figtree, system-ui, sans-serif';x.fillStyle=on?'#f7dfc2':mk?'#d5e2e0':'#9db3b1';const p=Pt(U(f),0),q=Pt(U(f),1);x.fillText(f,p[0],p[1]+H*.095);x.fillText(f,q[0],q[1]-H*.07)}
 const pos=ALL.map(n=>at(U(n.f),(6-n.s)/5));
 x.strokeStyle='#f0826a';x.lineWidth=3;x.lineCap='round';for(const n of MC)if(n.f>LI()&&kind(n.m,c)=='t'){const p=pos[n.i],q=pos[n.i-1],d=Math.sign(q[0]-p[0]),a1=p[0]+d*(20*ZZ+1),b1=q[0]-d*(20*ZZ+2),y=(p[1]+q[1])/2;if((b1-a1)*d<6)continue;x.beginPath();x.moveTo(a1,y);x.lineTo(b1,y);x.moveTo(b1-d*6,y-5);x.lineTo(b1,y);x.lineTo(b1-d*6,y+5);x.stroke()}
 x.strokeStyle='#f7dfc2';for(let i=1;i<trail.length;i++){if(trail[i].t-trail[i-1].t>1.9)continue;const g=1-(T-trail[i].t)/7;if(g<=0)continue;const p=pos[trail[i-1].i],q=pos[trail[i].i];x.globalAlpha=g*.9;x.lineWidth=1.5+2.5*g;x.beginPath();x.moveTo(p[0],p[1]);x.quadraticCurveTo((p[0]+q[0])/2,Math.min(p[1],q[1])-22,q[0],q[1]);x.stroke()}x.globalAlpha=1;
 EL.forEach((e,i)=>{if(e.className!='off')e.style.transform=`translate(${pos[i][0].toFixed(1)}px,${pos[i][1].toFixed(1)}px)`})}
let pt=0;function water(t){requestAnimationFrame(water);const d=(t-pt)/1000;if(d<(quiet.matches?.12:.031)||!vis||document.hidden)return;pt=t;T=t/1000;sea(Math.min(.1,d))}
const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe($('sc'));
$('kinds').onclick=e=>{const b=e.target.closest('button');if(!b)return;audio();let c=ch(cur.b),n=MP(c).find(n=>n.m>=57&&kind(n.m,c)==b.dataset.k)||null,m=n?.m;
 if(m==null)for(let x=60;x<72;x++)if(FU(c).has(x%12)&&kind(x,c)==b.dataset.k){m=x;break}
 if(m==null)return;const t=C.currentTime+.02;if(!run){pad(c,t,2.6);osc('triangle',hz(c.b+12),hz(c.b+12),t,2.6,.4,bus.b,400,.03)}
 const T=b.dataset.k=='t';lead(m,t+(run?0:.5),T?1.1:2);if(T)lead(m-1,t+(run?1.1:1.6),1.6);
 $('s2').textContent=`${NOM[m%12]} sobre ${c.n}: ${IV[iv(m,c)]}${T?', y baja a '+NOM[(m-1)%12]:''}.`;if(n){tap=n.i;note(n);dots();clearTimeout(tt);tt=setTimeout(()=>{tap=null;dots()},900)}};

/* ---------- oído: detecta qué nota suena ---------- */
/* YIN: busca el período en que la onda se repite; c es la confianza de 0 a 1 */
function yin(x,sr,lo=72,hi=1500){const W=x.length>>1,a=Math.max(2,sr/hi|0),b=Math.min(W-2,Math.ceil(sr/lo)),D=yin.d&&yin.d.length>b+1?yin.d:(yin.d=new Float32Array(b+4));let sum=0,best=-1;D[0]=1;
 for(let t=1;t<=b+1;t++){let s=0;for(let i=0;i<W;i++){const d=x[i]-x[i+t];s+=d*d}sum+=s;D[t]=sum?s*t/sum:1}
 for(let t=a;t<=b;t++)if(D[t]<.14){while(t<b&&D[t+1]<D[t])t++;best=t;break}
 if(best<0){let m=1;for(let t=a;t<=b;t++)if(D[t]<m){m=D[t];best=t}if(m>.32)return{f:0,c:1-m}}
 const p=D[best-1],q=D[best],r=D[best+1],k=p-2*q+r;return{f:sr/(best+(k?(p-r)/(2*k):0)),c:1-q}}
const toM=f=>69+12*Math.log2(f/440);
/* convierte alturas sueltas en notas: ataque, ligado, bend y vibrato */
function tracker(on){let n=null,c=null,cN=0,off=0,sil=0,slow=0,hs=0,att=-9,H=[],Q=[];
 const start=(m,t,leg)=>{n={m,s:m,t,v:false};H=[];off=0;c=null;cN=0;on({k:'nota',m,leg})};
 return{reset(){n=null;c=null;H=[]},get n(){return n},step(f,conf,rms,t,thr,now=rms,hf=0){
  if((now>slow*1.6||hf>hs*1.7)&&rms>thr&&t-att>.06)att=t;slow+=(now-slow)*(now>slow?.35:.12);hs+=(hf-hs)*(hf>hs?.35:.12);
  if(rms<thr||conf<.82||!f){if(++sil>5){n=null;c=null}return null}sil=0;
  const p=toM(f),m=Math.round(p),d=p-m;if(m!==c)Q=[];Q.push(p);if(Q.length>6)Q.shift();const firme=t-att<.2||Math.abs(p-Q[0])<.018*(Q.length-1);
  if(n&&Math.abs(p-n.s)<.62){c=null;cN=0;off=0;if(att>n.t+.1&&t-att>.055&&t-att<.16){start(n.s,t,false);att=-9;return p}
   H.push({t,d:p-n.s});while(H.length&&t-H[0].t>.65)H.shift();if(!n.v&&H.length>18&&t-H[0].t>.5){const a=H.reduce((s,h)=>s+h.d,0)/H.length;let z=0,sd=0;H.forEach((h,i)=>{sd+=(h.d-a)**2;if(i&&(h.d-a)*(H[i-1].d-a)<0)z++});if(Math.sqrt(sd/H.length)>.06&&z>3&&z<14){n.v=true;on({k:'vibrato',m:n.s})}}return p}
  if(n&&Math.abs(d)>.22)off++;
  if(m===c&&Math.abs(d)<.4)cN++;else{c=m;cN=1}
  if((cN>2&&firme)||(!n&&cN>1)){const j=n?m-n.s:0;if(n&&j==n.m-n.s){n.s=m;H=[];off=0}else if(n&&off>(n.s>n.m?1:3)&&j>0&&m-n.m<4&&t-att>.1){n.s=m;H=[];off=0;on({k:'bend',m,de:n.m})}else if(!(n&&n.s!=n.m&&off>3&&j<0&&m>=n.m&&t-att>.1)){if(n&&m==n.m&&t-att>.12&&t-n.t<.3){n.s=m;off=0}else start(m,t,!!n&&t-att>.12)}else{n.s=m;off=0}}
  return p}}}

/* ---------- entrada de la guitarra ---------- */
let top1=false;try{top1=window.top===window}catch(e){}const PUEDE=top1&&!!navigator.mediaDevices?.getUserMedia;
let mst=null,msrc,anA,anB,mtm=null,mon=false,afi=false,hear=-9,bajo=0;const bA=new Float32Array(2048),bB=new Float32Array(4096),reloj=()=>performance.now()/1000;
const TR=tracker(e=>{if(!mon||afi)return;if(e.k=='nota')oi(e);else if(e.k=='bend')oiBend(e);else if(lastMic&&reloj()-lastMic<2)$('pos').textContent+=$('pos').textContent.includes('vibrato')?'':', vibrato'});let lastMic=0;
/* la misma altura está en varios lugares del mástil: elige el más cercano a donde venías tocando */
const donde=m=>{const l=ALL.filter(n=>n.m==m&&ok60(n)),r=last&&T-lastT<6?last:{s:3,f:7};const w=n=>Math.abs(n.f-r.f)+Math.abs(n.s-r.s)*.9+Math.max(0,n.f-11)*(n.s-1)*.35;return l.sort((a,b)=>w(a)-w(b))[0]};
/* mientras la guitarra de la página suena, no la confunde con la tuya */
const sorda=()=>{if(act)hear=reloj();if(reloj()-hear<.35)return true;if(!run)return false;if(!mark)return true;if(jam||(S.mode=='solo'&&S.who=='ej'))return true;return seeC()&&(mark.s&63)<31};
function oi(e){if(sorda()||muda())return;lastMic=reloj();const n=donde(e.m);if(n)play1(n,true);else{$('pos').textContent=NOM[e.m%12]+(e.m>64+LS()?', traste '+(e.m-64):', fuera del mapa');$('s2').textContent=`${NOM[e.m%12]} sobre ${cn(cur.b)}: ${({r:'reposo',c:'color',t:'tensión'})[kind(e.m,ch(cur.b))]}. Está fuera de los trastes que se ven.`}}
function oiBend(e){if(sorda()||!last)return;lastMic=reloj();const k=kind(e.m,ch(cur.b));if(rec.length)Object.assign(rec[rec.length-1],{m:e.m,k});if(ph2.length)ph2[ph2.length-1]=k;$('pos').textContent=`${last.s}ª cuerda, ${tr(last.f)}, bend`;$('s2').textContent=`Bend hasta ${NOM[e.m%12]} sobre ${cn(cur.b)}: ${IV[iv(e.m,ch(cur.b))]}, ${({r:'reposo',c:'color',t:'tensión'})[k]}.`}
function micUI(x){$('bm').setAttribute('aria-pressed',mon);$('mb').textContent=mon?'Dejar de escuchar':'Escuchar mi guitarra';$('ms').textContent=x||(mon?'Escuchando. Tocá una nota por vez.':'El audio se analiza en tu computadora y no se guarda ni se envía.')}
async function micOpen(){audio();const q=id=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:S.parl,noiseSuppression:false,autoGainControl:false,...(id?{deviceId:{exact:id}}:{})}});
 try{try{mst=await q(S.dev)}catch(e){if(!S.dev)throw e;S.dev='';mst=await q('')}}catch(e){return e.name=='NotAllowedError'?'El navegador no dio permiso para usar el micrófono. Habilitalo en el ícono al lado de la dirección y probá de nuevo.':e.name=='NotFoundError'?'No encontré ningún micrófono ni placa conectada.':'No pude abrir la entrada de audio. Fijate si la está usando otro programa.'}
 msrc=C.createMediaStreamSource(mst);anA=C.createAnalyser();anB=C.createAnalyser();anA.fftSize=2048;anB.fftSize=4096;msrc.connect(anA);msrc.connect(anB);TR.reset();clearInterval(mtm);mtm=setInterval(escucha,15);
 const l=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind=='audioinput'),cur=mst.getAudioTracks()[0]?.getSettings?.().deviceId;$('dev').replaceChildren(...l.map((d,i)=>new Option(d.label||'Entrada '+(i+1),d.deviceId,false,d.deviceId==cur)));mst.getAudioTracks()[0].onended=()=>{mon=false;micClose();micUI('La entrada se desconectó.')};return''}
function micClose(){if(mon||afi)return;clearInterval(mtm);mtm=null;mst?.getTracks().forEach(t=>{t.onended=null;t.stop()});msrc?.disconnect();mst=null;$('ml').style.width='0'}
let abre=null;const micOn=()=>mst?Promise.resolve(''):(abre??=micOpen().finally(()=>abre=null));
async function micToggle(){if(!PUEDE){S.aj='guitarra';segs();tabsP();if($('ps1').hidden)panel('ps1');return}if(mon){mon=false;micClose();micUI();return}$('ms').textContent='Pidiendo permiso…';const e=await micOn();mon=!e;micUI(e);if(e&&$('ps1').hidden){S.aj='guitarra';segs();tabsP();panel('ps1')}}
const pct=d=>clamp((d+72)/66*100,0,100)+'%';
function escucha(){if(!mst)return;anA.getFloatTimeDomainData(bA);let a=0,q=0,h=0;for(let k=1024;k<2048;k++){a+=bA[k]**2;if(k>1535){q+=bA[k]**2;h+=(bA[k]-bA[k-1])**2}}const rms=Math.sqrt(a/1024),thr=10**(S.gate/20),db=20*Math.log10(rms+1e-6);bajo+=(db-bajo)*(db>bajo?.6:.12);if(!$('ps1').hidden)$('ml').style.width=pct(bajo);
 if(afi){anB.getFloatTimeDomainData(bB);afStep(rms>Math.min(thr,.004)?yin(bB,C.sampleRate,58,1200):{f:0,c:0});return}
 const y=rms>thr?yin(bA,C.sampleRate):{f:0,c:0};TR.step(y.f,y.c,rms,reloj(),thr,Math.sqrt(q/512),Math.sqrt(h/512))}
$('bm').onclick=$('mb').onclick=micToggle;$('gw').hidden=PUEDE;$('gl').hidden=!PUEDE;
const gUI=()=>{$('gate').value=S.gate;$('gv').textContent=S.gate+' dB';$('mg').style.left=pct(S.gate)};gUI();$('gate').oninput=e=>{S.gate=+e.target.value;gUI();save()};
const reabre=async()=>{save();if(!mst)return;const m=mon,a=afi;mon=afi=false;micClose();const e=await micOn();mon=m&&!e;afi=a;micUI(e)};
$('parl').checked=S.parl;$('parl').onchange=()=>{S.parl=$('parl').checked;reabre()};$('dev').onchange=()=>{S.dev=$('dev').value;reabre()};micUI();

/* ---------- afinador ---------- */
const AF={est:['Estándar',[64,59,55,50,45,40]],drop:['Drop D',[64,59,55,50,45,38]],medio:['Medio tono abajo',[63,58,54,49,44,39]]};let fija=null,okS=new Set,hist=[],okT=0,ref=-9,vis1=0,agu=0;
{let h='';for(let c=-50;c<=50;c+=5){const a=c/50*1.05,x=195+Math.sin(a)*178,y=196-Math.cos(a)*178,l=c%25?9:18,w=c?2:4;h+=`<line x1="${x}" y1="${y}" x2="${195+Math.sin(a)*(178-l)}" y2="${196-Math.cos(a)*(178-l)}" stroke="${c?'#7fa9a9':'#f7dfc2'}" stroke-width="${w}" stroke-linecap="round"/>`}$('tg').innerHTML=h+'<text x="46" y="136">baja</text><text x="344" y="136">alta</text><g id="ag" style="transform-origin:195px 196px;transition:transform .12s linear"><path d="M195 46L201 122H189Z" fill="#a9bcbb" id="agp"/></g>'}
function afUI(){$('tcs').innerHTML=[5,4,3,2,1,0].map(i=>`<button data-i="${i}" aria-pressed="${fija==i}" class="${okS.has(i)?'ok':''}" aria-label="${i+1}ª cuerda, ${NOM[AF[S.afin][1][i]%12]}${okS.has(i)?', lista':''}"><b>${NOM[AF[S.afin][1][i]%12]}</b><span>${okS.has(i)?'':i+1+'ª'}</span></button>`).join('');$('tay').textContent=PUEDE?'Tocá una cuerda al aire y la reconoce sola. Si está muy lejos de su nota, elegila acá: escuchás la referencia y queda fija.':'Tocá una para escuchar la referencia y afiná de oído. La aguja necesita el micrófono: funciona en zapada-guiada.vercel.app.'}
function afCero(x){$('tnn').textContent='–';$('tmsg').textContent=x||'Tocá una cuerda al aire';$('thz').textContent='';$('ag').style.transform='rotate(0deg)';$('agp').setAttribute('fill','#a9bcbb')}
function afStep(y){const t=reloj();if(t-ref<2.6)return;if(!y.f||y.c<.88){if(t-vis1>2.2&&vis1){vis1=0;afCero()}if(t-vis1>.25)hist=[];return}hist.push(toM(y.f));if(hist.length>9)hist.shift();if(hist.length<4)return;const p=[...hist].sort((a,b)=>a-b)[hist.length>>1],A=AF[S.afin][1];
 let i=fija??A.reduce((b,m,k)=>Math.abs(m-p)<Math.abs(A[b]-p)?k:b,0);const d=(p-A[i])*100,a=Math.abs(d),ok=a<4;vis1=t;{const g=clamp(d,-52,52);agu=Math.abs(g-agu)>25?g:agu+(g-agu)*.5}$('ag').style.transform=`rotate(${agu/50*60.2}deg)`;$('agp').setAttribute('fill',ok?'#f7dfc2':'#f0826a');
 $('tnn').innerHTML=`${NOM[A[i]%12]}<small>${i+1}ª</small>`;const msg=ok?'Afinada':a>120?`Suena ${NOM[(Math.round(p)%12+12)%12]}: está ${d<0?'muy baja':'muy alta'}`:d<0?'Está baja: apretá la clavija':'Está alta: aflojá la clavija';if($('tmsg').textContent!=msg)$('tmsg').textContent=msg;$('thz').textContent=`${d>0?'+':''}${Math.round(d)} cents, ${y.f.toFixed(1)} Hz`;
 if(ok){if(!okT)okT=t;if(t-okT>.7&&!okS.has(i)){okS.add(i);afUI();if(okS.size>5)$('tmsg').textContent='Las seis cuerdas están listas'}}else{okT=0;if(a>12&&okS.delete(i))afUI()}}
async function afOpen(o){if(o){if(run)stop();hist=[];vis1=0;afUI();afCero(PUEDE?'Pidiendo permiso…':'Tocá una cuerda para escucharla');if(PUEDE){afi=true;const e=await micOn();if(e){afi=false;afCero('De oído');$('tay').textContent=e+' Mientras tanto, tocá una cuerda para escuchar la referencia.'}else if($('pt1').hidden){afi=false;micClose()}else if(!vis1)afCero()}}else{afi=false;TR.reset();micClose()}}
$('tcs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;if(PUEDE&&fija===i){fija=null;afUI();return}fija=i;audio();ref=reloj();hist=[];const m=AF[S.afin][1][i];str(m,C.currentTime+.02,PUEDE?2.2:4,.8,bus.ci,14,.5);if(PUEDE)afCero('Sonando la referencia…');else{$('tnn').innerHTML=`${NOM[m%12]}<small>${i+1}ª</small>`;$('tmsg').textContent='Igualá esta altura';$('thz').textContent=hz(m).toFixed(1)+' Hz'}afUI();$('tcs').querySelector('[aria-pressed=true]')?.focus()};

/* ---------- mapa del solo ---------- */
let AW=0;const AX=x=>x/LEN[S.len].reduce((a,b)=>a+b)*AW,AY=e=>118-e*96;let APT=[];
function arc(){if(S.mode!='solo')return;AW=$('arc').clientWidth;if(!AW)return;$('arc').setAttribute('viewBox',`0 0 ${AW} 158`);let x=0,h='';APT=[[0,.08]];
 LEN[S.len].forEach((n,i)=>{const m=AX(x+n/2);h+=`<g data-s="${i}"><rect class="z" x="${AX(x)+1}" y="0" width="${AX(n)-2}" height="154" rx="10"/><text x="${m}" y="143">${SEC[i].n}</text></g>`;APT.push([x+n/2,SEC[i].e]);x+=n});APT.push([x,.04]);
 let d=`M0 ${AY(APT[0][1])}`;for(let i=1;i<APT.length;i++){const a=APT[i-1],b=APT[i],c=AX((a[0]+b[0])/2);d+=`C${c} ${AY(a[1])} ${c} ${AY(b[1])} ${AX(b[0])} ${AY(b[1])}`}
 $('arc').innerHTML=h+`<path class="ar" d="${d}"/><circle class="po" id="po" r="9" cx="-20" cy="0"/>`;arcS()}
function arcS(){const c=curS();document.querySelectorAll('#arc g').forEach((g,i)=>g.classList.toggle('se',i==c));$('lp').setAttribute('aria-pressed',loopS);$('lp').textContent=loopS?'Volver al solo entero':'Practicar solo esta parte';$('lpt').textContent=loopS?`Se repite ${SEC[selS].n.toLowerCase()} hasta que pares.`:''}
function arcP(r){const e=$('po');if(!e||!APT.length)return;const L=LEN[S.len],T=L.reduce((a,b)=>a+b);let x=r;if(loopS){const o=L.slice(0,selS).reduce((a,b)=>a+b,0);x=o+r%L[selS]}x=Math.min(x,T);let i=1;while(i<APT.length-1&&APT[i][0]<x)i++;const a=APT[i-1],b=APT[i],t=clamp((x-a[0])/(b[0]-a[0]),0,1);
 let lo=0,hi=1,u=t;for(let k=0;k<14;k++){u=(lo+hi)/2;const fx=3*(1-u)**2*u*.5+3*(1-u)*u*u*.5+u**3;fx<t?lo=u:hi=u}const y=u*u*(3-2*u);e.setAttribute('cx',AX(x));e.setAttribute('cy',AY(a[1]+(b[1]-a[1])*y))}
$('arc').onclick=e=>{const g=e.target.closest('g');if(!g)return;if(run&&!loopS)return;const rr=run;if(rr)stop();selS=+g.dataset.s;still();idle();sheet();tab();dots();arc();if(rr)start()};
$('lp').onclick=()=>{const c=curS(),rr=run;if(rr)stop();loopS=!loopS;selS=c;still();idle();sheet();tab();dots();arc();start()};

/* ---------- armar la base ---------- */
const ORD=['1ª','2ª','3ª','4ª','5ª','6ª'];
function diag([n,f,d]){const hi=Math.max(...f),st=hi>4?Math.min(...f.filter(x=>x>0)):1,X=x=>18+(S.left?5-x:x)*16,Y=k=>24+k*20;let h='';
 for(let k=0;k<5;k++)h+=`<line x1="18" x2="98" y1="${Y(k)}" y2="${Y(k)}" stroke="#7f9ea0" stroke-width="${!k&&st==1?5:1.5}"/>`;
 for(let x=0;x<6;x++){h+=`<line x1="${X(x)}" x2="${X(x)}" y1="24" y2="104" stroke="#dfe7e6" stroke-width="1.3"/>`;if(f[x]<1)h+=`<text class="o" x="${X(x)}" y="16">${f[x]?'x':'o'}</text>`;else h+=`<circle cx="${X(x)}" cy="${Y(f[x]-st)+10}" r="8.5" fill="#f7dfc2"/><text x="${X(x)}" y="${Y(f[x]-st)+14.6}">${d[x]}</text>`}
 if(st>1)h+=`<text class="o" x="${S.left?108:7}" y="${Y(0)+15}">${st}</text>`;return`<svg viewBox="0 0 116 108" aria-hidden="true">${h}</svg>`}
function strum(b){audio();if(run)return;const t=C.currentTime+.03;sh_(b)[1].forEach((f,x)=>{if(f>=0)str(LO[x]+f,t+x*.05,2.2,.4,gb()==bus.hv?bus.cr:gb(),6,.5)})}
/* ---------- fábrica de riffs ---------- */
/* un riff son cuatro piezas independientes: ritmo (n,a), dibujo (d,b), remate (e) y toque (q) */
const RD={pedal:['Pedal','La fundamental insiste abajo y cada tanto salta una nota arriba.'],escala:['Escalera','Camina por notas vecinas, sube y baja.'],salto:['Saltos','Va y viene entre la fundamental y la quinta o la octava.'],motivo:['Motivo','Tres notas que se repiten corridas respecto del pulso.']},RE=[['igual','Se repite'],['sube','Sube'],['baja','Baja a casa'],['calla','Se calla'],['quinta','Quinta larga']],RQ=[['limpio','Suelto'],['mute','Apagado'],['quintas','Quintas'],['ligado','Ligado']],RN=[[0,'Pocas'],[1,'Medias'],[2,'Muchas']];
const az=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},sem=()=>Math.random()*1e9|0;
const CR=[[[[0,4]],[[0,2],[2,2]],[[0,3],[3,1]],[[2,2]],[]],[[[0,2],[2,2]],[[0,2],[2,2]],[[0,3],[3,1]],[[2,2]],[[0,2],[2,1],[3,1]]],[[[0,1],[1,1],[2,2]],[[0,2],[2,1],[3,1]],[[0,1],[1,1],[2,1],[3,1]],[[0,2],[2,2]]]],CRS=[[[[0,4]],[[0,2],[2,2]],[[2,2]],[]],[[[0,2],[2,2]],[[0,2],[2,2]],[[2,2]],[[0,4]]],[[[0,2],[2,2]],[[0,4/3],[4/3,4/3],[8/3,4/3]],[[0,2],[2,2]]]];
const nuevoR=()=>({n:pick([0,1,1,2]),a:sem(),d:pick(Object.keys(RD)),b:sem(),e:pick(RE)[0],q:S.song.g=='metal'?pick(['mute','mute','quintas']):pick(RQ)[0],ed:{},sg:S.riff?.sg??1});
const escR=k=>{const M=MO[k.mo],l=k.mo=='blues'?M.f:k.mo=='frigio'?[0,1,3,5,7,10]:k.mo=='armonica'?[0,2,3,5,7,8,11]:M.p;return[...l,12]};
/* primero el riff en abstracto: pasos y escalones */
function plano(rf){const A=az(rf.a),B=az(rf.b),C_=(GE[S.song.g].sw?CRS:CR)[rf.n],p=()=>C_[A()*C_.length|0];let c0=p();while(!c0.length||c0[0][0])c0=p();const cs=[c0,p(),A()<.55?c0:p(),p()],bar=cs.flatMap((c,i)=>c.map(([b,d])=>[i*4+b,d])),top=escR(S.song.k).length-1;
 let i=0,dir=1;const al=2+(B()*2|0),mot=[0,1+(B()*3|0),1+(B()*(top-1)|0)],sa=[top,3,top-1][B()*3|0];
 const ix=bar.map(([b,d],k)=>{if(!k)return 0;if(rf.d=='pedal')return b%4>1&&B()<.7||(d>3&&B()<.5)?1+(B()*top|0):0;if(rf.d=='escala'){if(i+dir>al+1||i+dir<0)dir=-dir;else if(B()<.15)dir=-dir;i=clamp(i+dir,0,top);return i}if(rf.d=='salto')return k%2?(B()<.75?sa:3):B()<.8?0:1;return mot[k%3]});
 if(new Set(ix).size<2&&ix.length>1)ix[ix.length-1]=2;let l=[...bar.map(([b,d],k)=>[b,d,ix[k]]),...bar.map(([b,d],k)=>[b+16,d,ix[k]])];
 const cut=24,e=rf.e;if(e!='igual'){l=l.filter(x=>x[0]<cut);const z=l[l.length-1];if(z)z[1]=Math.min(z[1],cut-z[0]);if(e=='sube')l.push([24,2,0],[26,2,1],[28,2,2],[30,2,3]);if(e=='baja')l.push([24,2,Math.min(4,top-1)],[26,2,2],[28,2,1],[30,2,0]);if(e=='quinta')l.push([24,7,0,1])}
 return l}
const baja=r=>md(r-4)<9?[40+md(r-4),6,md(r-4)]:[45+md(r-9),5,md(r-9)];
/* lo baja a la guitarra sobre los acordes h y h+1 de la ventana actual */
function armar(rf,h){const L=escR(S.song.k),l=plano(rf),out=[];l.forEach(([b,d,i,P],id)=>{const ed=rf.ed[id]||{},c=ch(h+(b>>4)),sg=rf.sg&&!c.t.includes(6),[m0,s0,f0]=baja(sg?c.r:S.song.k.r),o=clamp(i+(ed.d||0),-1,L.length+2),F=FU(c);
  let m=m0+(o<0?L[L.length-2]-12:o<L.length?L[o]:12+L[o-L.length+1]);if(o<0&&m<(s0==6?40:45))m=m0;if(!F.has(m%12))m+=F.has((m+11)%12)?-1:F.has((m+1)%12)?1:0;if(m<40)m+=12;
  const op=[];for(let s=s0;s>=Math.max(2,s0-3);s--){const f=m-OPEN[s-1];if(f>=0&&f<16)op.push({s,f,m,w:Math.max(0,f-f0-3.2)*3+Math.max(0,f0-1-f)*(f0>1?2:0)+(s0-s)*.15})}op.sort((x,y)=>x.w-y.w);const n=op[0]||{s:s0,f:f0,m:m0};
  const ac=o!=0,q=rf.q,pc=P||(q=='quintas'&&(d>1.9||ac)&&n.s>3)?1:0,pm=!pc&&((q=='mute'&&!ac&&d<4)||(q=='quintas'&&d<2));out.push({b,d,n,m:n.m,t:'',x:d>5&&!pc?'v':'',id,pm,pc,q5:pc&&!F.has((n.m+7)%12)&&F.has((n.m+6)%12)?6:7,mu:ed.mu?1:0,rf:1})});
 if(rf.q=='ligado')out.forEach((e,k)=>{const p=out[k-1];if(!p||p.mu||e.mu||p.t||p.pc||e.pc||p.n.s!=e.n.s||p.n.f==e.n.f||Math.abs(p.b+p.d-e.b)>.01||Math.abs(p.n.f-e.n.f)>4)return;e.t=e.n.f>p.n.f?'h':'p'});return out}
function tocaR(l,k,t,sp){const e=l[k],to=gb();if(e.mu||e.t)return;if(e.pc){const d=(W_(e.b+e.d)-W_(e.b))*sp*.96;[0,e.q5,12].forEach((x,j)=>str(e.m+x,t+j*.004,d,to==bus.hv?.42:.34,to,7,.55));return}if(e.pm){str(e.m,t,Math.min(.11,e.d*sp*.8),.8,to,.28,.4);return}chain(l,k,t,sp,to)}
let nsel=null,hist_=[],shown=0;
const QN={M:'mayor',m:'menor','7':'7',m7:'m7',j:'maj7',s2:'sus2',s4:'sus4',a9:'add9',ma9:'madd9','5':'5 (quinta)','9':'9',m9:'m9',j9:'maj9','6':'6',m6:'m6',d:'dim',h:'m7b5',au:'aug'},opt=(l,v)=>l.map(([a,b])=>`<option value="${a}"${a==v?' selected':''}>${b}</option>`).join('');
/* al tocar un tema de la lista pasa a ser una versión propia */
function toca_(){const s=S.song;if(s.id[0]=='t'){s.n+=' (mía)';s.t='';s.id=''}}
const tonoN=()=>`${NOM[S.song.k.r]} ${MO[S.song.k.mo].n}`;
function temas(){const s=S.song,h=(s.id?'':`<option value="" selected>${esc(s.n)}, sin guardar</option>`)+(S.mis.length?`<optgroup label="Mis canciones">${opt(S.mis.map((m,i)=>['m'+i,esc(m.n)]),s.id)}</optgroup>`:'')+Object.keys(GE).map(g=>`<optgroup label="${GE[g].n}">${opt(TE.map((t,i)=>[i,t]).filter(([,t])=>t[1]==g).map(([i,t])=>['t'+i,t[0]]),s.id)}</optgroup>`).join('');$('tem').innerHTML=$('tem2').innerHTML=h;$('sn').textContent=`${s.n}, en ${tonoN()}`;$('pt').textContent=s.t||`${NC()} compases en ${tonoN()}.`;$('rfb').hidden=!s.rf}
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pon(s){S.song=JSON.parse(JSON.stringify(s));S.bpm=S.song.bpm;sel=0;BO=0;save();bl();sync();txU();redo()}
$('tem').onchange=$('tem2').onchange=e=>{const v=e.target.value;if(v)pon(v[0]=='t'?tema(+v.slice(1)):S.mis[+v.slice(1)])};
/* los acordes escritos, con "x" para los compases repetidos */
function escrito(){const c=S.song.c.map(x=>acorde(x).n),o=[];for(let i=0;i<c.length;){let j=i;while(c[j]==c[i]&&j<c.length)j++;o.push(c[i]+(j-i>1?' x'+(j-i):''));i=j}return o.join('  ')}
function txU(){if(document.activeElement!=$('txc'))$('txc').value=escrito()}
function cambia(f){toca_();f(S.song);const s=S.song;if(s.a)s.k=tonoDe(s.c);while(s.v.length<s.c.length)s.v.push(s.v[s.v.length-1]||0);s.v.length=s.c.length;sel=Math.min(sel,s.c.length-1);save();redo();txU()}
let txT;function leeTx(){const{c,mal,mas}=lee($('txc').value);if(!c.length){$('txm').textContent=$('txc').value.trim()?'No encontré acordes ahí. Probá con algo como: Am F C G':'Escribí al menos un acorde.';return}if(c.join()!=S.song.c.join()){if(S.song.id[0]=='t')Object.assign(S.song,{n:'Mi canción',t:'',id:''});cambia(s=>{s.v=c.map((x,i)=>s.c[i]==x?s.v[i]:0);s.c=c;s.a=1})}$('txm').textContent=(mas?'Entran 32 compases: tomé los primeros. ':'')+(mal.length?`No entendí: ${mal.slice(0,4).join(', ')}. `:'')+info()}
const info=()=>`${NC()} ${NC()>1?'compases':'compás'}. ${S.song.a?'Por los acordes, parece estar en':'Está en'} ${tonoN()}.`;
$('txc').oninput=()=>{clearTimeout(txT);txT=setTimeout(leeTx,700)};$('txc').onblur=()=>{clearTimeout(txT);leeTx();txU()};$('txc').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();clearTimeout(txT);leeTx()}};
$('kr').onchange=e=>{const v=e.target.value;cambia(s=>{if(v=='a')s.a=1;else{s.a=0;s.k={...s.k,r:+v}}})};$('km').onchange=e=>cambia(s=>{s.a=0;s.k={...s.k,mo:e.target.value}});
const sube=d=>{cambia(s=>{s.c=s.c.map(x=>{const[r,q]=x.split(':');return md(+r+d)+':'+q});s.k={...s.k,r:md(s.k.r+d)}});$('txm').textContent=info()};$('tdn').onclick=()=>sube(-1);$('tup').onclick=()=>sube(1);
$('gen').onchange=e=>{const g=e.target.value;toca_();const s=S.song;s.g=g;s.p=null;s.bpm=S.bpm=GE[g].bpm;save();bl();sync();redo()};
function ui(){const s=S.song,N=NC(),k=s.k,o=sh_(sel),q=sh_((sel+1)%N),pv=s.c[(sel+N-1)%N],me=s.c[sel],big=N<5;document.body.classList.toggle('lar',!big);temas();txU();if(!$('txm').textContent.startsWith('No '))$('txm').textContent=info();
 $('kr').innerHTML=opt([['a',s.a?`${NOM[k.r]} (auto)`:'Detectar'],...NOM.map((n,i)=>[i,n])],s.a?'a':k.r);$('km').innerHTML=opt(Object.entries(MO).map(([a,b])=>[a,b.n]),k.mo);$('gen').innerHTML=opt(Object.entries(GE).map(([a,b])=>[a,b.n]),s.g);$('tb2').textContent='Tempo: '+S.bpm;$('bp2').value=S.bpm;
 $('cards').innerHTML=s.c.map((c,b)=>{const v=sh_(b);return`<button data-b="${b}" aria-pressed="${b==sel}" aria-label="Compás ${b+1}: ${v[0]}">${big?diag(v):`<small>${b+1}</small>`}<b>${v[0]}</b></button>`}).join('');$('sd').innerHTML=big?'':diag(o);
 const same=[0,1,2,3,4,5].filter(x=>o[1][x]>0&&o[1][x]==q[1][x]&&o[2][x]==q[2][x]).reverse().map(x=>`${ORD[5-x]} cuerda, traste ${o[1][x]}`);
 $('chg').textContent=o[0]==q[0]?`${o[0]} sigue igual en el próximo compás: podés variar el ritmo.`:same.length?`Al pasar de ${o[0]} a ${q[0]} dejá apoyado: ${same.join('; ')}. El resto se mueve alrededor.`:`De ${o[0]} a ${q[0]} se mueven todos los dedos. Llegá primero con el bajo y completá después.`;
 $('ph').textContent=`Compás ${sel+1}`;const V=vers(sel);
 $('vs').innerHTML=V.length>1?V.map((v,i)=>`<button data-v="${i}" aria-pressed="${(s.v[sel]||0)==i}">${v[0]}${i?', más atmósfera':', simple'}</button>`).join(''):'';
 const P=propios(k),or=[...new Set(P)].filter(x=>x!=pv).sort((a,b)=>pega(pv,b,k)-pega(pv,a,k)),bien=N>1?or.slice(0,3):[],L=[...bien,...P.filter(c=>!bien.includes(c))];if(!L.includes(me))L.push(me);
 $('cho').innerHTML=[...new Set(L)].map(c=>`<button data-c="${c}" aria-pressed="${me==c}"><b>${acorde(c).n}</b>${bien.includes(c)?'<em>Va bien</em>':'<span>&nbsp;</span>'}</button>`).join('');
 const A=acorde(me),B=acorde(pv),com=A.t.map(i=>md(i+A.r)).filter(x=>B.t.some(i=>md(i+B.r)==x)).map(x=>NOM[x]);$('chd').textContent=siente(me,k)+(com.length&&me!=pv?` Con ${B.n}, el anterior, comparte ${yy(com)}.`:'');
 $('or').innerHTML=opt(CI.map((n,i)=>[i,`${n} (${NOM[i]})`]),A.r);$('oq').innerHTML=opt(Object.entries(QN),A.q);$('bmas').disabled=N>31;$('bmen').disabled=N<2;
 $('nom').value=s.n;$('bor').hidden=s.id[0]!='m';pats();shown=run?ix(cur.b):sel;ctab(shown)}
function pats(){const p=patr();$('pre').innerHTML=Object.entries(PT).map(([n,v])=>`<button data-p="${v}" aria-pressed="${v==p}">${n}</button>`).join('');
 $('br').innerHTML=BR.map(([k,n])=>`<button data-k="${k}" aria-pressed="${k==brush}">${n}${k>0?' cuerda':''}</button>`).join('');
 $('cells').innerHTML=[...p].map((k,i)=>{const c=i%4?(i%2?'':'y'):i/4+1,g={R:i%2?'↑':'↓',K:i%2?'↑':'↓',X:'x',O:'5ª',M:'5x',Q:'5',Z:'6','.':''}[k]??k;return`<button data-i="${i}" class="${k=='.'?'':'RKO'.includes(k)?'R':'XM'.includes(k)?'X':'N'}" aria-label="Casillero ${i+1}: ${k=='.'?'vacío':BR.find(b=>b[0]==k)[1]}"><span>${g||' '}</span><small>${c||' '}</small></button>`}).join('')}
function ctab(n){const w=$('ct').clientWidth;if(!w)return;conBO(n,()=>{const X=i=>18+i*(w-30)/16,L=x=>16+(5-x)*18,p=patr();$('ct').setAttribute('viewBox',`0 0 ${w} 148`);let h=`<rect class="hl" id="chl" x="-40" y="4" width="24" height="122" rx="6"/>`;
 for(let x=0;x<6;x++)h+=`<line x1="0" x2="${w}" y1="${L(x)}" y2="${L(x)}"/>`;
 [...p].forEach((k,i)=>{for(const[x,f]of golpe(k,i,0))h+=`<rect x="${X(i)-6}" y="${L(x)-8}" width="${f>9?17:12}" height="16"/><text x="${X(i)+(f>9?2:0)}" y="${L(x)+5.3}">${k=='X'?'x':f}</text>`;if(i%4==0)h+=`<text class="ct" x="${X(i)}" y="138">${i/4+1}</text>`});$('ct').innerHTML=h})}
function now(b,i){if(b!=shown||!i){shown=b;ctab(b)}document.querySelectorAll('#ed .now').forEach(e=>e.classList.remove('now'));$('cards').children[b]?.classList.add('now');$('cells').children[i]?.classList.add('now');$('chl')?.setAttribute('x',18+i*($('ct').clientWidth-30)/16-12)}
const foco=(id,q)=>$(id).querySelector(q)?.focus({preventScroll:true});
$('cards').onclick=e=>{const b=e.target.closest('button');if(!b)return;sel=+b.dataset.b;if(!run)quieto();strum(sel);ui();if(!run)sheet();foco('cards',`[data-b="${sel}"]`)};
const cam1=id=>{cambia(s=>{s.c[sel]=id;if(vers(sel).length<2)s.v[sel]=0});strum(sel)};
$('cho').onclick=e=>{const b=e.target.closest('button');if(!b)return;cam1(b.dataset.c);foco('cho','[aria-pressed=true]')};$('or').onchange=$('oq').onchange=()=>cam1($('or').value+':'+$('oq').value);
$('vs').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.song.v[sel]=+b.dataset.v;strum(sel);save();ui();sheet();foco('vs','[aria-pressed=true]')};
$('bmas').onclick=()=>{cambia(s=>{s.c.splice(sel+1,0,s.c[sel]);s.v.splice(sel+1,0,s.v[sel])});sel++;quieto();ui();sheet()};$('bmen').onclick=()=>cambia(s=>{s.c.splice(sel,1);s.v.splice(sel,1)});
const pat=p=>{S.song.p=p;save();pats();ctab(shown)};
$('pre').onclick=e=>{const b=e.target.closest('button');if(!b)return;pat(b.dataset.p);foco('pre','[aria-pressed=true]')};
$('br').onclick=e=>{const b=e.target.closest('button');if(!b)return;brush=b.dataset.k;pats();foco('br','[aria-pressed=true]')};
$('cells').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,a=[...patr()];a[i]=a[i]==brush?'.':brush;pat(a.join(''));if(!run){audio();conBO(sel,()=>hit(0,i,C.currentTime+.02,.12))}foco('cells',`[data-i="${i}"]`)};
$('mdd').ontoggle=()=>{if($('mdd').open)ctab(shown)};
$('gua').onclick=()=>{const n=$('nom').value.trim()||'Mi canción',s=S.song;s.n=n;let i=S.mis.findIndex(m=>m.n==n);if(i<0)i=S.mis.length;s.id='m'+i;s.bpm=S.bpm;S.mis[i]=JSON.parse(JSON.stringify(s));save();ui();idle();$('s2').textContent=`Guardada en este navegador como “${n}”.`};
$('bor').onclick=()=>{const i=+S.song.id.slice(1);S.mis.splice(i,1);S.song.id='';save();ui();$('s2').textContent='Se borró de tus canciones. Sigue abierta por si querés guardarla de nuevo.'};
/* acordes nuevos dentro del mismo tono */
function surprise(){const k=S.song.k,P=propios(k).filter(x=>!acorde(x).t.includes(6)&&!acorde(x).t.includes(8)),T=P[0],q=GE[S.song.g].snd=='pesada'?x=>acorde(x).r+':5':x=>x;let c,t=0;do{c=[Math.random()<.6?T:pick(P)];while(c.length<4){const l=P.map(x=>[x,pega(c[c.length-1],x,k)]).filter(([,w])=>w>0);let r=Math.random()*l.reduce((a,b)=>a+b[1],0),i=0;while(i<l.length-1&&(r-=l[i][1])>0)i++;c.push(l[i][0])}}while(++t<60&&(!c.includes(T)||c[3]==c[0]||new Set(c).size<3||c.map(q).join()==S.song.c.join()));cambia(s=>{s.a=0;s.c=c.map(q);s.v=c.map(()=>['balada','ambiental'].includes(s.g)?1:0)})}
$('zap').onclick=()=>{if(S.mode=='riff')S.song.rf=JSON.parse(JSON.stringify(S.riff));S.mode='libre';const r=run;if(r)stop();save();segs();redo();if(!run)start();scrollTo({top:0})};
$('rfx').onclick=()=>{S.song.rf=null;RL=[];save();temas()};

/* ---------- riffs en pantalla ---------- */
S.riff??=nuevoR();
const pcR=()=>JSON.stringify(S.riff);
function cambR(f,ked){hist_.push(pcR());if(hist_.length>30)hist_.shift();f(S.riff);if(!ked){S.riff.ed={};nsel=null}save();verR(true)}
function verR(suena){if(run){rfU();RL=[];for(const R of[cur.R,cur.R+1])if(ph[R])ph[R]=rondaR(ph[R].bo);tab();$('s2').textContent='Cambia sobre la marcha.'}else{still();rfU();tab();if(suena){unsolo();audio();playAlone(TL,15/S.bpm)}}}
function rfU(){const f=S.riff,g=(id,l,v)=>$(id).innerHTML=l.map(([a,b])=>`<button data-v="${a}" aria-pressed="${a==v}">${b}</button>`).join('');g('rn',RN,f.n);g('rd',Object.entries(RD).map(([a,b])=>[a,b[0]]),f.d);g('re',RE,f.e);g('rq',RQ,f.q);$('rdt').textContent=RD[f.d][1];$('ratr').disabled=!hist_.length;$('rsg').checked=!!f.sg;
 const e=nsel!=null&&ph[-1]?.call?.find(x=>x.id==nsel);$('rne').hidden=!e||run;$('rnh').hidden=!!e||run;if(e){$('rnn').textContent=`${NOM[md(e.m)]}, ${e.n.s}ª cuerda, ${tr(e.n.f)}`;$('rmu').textContent=e.mu?'Que suene':'Silenciar'}
 $('rgs').innerHTML=S.rfs.map((x,i)=>`<button data-i="${i}" aria-pressed="${JSON.stringify(x.r)==pcR()}">${esc(x.n)}</button>`).join('');$('rbo').hidden=!S.rfs.some(x=>JSON.stringify(x.r)==pcR())}
for(const[id,k]of[['rn','n'],['rd','d'],['re','e'],['rq','q']])$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=k=='n'?+b.dataset.v:b.dataset.v;cambR(f=>{f[k]=v},k=='q');foco(id,'[aria-pressed=true]')};
$('rna').onclick=()=>cambR(f=>{f.a=sem()});$('rdb').onclick=()=>cambR(f=>{f.b=sem()});$('rsg').onchange=()=>cambR(f=>{f.sg=$('rsg').checked?1:0},true);
$('ratr').onclick=()=>{if(hist_.length){S.riff=JSON.parse(hist_.pop());nsel=null;save();verR(true)}};
$('tab').onclick=e=>{const g=e.target.closest('[data-e]');if(!g||run||S.mode!='riff')return;nsel=nsel==+g.dataset.e?null:+g.dataset.e;tab();rfU();if(nsel!=null){audio();unsolo();const k=TL.findIndex(x=>x.id==nsel);tocaR(TL.map(x=>({...x,t:'',mu:0})),k,C.currentTime+.02,15/S.bpm)}};
const ed=f=>cambR(r=>{const o=r.ed[nsel]??={};f(o)},true);$('rma').onclick=()=>ed(o=>o.d=Math.min(8,(o.d||0)+1));$('rme').onclick=()=>ed(o=>o.d=Math.max(-8,(o.d||0)-1));$('rmu').onclick=()=>ed(o=>o.mu=o.mu?0:1);
$('rgu').onclick=()=>{let i=1;while(S.rfs.some(x=>x.n=='Riff '+i))i++;S.rfs.push({n:'Riff '+i,r:JSON.parse(pcR())});save();rfU();$('s2').textContent=`Guardado en este navegador como Riff ${i}.`};
$('rgs').onclick=e=>{const b=e.target.closest('button');if(!b)return;hist_.push(pcR());S.riff=JSON.parse(JSON.stringify(S.rfs[b.dataset.i].r));nsel=null;save();verR(true)};$('rbo').onclick=()=>{S.rfs=S.rfs.filter(x=>JSON.stringify(x.r)!=pcR());save();rfU()};


/* ---------- controles ---------- */
const SG=[],segs=()=>SG.forEach(f=>f());
function seg(id,key,opts,cb){const d=()=>{$(id).innerHTML=opts.map(([v,n])=>`<button data-v="${v}" aria-pressed="${S[key]==v}">${n}</button>`).join('')};d();SG.push(d);$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[key]=typeof S[key]=='number'?+b.dataset.v:b.dataset.v;d();save();cb();$(id).querySelector('[aria-pressed=true]').focus()}}
function txt(){$('zt').textContent=ZT[S.zona];help();$('lt').textContent=lvT(S.lvl);temas();const m=S.mode,p=m=='preg',lb=m=='libre',ri=m=='riff',D=$('demo');document.body.dataset.m=m;D.hidden=!(p||lb||ri);D.style.display=D.hidden?'none':'';$('hold').hidden=!p;$('hold').style.display=p?'':'none';$('next').style.display=m=='solo'&&S.who=='yo'?'none':'';$('next').textContent={preg:'Otra frase',solo:'Otro solo',base:'Sorprendeme',riff:'Otro riff',libre:'Otra consigna'}[m];D.textContent=ri?(S.call?'Que suene el riff':'Lo toco yo'):lb?(jam?'Ahora toco yo':'Que improvise la página'):S.demo?'Ahora contesto yo':'Ver una respuesta';D.setAttribute('aria-pressed',ri?!!S.call:lb?jam:S.demo);$('hold').setAttribute('aria-pressed',hold)}
function redo(){const r=run;mk();base=null;SO=null;last=null;nsel=null;stop();txt();if(S.mode=='base')ui();if(S.mode=='riff')rfU();if(r)start();neck();sheet();arc();if(!run)tab()}
$('dk').innerHTML=`<label class="dx" for="dif"><span>General <b id="vdif"></b></span><input id="dif" type="range" min="1" max="10"></label>`+DP.map(([k,n,a,b])=>`<label class="dx" for="d${k}"><span>${n} <b id="x${k}"></b></span><input id="d${k}" data-k="${k}" type="range" min="${a}" max="${b}"></label>`).join('');
function difUI(){const m=DF[S.dif-1].join()==DP.map(d=>S.df[d[0]]).join(),t=m?`${S.dif} de 10`:'A medida';$('vdif').textContent=m?`${t}, ${DN[S.dif].toLowerCase()}`:t;$('dl').textContent=m?`Dificultad: ${t}`:'Dificultad: a medida';$('dif').value=S.dif;$('dm').disabled=m&&S.dif<2;$('dp').disabled=m&&S.dif>9;for(const[k,,,,v]of DP){$('d'+k).value=S.df[k];$('x'+k).textContent=v[S.df[k]]}}
function setDif(d){S.dif=clamp(d,1,10);const v=DF[S.dif-1];S.df={n:v[0],f:v[1],j:v[2],t:v[3]};difUI();save()}
function difNew(){difUI();save();hold=false;SO=null;if(run){if(S.mode=='solo')compose();else force=true;$('s2').textContent='Cambia en la próxima vuelta.'}else{unsolo();base=null;still();sheet();tab();dots()}txt()}
$('dk').oninput=e=>{const k=e.target.dataset.k;if(k)S.df[k]=+e.target.value;else setDif(+e.target.value);difUI()};$('dk').onchange=difNew;
$('dm').onclick=()=>{setDif(S.dif-1);difNew()};$('dp').onclick=()=>{setDif(S.dif+1);difNew()};
$('up').checked=S.up;$('up').onchange=()=>{S.up=$('up').checked;save()};difUI();
const ZT={todo:'Las frases arrancan en distintos lugares y cambian de zona con un slide. El solo sube por el mástil hasta el clímax.',0:'Junto a la cejuela, mezclando cuerdas al aire. La mano casi no se mueve.',1:'La zona de abajo, pegada a los acordes abiertos.',2:'La zona más cómoda para la mano. Buena para empezar.',3:'La zona del medio. Enseguida encontrás bends cómodos.',4:'La zona alta, para momentos intensos.',5:'Lo mismo que al aire hasta el 3, una octava más arriba.',6:'Bien agudo. Los trastes son más angostos: conviene tocar pocas notas y sostenerlas.'};
const HM={libre:['Improvisar libre','La banda suena en loop y vos tocás lo que quieras, en la pantalla o en tu guitarra.',['Dale a <b>Empezar</b> y mirá qué cuerdas bajan: ahí podés descansar.','Tocá pocas notas y dejá silencios. Una <b>frase</b> es una idea corta que empieza, dice algo y para, como una oración.','Cada ocho compases aparece una <b>consigna</b>. Es opcional: cambiala con Otra consigna.','<b>Que improvise la página</b> toca sola por todo el mástil. Apenas tocás un punto, seguís vos.','Con la banda parada, tocá un acorde de arriba para ver su mapa.','Para cambiar de canción, tono o género, tocá el nombre arriba a la izquierda o entrá a <b>Canción</b>.']],
preg:['Contestar frases','La página toca una frase de dos compases y te deja dos para contestar. Cada frase se trabaja en tres vueltas.',['Primera vuelta: la imitás.','Segunda: mismo comienzo, otro final.','Tercera: contestás con una idea tuya.','<b>Ver una respuesta</b> toca una posible, por si te quedás en blanco.','Con la banda parada, <b>Escuchar lenta</b> sirve para sacarla de a poco.','En la tablatura: h es hammer-on, p es pull-off, una raya inclinada es slide, la flecha es bend y la onda, vibrato.']],
solo:['Armar un solo entero','Cinco momentos que suben hasta el clímax y vuelven. La banda acompaña sola.',['<b>Ejemplo:</b> la página toca todo. Escuchá cómo vuelve la idea del arranque.','<b>Nos turnamos:</b> dos compases ella, dos vos.','<b>Toco yo:</b> solo la banda y el mapa.','La zona clara muestra las notas de ese momento. Las demás las podés usar igual.','Con la banda parada, tocá un momento de la curva y después <b>Practicar solo esta parte</b> para repetirlo.']],
riff:['Fabricar un riff','Un riff es una idea corta que se repite. Acá son cuatro piezas, y cada una se cambia sin tocar las demás.',['<b>Ritmo:</b> cuántos golpes y dónde caen.','<b>Dibujo:</b> cómo se mueven las notas sobre ese ritmo.','<b>Remate:</b> qué pasa en los últimos dos tiempos, antes de volver a empezar.','<b>Toque:</b> PM quiere decir palm mute, la mano derecha apoyada sobre el puente.','Con la banda parada, tocá una nota de la tablatura para moverla o silenciarla.','<b>Lo toco yo</b> lo saca de la banda para que lo toques vos. <b>Zapar encima</b> lo deja sonando y te lleva al mapa.','<b>Sigue los acordes</b> corre el riff con cada acorde. Sin eso, queda quieto en el tono.']],
base:['Tu canción','Todo sale de acá: el mapa, las frases, el solo y los riffs usan este tono y estos acordes.',['Escribí o pegá los acordes, uno por compás: <b>Am F C G</b>. También sirve <b>Lam Fa Do Sol</b>. Para repetir, <b>Am x2</b> o <b>%</b>.','Si en un compás hay dos acordes, escribilos como dos compases y duplicá el tempo.','Entran hasta 32 compases. Si la estrofa y el estribillo son distintos, guardalos como dos canciones.','El tono se deduce de los acordes. A veces hay dos respuestas posibles: si sabés cuál es, elegilo vos.','<b>Más grave</b> y <b>Más agudo</b> corren todo medio tono, para que quede cómodo o coincida con la grabación.','El género cambia la batería, el bajo, la guitarra y el tempo.']]};
function help(){const[a,b,l]=HM[S.mode];$('hm').innerHTML=`<h3>${a}</h3><p>${b}</p><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`}
const PA=[['bt','pt1','-'],['bh','ph1','ay'],['bs','ps1','aj']],tabsP=()=>PA.forEach(([,p,k])=>$(p).querySelectorAll('[data-t]').forEach(e=>e.hidden=e.dataset.t!=S[k]));
function panel(p,back){for(const[b,q]of PA){const o=q==p&&$(q).hidden;$(q).hidden=!o;$(b).setAttribute('aria-expanded',o);if(q=='pt1')afOpen(o);if(o){help();$(q).focus({preventScroll:true})}else if(back&&q==p)$(b).focus({preventScroll:true})}}
for(const[b,p]of PA){$(b).onclick=()=>panel(p,true);$(p).querySelector('[data-x]').onclick=()=>panel(p,true)}
addEventListener('keydown',e=>{if(e.key=='Escape'){const o=PA.find(([,p])=>!$(p).hidden);if(o)panel(o[1],true)}});
seg('ay','ay',[['modo','Este modo'],['mapa','El mapa'],['tec','Técnicas']],()=>{tabsP();$('ph1').querySelector('.bd').scrollTop=0});seg('aj','aj',[['banda','Banda'],['notas','Notas'],['frases','Frases'],['guitarra','Guitarra']],()=>{tabsP();$('ps1').querySelector('.bd').scrollTop=0});tabsP();
seg('afin','afin',Object.entries(AF).map(([k,v])=>[k,v[0]]),()=>{fija=null;okS.clear();hist=[];afUI();if(PUEDE&&afi)afCero()});afUI();
seg('zona','zona',[['todo','Todo el mástil'],['0','Al aire a 3'],['1','3 a 6'],['2','5 a 8'],['3','7 a 10'],['4','9 a 12'],['5','12 a 15'],['6','14 a 17']],()=>{if(!all4()&&!ZK().includes(+S.zona)){S.ran='todo';segs();save()}redo()});seg('ran','ran',[['todo','Entero, hasta el 17'],['medio','Trastes 3 a 12']],()=>{if(!all4()&&!ZK().includes(+S.zona)){S.zona='todo';segs();save()}redo()});
seg('mode','mode',[['libre','Libre'],['preg','Frases'],['solo','Solo'],['riff','Riffs'],['base','Canción']],redo);
seg('who','who',[['yo','Toco yo'],['turno','Nos turnamos'],['ej','Ejemplo']],()=>{txt();act=null;sheet();tab();dots()});seg('len','len',[[0,'20 compases'],[1,'32 compases']],redo);
seg('lvl','lvl',LV.map((l,i)=>[i,l]),redo);
seg('snd','snd',[['auto','La del género'],['limpia','Limpia'],['crunch','Con crunch'],['pesada','Pesada']],()=>{audio();if(!run){S.mode=='riff'?verR(true):strum(0)}});
seg('lab','lab',[['nota','Nota'],['traste','Traste'],['grado','Grado']],()=>dots());
seg('int','int',[[0,'Íntima'],[1,'Banda'],[2,'Explosión'],[3,'Va creciendo']],()=>{});
$('mix').innerHTML=`<label class="mx" for="bpm"><span id="bl"></span><input id="bpm" type="range" min="40" max="180" value="${S.bpm}"></label>`+[['l','Guitarra guía'],['c','Guitarra de la banda'],['a','Atmósfera'],['b','Bajo'],['d','Batería']].map(([k,n])=>`<label class="mx" for="v${k}">${n}<input id="v${k}" data-k="${k}" type="range" min="0" max="100" value="${S.vol[k]}"></label>`).join('');
const bl=()=>{$('bl').textContent=$('tb2').textContent='Tempo: '+S.bpm;$('bpm').value=$('bp2').value=S.bpm},tem=v=>{S.bpm=S.song.bpm=+v;bl();sync();save()};bl();$('bp2').oninput=e=>tem(e.target.value);
$('mix').oninput=e=>{const k=e.target.dataset.k;if(k){S.vol[k]=+e.target.value;vols()}else tem(e.target.value);save()};
$('play').onclick=()=>run?stop():start();
$('demo').onclick=()=>{if(S.mode=='libre'){jam=!jam;jf=0;jr=0;txt();if(jam&&!run)start();return}if(S.mode=='riff'){S.call=S.call?0:1;save();txt();$('s2').textContent=S.call?'La banda te deja el lugar: el riff lo tocás vos.':'El riff vuelve a sonar.';if(!run)start();return}S.demo=!S.demo;save();txt();sheet();tab()};
$('next').onclick=()=>{if(S.mode=='solo'){SO=null;if(run){stop();start()}else{unsolo();still();sheet();tab();dots()}return}
 if(S.mode=='base'){surprise();if(!run)start();return}if(S.mode=='riff'){cambR(f=>Object.assign(f,nuevoR()));return}force=true;hold=false;txt();if(!run){force=false;unsolo();if(S.mode=='preg'){base=newBase();still();sheet();tab();dots();playAlone((audio(),TL),15/S.bpm)}else start()}else $('s2').textContent='Cambia en la próxima vuelta.'};
$('hold').onclick=()=>{hold=!hold;txt()};
for(const k of['ear','left']){$(k).checked=S[k];$(k).onchange=()=>{S[k]=$(k).checked;save();neck();sheet();tab()}}
addEventListener('keydown',e=>{if(e.key==' '&&!e.target.matches('input,button,textarea,select,summary')){e.preventDefault();run?stop():start()}});
$('sn').onclick=()=>{S.aj='banda';segs();tabsP();if($('ps1').hidden)panel('ps1');$('tem2').focus()};mk();txt();still();quieto();idle();requestAnimationFrame(water);let lw=0;const ro=new ResizeObserver(()=>{const w=$('sc').clientWidth+'x'+$('sc').clientHeight;if(w!=lw){lw=w;neck();sheet();tab();arc();if(S.mode=='base')ctab(shown)}});neck();sheet();tab();arc();if(S.mode=='base')ui();if(S.mode=='riff')rfU();ro.observe($('sc'));

}
