// App original (etapa 1), ahora como módulo empaquetado por Next.
// Las partes que pasan a src/core/ se importan desde ahí.
// La generación de frases, solos y riffs vive en src/core/generacion: G es el
// generador, que lee S en vivo y comparte el azar de la app.
// El sonido y el reloj viven en src/audio (Tone.js y muestras grabadas): M y RJ.
import {
  CALIDADES, CANCIONES, CIFRADO_SOSTENIDOS, GENEROS, GOLPES, MODOS, NOTAS_SOSTENIDOS, PATRONES, X,
  acorde as acordeBase, adapta, crearAzar, iv, kind, lee, md, nombreAcorde, notacionDe, pega, propios,
  siente, tema as crearTema, tonoDe as tonoDeBase, versiones as versionesBase,
  CANTIDADES, DIBUJOS, Generador, NIVELES_DIFICULTAD, NOMBRES_DIFICULTAD, PARAMETROS_DIFICULTAD, REMATES,
  SECCIONES_SOLO, TODAS_LAS_NOTAS, TOQUES, VUELTAS_POR_SECCION, ZONAS, armar as armarRiff, nuevoRiff,
  plano as planoRiff, porAltura, semilla, ubicarNota,
  textoDeZonas,
  zonasElegidas,
} from "@/core";
import { EntradaGuitarra, MotorAudio, Reloj, SeguidorDeNotas, bajarMuestras, conSwing, hz as hzAudio, puedeUsarMicrofono, suavizarNivel } from "@/audio";
// El mástil es un componente de React (src/components/mastil): esta app calcula
// qué notas se ven y lo publica en su store (src/estado/mastil).
import { sugeridas as sugerir } from "@/components/mastil/enlaces";
import { ahora, registrarToque, tiendaMastil } from "@/estado/mastil";
// El estado (S) se carga, migra y guarda en src/estado/zapada (Zustand).
import { iniciarEstado, publicar, tiendaZapada } from "@/estado/zapada";
import { AL_AIRE, Banda, intensidadDe } from "@/motor/banda";
import { Improvisador } from "@/motor/improvisacion";
import { Rondas } from "@/motor/rondas";
import { escenaDelMastil, notasDeTablatura, tecnicaDe, tituloDeTablatura, zonaDelSolo } from "@/motor/escena";
import { INTERVALOS, consignaDeRespuesta, traste, notasEnOrden, posicion, resumenDelSolo, textoDeBend, textoDeFrase, textoDeNota, textoDeTipo, textoDelCierre, textoEnReposo, textoFueraDeLaVista } from "@/motor/textos";
// Los Ajustes son de React (src/components/ajustes): lo que todavía hace esta
// app se registra en el puente, y el micrófono se publica en su store.
import { tiendaMicrofono } from "@/estado/microfono";
import { registrarAcciones } from "@/estado/puente";
// La cabecera, el aviso y la barra son de React (src/components/app): lo que
// muestran se publica en src/estado/pantalla.
import { abrirPanel, textoDe, tiendaPantalla } from "@/estado/pantalla";
// Los paneles (Afinador, Ayuda, Ajustes) son de React (src/components/paneles).
// El afinador vive en src/estado/afinador: acá solo se le pasa lo que se oye.
import * as afinador from "@/estado/afinador";
// La tablatura es de React (src/components/tablatura): se publica en su store.
import { tiendaTablatura } from "@/estado/tablatura";
import { tiendaRiff } from "@/estado/riff";
import { tiendaCompas } from "@/estado/compas";
// El mapa del modo Solo es de React (src/components/solo).
import { tiendaSolo } from "@/estado/solo";

export function iniciar() {
const $=i=>document.getElementById(i),OPEN=[64,59,55,50,45,40];
/* ---------- núcleo: teoría, guitarra y datos vienen de src/core ---------- */
const azar=crearAzar(),rnd=azar.siguiente,pick=azar.elegir,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* NOM y CI cambian según el tono (ponNombres): el resto del código los lee en vivo */
const NOM=[...NOTAS_SOSTENIDOS],CI=[...CIFRADO_SOSTENIDOS],MO=MODOS,QU=CALIDADES,PT=PATRONES,BR=GOLPES,GE=GENEROS,TE=CANCIONES,tema=crearTema;
/* el acorde del núcleo, más su nombre según la notación del tono actual */
const chm={};
const acorde=id=>chm[id]??=(c=>({...c,get n(){return nombreAcorde(c,CI)}}))(acordeBase(id));
const tonoDe=ids=>tonoDeBase(ids);
function ponNombres(k){const n=notacionDe(k);NOM.splice(0,12,...n.notas);CI.splice(0,12,...n.cifrado)}
const versiones=(id,full)=>versionesBase(id,full,CI);

const nm=x=>NOM[md(x)];
/* los textos (intervalos, qué es cada nota, consignas) están en src/motor/textos */
/* las consignas de Libre están en src/motor/rondas */

/* S: copia de trabajo del estado (lo guardado ya viene migrado y validado) */
let S=structuredClone(iniciarEstado());
let sel=0,VRm={};const G=new Generador(S,azar);
/* guardar = publicar en el store, que lo guarda en el navegador y avisa a React */
const save=()=>{if(S.song.id[0]=='m'&&S.mis[+S.song.id.slice(1)])S.mis[+S.song.id.slice(1)]=JSON.parse(JSON.stringify(S.song));eco=true;try{publicar(S)}finally{eco=false}};let eco=false;
/* G.bo: en qué compás de la canción empieza la ventana de cuatro que está sonando */
const NC=()=>S.song.c.length,ix=b=>md(G.bo+b,NC()),cid=b=>S.song.c[ix(b)],ch=b=>acorde(cid(b)),vers=i=>VRm[S.song.c[i]]??=versiones(S.song.c[i],G.cf),sh_=i=>{const v=vers(i);return v[Math.min(S.song.v[i]||0,v.length-1)]},shape=b=>sh_(ix(b)),cn=b=>shape(b)[0];
const conBO=(b,f)=>G.conVentana(b,f),TO=()=>S.song.k.r,casa=()=>{const k=S.song.k,i=S.song.c.findIndex(c=>acorde(c).r==k.r&&!acorde(c).t.includes(6));return i<0?k.r+':'+(MO[k.mo].m?'m':'M'):S.song.c[i]},muda=()=>S.mode=='base'||S.mode=='riff';
/* notas del mapa sobre cada acorde (PC) y escala completa sobre ese acorde (FU) */
const FU=c=>G.escalaSobre(c),vale=G.vale,MP=G.notasSobre;
const ALL=TODAS_LAS_NOTAS,tr=traste;
const ZN=ZONAS;
/* primer y último traste a la vista, y qué zonas entran ahí */
const LI=()=>G.primerTraste,LS=()=>G.ultimoTraste,NF=()=>G.trastesVisibles,ZK=()=>G.zonasVisibles(),veci=z=>G.vecinas(z);
/* G.mapn: lo que se ve; pz(z): de dónde salen las frases en cada zona */
function mk(){ponNombres(S.song.k);VRm={};G.actualizar()}
const byM=porAltura;
const pz=z=>G.zonaFrases(z);

/* ---------- dificultad ---------- */
const DF=NIVELES_DIFICULTAD,DN=NOMBRES_DIFICULTAD,DP=PARAMETROS_DIFICULTAD;

/* ---------- frases (src/core/generacion) ---------- */
const encaja=(l,off)=>G.encaja(l,off),ending=call=>G.respuestaQueCierra(call),newBase=()=>G.nuevaBase(),newAns=()=>G.nuevaRespuesta(),all4=()=>S.zona=='todo',zonasVen=()=>(zonasElegidas(S.zona)??[]).every(z=>ZK().includes(z));

/* ---------- solo entero (src/core/generacion) ---------- */
const SEC=SECCIONES_SOLO,LEN=VUELTAS_POR_SECCION;
let all=[];
/* las rondas (qué suena en cada vuelta) están en src/motor/rondas */
const RO=new Rondas(G,azar,()=>S,d=>setDif(d)),IM=new Improvisador(azar),compose=()=>RO.componer();
const curP=()=>{if(!RO.solo)compose();return RO.vueltas[cur.R]?.P||RO.solo.find(x=>x.sec==curS()).P};
const curS=()=>run&&RO.vueltas[cur.R]?.sec!=null?RO.vueltas[cur.R].sec:RO.seccion,zn=()=>G.mapn;
const seeA=()=>S.mode=='riff'?true:S.mode=='preg'?S.demo:S.mode=='solo'&&S.who=='ej',seeC=()=>S.mode=='preg'||S.mode=='riff'||(S.mode=='solo'&&S.who!='yo');
const part=(p,o)=>!p?.call||!seeC()?[]:o<32?p.call:seeA()?p.ans:[];
const round=R=>RO.preparar(R),serie=()=>RO.serie(),rondaR=bo=>RO.vueltaDeRiff(bo);
/* el acorde que sigue, aunque la vuelta próxima arranque en otro compás */
const sig=b=>{if(b<3||!run)return[cn(b+1),ch(b+1)];const bo=RO.ventanaSiguiente(cur.R);return conBO(bo,()=>[cn(0),ch(0)])};

/* ---------- sonido ---------- */
/* el motor (src/audio) hace la mezcla con Tone.js y toca con muestras grabadas */
const M=new MotorAudio(),RJ=new Reloj(),BA=new Banda(M);let C,bus={};bajarMuestras();
function audio(){const nuevo=!C;M.iniciar();C=M.ctx;bus=M.bus;if(nuevo){sync();vols()}}
const sync=()=>{if(C){M.tempo(S.bpm);RJ.tempo(S.bpm);M.acustica=['balada','ambiental'].includes(S.song.g)}};
const vols=()=>{if(C)M.volumenes(S.vol)};
const hz=hzAudio,str=(m,t,d,v,to,T,br,vib)=>M.cuerda(m,t,d,v,to,T,br,vib);
const lead=(m,t,d)=>str(m,t,d,.9,bus.li,16,.6,d>.5);
/* en blues las corcheas van con balanceo: la segunda llega tarde */
const W_=b=>GE[S.song.g].sw?conSwing(b):b;
/* notas ligadas: una sola púa para todo el ligado, con bends y vibrato */
const chain=(l,k,t,sp,to=bus.li)=>M.ligada(l,k,t,sp,W_,!!S.tec.v,to);
const osc=(ty,f0,f1,t,d,v,to,cut,at)=>M.oscilador(ty,f0,f1,t,d,v,to,cut,at),nz=(t,d,v,ty,f)=>M.ruido(t,d,v,ty,f),pad=(c,t,d,v=1)=>M.colchon(c.p,t,d,v);
// un golpe de la batería grabada; si todavía no cargó, la versión sintetizada
const gp=(p,t,v,sint)=>{if(!M.golpe(p,t,v))sint()};
/* la banda (colchón, acompañamiento, bajo y batería) está en src/motor/banda */
const LO=AL_AIRE,patr=()=>S.song.p||PT[GE[S.song.g].p],son=()=>S.snd=='auto'?GE[S.song.g].snd:S.snd,gb=()=>BA.bus(son());
/* un casillero del patrón de la mano derecha sobre el compás b de la ventana */
const hit=(b,i,t,sp)=>BA.golpeDeMano(patr(),i,t,sp,shape(b)[1],ch(b),GE[S.song.g],son());
/* riff de la fábrica, si la banda lo toca: se arma de a dos compases */
let RL=[];
function band(st,t,sp){const b=(st>>4)&3,R=st>>6,X=S.mode=='solo'?SEC[RO.vueltas[R].sec]:null,riff=S.mode=='riff'||(S.song.rf&&S.mode!='base');
 if(riff){const rf=S.mode=='riff'?S.riff:S.song.rf;if(!(st&31)||!RL.length)RL=armar(rf,(st>>5&1)*2);if(S.mode!='riff'||!S.call)RL.forEach((e,k)=>{if(Math.floor(e.b+.001)==(st&31))tocaR(RL,k,t+(W_(e.b)-W_(st&31))*sp,sp)})}
 BA.paso({i:st&15,b,t,sp,acorde:ch(b),trastes:shape(b)[1],genero:GE[S.song.g],patron:patr(),intensidad:intensidadDe(S.int,R,X),redoble:!!X?.f,mano:!riff,sonido:son()})}

/* ---------- reloj ---------- */
let end=null;function finale(t){const c=acorde(casa());BA.final(t,c,versiones(c.id,G.cf)[0][1])}
let run=false,st=0,q=[],cur={b:0,R:-1,i:0},mark=null,rec=[],act=null;
/* el reloj (src/audio) llama a cuenta en cada negra de la entrada y a paso en cada semicorchea */
const cuenta=(n,t)=>{BA.cuenta(n,t);q.push({t,c:5-n})};
function paso(nt){if(!run||end!=null)return;const sp=15/S.bpm;
  if(S.mode=='solo'&&!RO.practicando&&st>=LEN[S.len].reduce((a,b)=>a+b)*64){if(end==null){finale(nt);end=nt+5.5;q.push({t:nt,f:1})}return}
  if(!(st&63))round(st>>6);const p=RO.vueltas[st>>6],o=st&63,ts=nt+(W_(st)-st)*sp,bo0=G.bo;G.bo=p.bo;
  if(S.mode=='libre'&&jam)jamStep(st,ts,sp);
  if(S.mode!='riff'){const l=part(p,o),k=l.findIndex(e=>Math.floor(e.b+.001)==(o&31));if(k>=0&&!l[k].t)chain(l,k,nt+(W_(l[k].b)-(o&31))*sp,sp)}
  band(st,ts,sp);G.bo=bo0;q.push({t:ts,s:st,sp});st++}
function frame(){if(!run)return;if(end!=null&&C.currentTime>end){stop(true);return}const now=C.currentTime-(C.outputLatency||0);while(q[0]&&q[0].t<=now){const x=q.shift();if(x.n){act=x;dots();tabOn()}else if(x.c)textoDe('tocar').textContent=x.c;else if(x.f){mark=null;act=null;moon(-1);{const i=S.song.c.indexOf(casa());G.bo=i<0?G.bo:i&~3;cur.b=i<0?cur.b:i&3}cur.R=-1;recap();sky();dots();tabOn();arcP(1e3)}else{if(!mark)textoDe('tocar').textContent='Parar';mark=x;onStep(x.s)}}
 if(mark){const z=clamp((now-mark.t)/mark.sp,0,1);moon((mark.s&63)+z);if(S.mode=='solo')arcP((mark.s+z)/64)}requestAnimationFrame(frame)}
function start(){audio();IM.reiniciar();end=null;all=[];still();M.precargar(new Set((S.mode=='solo'?RO.solo.flatMap(x=>[...x.call,...x.ans]):S.mode=='preg'?RO.base:[]).map(e=>e.n.m)));run=true;unsolo();st=0;RO.empezar();q=[];mark=null;rec=[];textoDe('tocar').textContent='…';RJ.iniciar({bpm:S.bpm,cuenta:4,alContar:cuenta,alPaso:paso});requestAnimationFrame(frame);if(S.mode=='riff')rfU()}
function stop(done){run=false;tiendaCompas.setState({suena:null});end=null;RJ.parar();M.callar();mark=null;act=null;rec=[];cur={b:0,R:-1,i:0};G.bo=0;RL=[];still();quieto();textoDe('tocar').textContent='Empezar';if(done!==true)idle();arc();sky();sheet();moon(-1);dots();tab();if(S.mode=='riff')rfU()}
function still(){RO.quieta()}
/* con la banda parada, qué acorde muestra el mapa */
function quieto(){if(S.mode=='base'){sel=Math.min(sel,NC()-1);G.bo=sel&~3;cur.b=sel&3;return}const i=[0,1,2,3].findIndex(b=>cid(b)==casa());cur.b=i<0?0:i}
function onStep(s){const R=s>>6,o=s&63,b=o>>4,i=o&15,nr=R!=cur.R,nb=b!=cur.b||nr,p=RO.vueltas[R];
 let fb='';if(nr){if(S.mode=='preg'&&rec.length){const z=rec[rec.length-1],c=ch(z.o>>4);fb=textoDelCierre(z.m,c,c.n,NOM)}const p0=RO.vueltas[R-1];if(S.mode=='preg'&&p0?.k==0&&rec.length>1&&!S.demo)fb=notasEnOrden(p0.call.map(e=>e.m),rec.map(e=>e.m));rec=[];G.bo=p.bo}
 cur={b,R,i};const a0=act;act=null;
 {const k=(o&31)+.5;act=part(p,o).find(e=>e.b<=k&&k<e.b+e.d)||(a0?.t2&&mark.t<a0.end-.02?a0:null)}
 if(S.mode=='solo'){const z=SEC[p.sec],T=z.t[p.j%z.t.length],nx=RO.vueltas[R+1]||(!RO.practicando&&RO.solo&&RO.solo[R+1]);
  const T2=T.replace('{T}',nm(TO()));if(nr){arcS();tell(S.who=='turno'?z.n+': escuchá una idea':z.n,T2)}if(S.who=='turno'&&o==32)tell(z.n+': te toca',T2);
  if(o==48&&!RO.practicando&&nx&&nx.sec!=p.sec)tell('En un compás: '+SEC[nx.sec].n,SEC[nx.sec].pr);if(o==48&&!RO.practicando&&!nx)tell('Último compás',`Buscá ${nm(TO())} y dejala sonar hasta el acorde final.`)}
 if(S.mode=='preg'&&p.call){
  if(nr)tell('Escuchá la pregunta',fb||'Fijate en el ritmo y en qué nota termina.');
  if(o==32||(nr&&o>32)){const z=p.ans[p.ans.length-1],c=ch(2+(z.b>>4)),w=`${NOM[z.m%12]}, ${INTERVALOS[iv(z.m,c)]} de ${c.n}`,x=consignaDeRespuesta(p.k,!!S.demo,w);tell(x.titulo,x.texto)}}
 if(S.mode=='libre'&&nr&&p.con&&(RO.vueltas[R-1]?.con!==p.con))tell(p.con[0],p.con[1]);
 if(nr)sheet();if(S.mode=='base')tiendaCompas.setState({suena:{b:ix(b),i}});if(nr&&S.mode=='riff')rfU();if(nr||o==32)tab();else if(a0!==act)tabOn();if(nb)sky();if(nb||a0!==act||i==12)dots()}
const tell=(a,b)=>tiendaPantalla.setState({titulo:a,texto:b});
function recap(){tell('Terminó el solo',resumenDelSolo(all,SEC,TO(),NOM))}
function idle(){const x=textoEnReposo({modo:S.mode,seccion:SEC[RO.seccion],tonica:nm(TO()),cancion:S.song});tell(x.titulo,x.texto)}

/* ---------- acordes del compás ---------- */
function sky(){const b=cur.b;tiendaPantalla.setState({acorde:cn(b),despues:sig(b)[0],actual:b})}
function sheet(){const n=NC(),k=Math.max(n<4?n:4,run||S.mode!='base'?4:1);tiendaPantalla.setState({compases:[0,1,2,3].slice(0,k).map(b=>cn(b)),siguientes:n>4&&!run&&S.mode=='libre'?`Compases ${ix(0)+1} a ${ix(3)+1} de ${n}. Ver los que siguen`:null});sky()}
function moon(o){if(tiendaPantalla.getState().progreso!==o)tiendaPantalla.setState({progreso:o})}
registrarAcciones({verSiguientes:()=>{G.bo=G.bo+4>=NC()?0:G.bo+4;cur.b=0;sheet();dots();textoDe('texto').textContent=`Compases ${ix(0)+1} a ${ix(3)+1} de ${NC()}.`},tocarCompas:b=>{if(S.mode=='base'){if(run)return;sel=ix(b);quieto();strum(sel);ui();sheet();return}if(run)return;audio();cur.b=b;const c=ch(b),t=C.currentTime+.02;pad(c,t,2.4);shape(b)[1].map((f,x)=>f<0?0:LO[x]+f).filter(Boolean).forEach((m,i)=>str(m,t+i*.14,2,.5,bus.ci,5,.5));sky();dots();textoDe('texto').textContent=`${cn(b)}: las cuerdas bajan en las notas de este acorde.`}});

/* ---------- improvisación de la página ---------- */
let jam=false;
/* que improvise la página: src/motor/improvisacion */
function jamStep(st,t,sp){const b0=st&3,c=ch((st>>4)&3),l=IM.paso(st,c,MP(c),S.tec);if(!l)return;
 chain(l,0,t,sp);for(const e of l)q.push({...e,t2:1,end:t+(W_(e.b+Math.min(e.d,5))-W_(b0))*sp,t:t+(W_(e.b)-W_(b0))*sp,x:e.x,k:e.t});q.sort((a,b)=>a.t-b.t)}

/* ---------- tablatura ---------- */
let TL=[];
function tab(){const p=RO.vueltas[cur.R],RI=S.mode=='riff',ve=seeC();if(!ve||!p?.call){tiendaTablatura.setState({visible:ve});return}const me=run&&mark&&(mark.s&63)>=32,ans=me&&seeA();TL=ans?p.ans:p.call;
 tiendaTablatura.setState({visible:true,titulo:tituloDeTablatura({modo:S.mode,segunda:!!me,respuesta:!!ans,acordesDelRiff:RI&&S.riff.sg?[cn(me?2:0),cn(me?3:1)]:null,oido:!!S.ear,seccion:S.mode=='solo'?SEC[p.sec].n:undefined}),
  cantidad:S.ear||RI?'':TL.length+' notas',parado:!run,riff:RI,oido:S.ear&&!RI,atenuada:!!(me&&!ans),seleccionada:nsel??null,activa:TL.indexOf(act),
  notas:notasDeTablatura(TL)})}
function tabOn(){tiendaTablatura.setState({activa:TL.indexOf(act)})}
let tms=[];function unsolo(){tms.forEach(clearTimeout);tms=[];M.callar();act=null}
function playAlone(l,sp,at=0){const t=C.currentTime+.06+at;l.forEach((e,k)=>{if(!e.t)e.rf?tocaR(l,k,t+W_(e.b)*sp,sp):chain(l,k,t+W_(e.b)*sp,sp);tms.push(setTimeout(()=>{act=e;tabOn();dots()},(at+.06+W_(e.b)*sp)*1000))});const z=l[l.length-1];tms.push(setTimeout(()=>{act=null;tabOn();dots()},(at+(z.b+z.d)*sp)*1000))}
registrarAcciones({escucharFrase:lenta=>{audio();unsolo();playAlone(TL,(lenta?25:15)/S.bpm)}});

/* ---------- técnicas ---------- */
const G5={s:3,f:5,m:60},G7={s:3,f:7,m:62},E=(b,d,n,t='',x='',m=n.m)=>({b,d,n,t,x,m,ok:1});
// Las notas de cada técnica (sin y con la técnica); los textos están en src/components/ayuda/textos.ts.
const TC={h:[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'h')]],
p:[[E(0,4,G7),E(4,7,G5)],[E(0,4,G7),E(4,7,G5,'p')]],
s:[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'s')]],
b:[[E(0,8,G7)],[E(0,11,G7,'','b',64)]],
v:[[E(0,8,G7)],[E(0,12,G7,'','v')]]};
registrarAcciones({oirTecnica:k=>{if(run)stop();audio();unsolo();const x=TC[k],z=x[0].at(-1),sp=.14;playAlone(x[0],sp);playAlone(x[1],sp,(z.b+z.d)*sp+.7)}});

/* ---------- el mástil ---------- */
/* qué notas se ven y cómo: lo dibuja el componente Mastil (React) sobre el mar */
const gid=n=>(n.s-1)*18+n.f,ok60=n=>n.f>=LI()&&n.f<=LS();
let tap=null,tt,last=null,lastT=-9,seen=null,ph2=[],SUG=[],mio=null,pausa=null;
/* una nota que suena (de quien toca, de la página o del micrófono) */
// las últimas notas tocadas: dicen dónde está la mano (para ubicar las del micrófono)
let oidas=[];const note=(n)=>{if(!ok60(n))return;last=n;lastT=ahora();oidas.push({s:n.s,f:n.f,t:lastT});if(oidas.length>8)oidas.shift();registrarToque(gid(n),kind(n.m,ch(cur.b)));textoDe('posicion').textContent=posicion(n.s,n.f);clearTimeout(pausa);pausa=setTimeout(closeP,1900)};
const neck=()=>dots();
function dots(){const c=ch(cur.b),hide=S.ear&&run;
 const a=act&&!hide?act.n:null;if(act!==seen){seen=act;if(a){note(a);mio=null}}const ai=a&&ok60(a)?gid(a):-1;
 const E=escenaDelMastil({acorde:c,siguiente:run&&cur.i>=12?sig(cur.b)[1]:null,mapa:MP(c),todas:ALL,primerTraste:LI(),suena:ai,tocada:tap,etiqueta:S.lab,nombres:NOM,zonaDelSolo:S.mode=='solo'?new Set(curP().map(gid)):null,ultima:last});
 SUG=S.enl=='renovados'&&mio!=null&&!hide?sugerir(E.visibles.find(n=>n.i==mio),E.visibles):[];
 tiendaMastil.setState({notas:E.notas,primerTraste:LI(),ultimoTraste:LS(),sugeridas:SUG,zona:S.mode=='solo'?zonaDelSolo(curP()):null,soloAgua:muda()});
 tiendaTablatura.setState({tecnica:hide?'':tecnicaDe(act,NOM)})}
// tocar una nota en la pantalla suena con la guitarra grabada, sin vibrato; mientras cargan las
// muestras no suena (el sonido sintetizado de respaldo parecía un sintetizador)
function play1(n,mic){if(!mic){audio();if(jam){jam=false;txt()}if(M.tieneMuestras("electrica"))str(n.m,C.currentTime+.005,run?.9:1.6,.9,bus.li,16,.6,false)}const c=ch(cur.b),k=kind(n.m,c);tap=n.i;note(n);mio=gid(n);dots();clearTimeout(tt);tt=setTimeout(()=>{tap=null;dots()},420);ph2.push(k);
 const msg=textoDeNota(n,c,cn(cur.b),vale(n.m,c),NOM);
 if(run&&mark){const o=Math.max(0,(mark.s&63)+clamp((C.currentTime-(C.outputLatency||0)-mark.t)/mark.sp,0,1)-(mic?.09/mark.sp:0));if(S.mode=='libre'||(S.mode=='solo'&&S.who=='yo')||o>=31){rec.push({o,m:n.m,k});if(S.mode=='solo')all.push({m:n.m,sec:curS()});textoDe('texto').textContent=msg}}else textoDe('texto').textContent=msg}
tiendaMastil.setState({alTocar:i=>play1(ALL[i])});
function closeP(){if(ph2.length>2){const k=ph2[ph2.length-1];S.luces=(S.luces+k).slice(-40);save();if(S.mode=='libre')textoDe('texto').textContent=textoDeFrase(ph2.length,k)}ph2=[]}
const oirTipo=k=>{audio();let c=ch(cur.b),n=MP(c).find(n=>n.m>=57&&kind(n.m,c)==k)||null,m=n?.m;
 if(m==null)for(let x=60;x<72;x++)if(FU(c).has(x%12)&&kind(x,c)==k){m=x;break}
 if(m==null)return;const t=C.currentTime+.02;if(!run){pad(c,t,2.6);osc('triangle',hz(c.b+12),hz(c.b+12),t,2.6,.4,bus.b,400,.03)}
 const T=k=='t';lead(m,t+(run?0:.5),T?1.1:2);if(T)lead(m-1,t+(run?1.1:1.6),1.6);
 textoDe('texto').textContent=textoDeTipo(m,c,c.n,NOM);if(n){tap=n.i;note(n);dots();clearTimeout(tt);tt=setTimeout(()=>{tap=null;dots()},900)}};registrarAcciones({oirTipo});

/* ---------- oído: detecta qué nota suena ---------- */
/* la altura se detecta en un AudioWorklet (src/audio/oido-worklet.ts) */
/* el seguidor de notas (ataque, ligado, bend, vibrato) está en src/audio/seguidor */

/* ---------- entrada de la guitarra ---------- */
const PUEDE=puedeUsarMicrofono();
let mon=false,afi=false,hear=-9,bajo=0;const reloj=()=>performance.now()/1000;
const TR=new SeguidorDeNotas(e=>{if(!mon||afi)return;if(e.k=='nota')oi(e);else if(e.k=='bend')oiBend(e);else if(lastMic&&reloj()-lastMic<2)textoDe('posicion').textContent+=textoDe('posicion').textContent.includes('vibrato')?'':', vibrato'});let lastMic=0;
/* la misma altura está en varios lugares del mástil: elige el más cercano a donde venías tocando */
// la misma altura está en varias cuerdas: se elige según dónde viene la mano (src/core/guitarra/ubicar)
const donde=m=>{const mapa=new Set(MP(ch(cur.b)).map(n=>n.i));return ubicarNota(ALL.filter(n=>n.m==m&&ok60(n)),oidas,ahora(),n=>mapa.has(n.i))};
/* mientras la guitarra de la página suena, no la confunde con la tuya */
const sorda=()=>{if(act)hear=reloj();if(reloj()-hear<.35)return true;if(!run)return false;if(!mark)return true;if(jam||(S.mode=='solo'&&S.who=='ej'))return true;return seeC()&&(mark.s&63)<31};
function oi(e){if(sorda()||muda())return;lastMic=reloj();const n=donde(e.m);if(n)play1(n,true);else{const x=textoFueraDeLaVista(e.m,LS(),ch(cur.b),cn(cur.b),NOM);textoDe('posicion').textContent=x.posicion;textoDe('texto').textContent=x.texto}}
function oiBend(e){if(sorda()||!last)return;lastMic=reloj();const k=kind(e.m,ch(cur.b));if(rec.length)Object.assign(rec[rec.length-1],{m:e.m,k});if(ph2.length)ph2[ph2.length-1]=k;const x=textoDeBend(e.m,last,ch(cur.b),cn(cur.b),NOM);textoDe('posicion').textContent=x.posicion;textoDe('texto').textContent=x.texto}
function micUI(x){tiendaMicrofono.setState({escuchando:mon,mensaje:x||(mon?'Escuchando. Tocá una nota por vez.':'El audio se analiza en tu computadora y no se guarda ni se envía.')})}
/* abrir, cerrar y escuchar la entrada: src/audio/entrada */
const EG=new EntradaGuitarra(escucha,()=>{mon=false;micClose();micUI('La entrada se desconectó.')});
async function micOpen(){audio();TR.reset();const r=await EG.abrir(C,{dispositivo:S.dev,ecos:S.parl,umbral:10**(S.gate/20),afinador:afi});if(r.error)return r.error;if(r.volvioAlSistema)S.dev='';tiendaMicrofono.setState({dispositivos:r.dispositivos,actual:r.actual});return''}
function micClose(){if(mon||afi)return;EG.cerrar();tiendaMicrofono.setState({nivel:-99})}
let abre=null;const micOn=()=>EG.abierta?Promise.resolve(''):(abre??=micOpen().finally(()=>abre=null));
async function micToggle(){if(!PUEDE){S.aj='guitarra';save();abrirPanel('ps1');return}if(mon){mon=false;micClose();micUI();return}tiendaMicrofono.setState({mensaje:'Pidiendo permiso…'});const e=await micOn();mon=!e;micUI(e);if(e&&tiendaPantalla.getState().panel!='ps1'){S.aj='guitarra';save();abrirPanel('ps1')}}
/* cada medida del oído (15 ms): niveles de la entrada y altura detectada */
function escucha(z){const rms=z.rms,thr=10**(S.gate/20);bajo=suavizarNivel(bajo,rms);if(tiendaPantalla.getState().panel=='ps1')tiendaMicrofono.setState({nivel:bajo});EG.configurar(thr,afi);
 if(afi){afinador.oir({f:z.f,c:z.c},reloj());return}
 TR.paso(z.f,z.c,rms,reloj(),thr,z.ahora,z.agudos)}
tiendaMicrofono.setState({puede:PUEDE});registrarAcciones({alternarMicrofono:micToggle});
const reabre=async()=>{save();if(!EG.abierta)return;const m=mon,a=afi;mon=afi=false;micClose();const e=await micOn();mon=m&&!e;afi=a;micUI(e)};
micUI();

/* ---------- afinador ---------- */
const afAbierto=()=>tiendaPantalla.getState().panel=='pt1';
async function afOpen(o){if(o){if(run)stop();afinador.abrir();if(PUEDE){afi=true;const e=await micOn();if(e){afi=false;afinador.sinMicrofono(e)}else if(!afAbierto()){afi=false;micClose()}else afinador.escuchando()}}else{afi=false;TR.reset();micClose()}}
registrarAcciones({afinadorOyendo:()=>afi});

/* ---------- mapa del solo ---------- */
// el mapa es de React (src/components/solo): acá se publica qué parte suena y por dónde va
function arc(){if(S.mode!='solo')return;tiendaSolo.setState({progreso:-1});arcS()}
function arcS(){tiendaSolo.setState({seccion:curS(),elegida:RO.seccion,practicando:RO.practicando})}
function arcP(r){tiendaSolo.setState({progreso:r})}
registrarAcciones({elegirSeccion:i=>{if(run&&!RO.practicando)return;const rr=run;if(rr)stop();RO.seccion=i;still();idle();sheet();tab();dots();arc();if(rr)start()},
 practicarSeccion:()=>{const c=curS(),rr=run;if(rr)stop();RO.practicando=!RO.practicando;RO.seccion=c;still();idle();sheet();tab();dots();arc();start()}});

/* ---------- armar la base ---------- */
function strum(b){audio();if(run)return;BA.rasguear(sh_(b)[1],C.currentTime+.03,son())}
/* ---------- fábrica de riffs ---------- */
/* un riff son cuatro piezas independientes: ritmo (n,a), dibujo (d,b), remate (e) y toque (q); se arman en src/core/generacion */
const RD=DIBUJOS,RE=REMATES,RQ=TOQUES,RN=CANTIDADES,sem=()=>semilla(G),nuevoR=()=>nuevoRiff(G),armar=(rf,h)=>armarRiff(G,rf,h);
function tocaR(l,k,t,sp){const e=l[k],to=gb();if(e.mu||e.t)return;if(e.pc){const d=(W_(e.b+e.d)-W_(e.b))*sp*.96;[0,e.q5,12].forEach((x,j)=>str(e.m+x,t+j*.004,d,to==bus.hv?.42:.34,to,7,.55));return}if(e.pm){str(e.m,t,Math.min(.11,e.d*sp*.8),.8,to,.28,.4);return}chain(l,k,t,sp,to)}
let nsel=null,hist_=[];
/* al tocar un tema de la lista pasa a ser una versión propia */
function toca_(){const s=S.song;if(s.id[0]=='t'){s.n+=' (mía)';s.t='';s.id=''}}
const tonoN=()=>`${NOM[S.song.k.r]} ${MO[S.song.k.mo].n}`;
function temas(){const s=S.song;textoDe('cancion').textContent=`${s.n}, en ${tonoN()}`}
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function pon(s){S.song=JSON.parse(JSON.stringify(s));S.bpm=S.song.bpm;sel=0;G.bo=0;save();sync();redo()}
const elegir=v=>{if(v)pon(v[0]=='t'?tema(+v.slice(1)):S.mis[+v.slice(1)])};registrarAcciones({elegirTema:elegir});
/* cambios de la canción; los datos de arriba y guardar los dibuja React (src/components/cancion) */
function cambia(f){toca_();f(S.song);const s=S.song;if(s.a)s.k=tonoDe(s.c);while(s.v.length<s.c.length)s.v.push(s.v[s.v.length-1]||0);s.v.length=s.c.length;sel=Math.min(sel,s.c.length-1);save();redo()}
registrarAcciones({
 cambiarAcordes:c=>{if(S.song.id[0]=='t')Object.assign(S.song,{n:'Mi canción',t:'',id:''});cambia(s=>{s.v=c.map((x,i)=>s.c[i]==x?s.v[i]:0);s.c=c;s.a=1})},
 cambiarTono:v=>cambia(s=>{if(v=='a')s.a=1;else{s.a=0;s.k={...s.k,r:+v}}}),
 cambiarEscala:mo=>cambia(s=>{s.a=0;s.k={...s.k,mo}}),
 transponer:d=>cambia(s=>{s.c=s.c.map(x=>{const[r,q]=x.split(':');return md(+r+d)+':'+q});s.k={...s.k,r:md(s.k.r+d)}}),
 cambiarGenero:g=>{toca_();const s=S.song;s.g=g;s.p=null;s.bpm=S.bpm=GE[g].bpm;save();sync();redo()},
 guardarCancion:nombre=>{const n=nombre.trim()||'Mi canción',s=S.song;s.n=n;let i=S.mis.findIndex(m=>m.n==n);if(i<0)i=S.mis.length;s.id='m'+i;s.bpm=S.bpm;S.mis[i]=JSON.parse(JSON.stringify(s));save();ui();idle();textoDe('texto').textContent=`Guardada en este navegador como “${n}”.`},
 borrarCancion:()=>{const i=+S.song.id.slice(1);S.mis.splice(i,1);S.song.id='';save();ui();textoDe('texto').textContent='Se borró de tus canciones. Sigue abierta por si querés guardarla de nuevo.'}});
/* compás por compás y la mano derecha los dibuja React (src/components/cancion/EditorCompases) */
function ui(){temas();tiendaCompas.setState({sel})}
const cam1=id=>{cambia(s=>{s.c[sel]=id;if(vers(sel).length<2)s.v[sel]=0});strum(sel)};
registrarAcciones({
 elegirCompas:b=>{sel=b;if(!run)quieto();strum(sel);ui();if(!run)sheet()},
 elegirVersion:v=>{S.song.v[sel]=v;strum(sel);save();ui();sheet()},
 cambiarAcordeCompas:cam1,
 agregarCompas:()=>{if(NC()>31)return;cambia(s=>{s.c.splice(sel+1,0,s.c[sel]);s.v.splice(sel+1,0,s.v[sel])});sel++;quieto();ui();sheet()},
 quitarCompas:()=>{if(NC()<2)return;cambia(s=>{s.c.splice(sel,1);s.v.splice(sel,1)})},
 cambiarPatron:(p,i)=>{S.song.p=p;save();if(i!=null&&!run){audio();conBO(sel,()=>hit(0,i,C.currentTime+.02,.12))}}});
/* acordes nuevos dentro del mismo tono */
function surprise(){const k=S.song.k,P=propios(k).filter(x=>!acorde(x).t.includes(6)&&!acorde(x).t.includes(8)),T=P[0],q=GE[S.song.g].snd=='pesada'?x=>acorde(x).r+':5':x=>x;let c,t=0;do{c=[rnd()<.6?T:pick(P)];while(c.length<4){const l=P.map(x=>[x,pega(c[c.length-1],x,k)]).filter(([,w])=>w>0);let r=rnd()*l.reduce((a,b)=>a+b[1],0),i=0;while(i<l.length-1&&(r-=l[i][1])>0)i++;c.push(l[i][0])}}while(++t<60&&(!c.includes(T)||c[3]==c[0]||new Set(c).size<3||c.map(q).join()==S.song.c.join()));cambia(s=>{s.a=0;s.c=c.map(q);s.v=c.map(()=>['balada','ambiental'].includes(s.g)?1:0)})}
const alZapar=()=>{if(S.mode=='riff')S.song.rf=JSON.parse(JSON.stringify(S.riff));S.mode='libre';const r=run;if(r)stop();save();segs();redo();if(!run)start();scrollTo({top:0})};
registrarAcciones({sacarRiff:()=>{S.song.rf=null;RL=[];save();temas()}});

/* ---------- riffs en pantalla ---------- */
S.riff??=nuevoR();
const pcR=()=>JSON.stringify(S.riff);
function cambR(f,ked){hist_.push(pcR());if(hist_.length>30)hist_.shift();f(S.riff);if(!ked){S.riff.ed={};nsel=null}save();verR(true)}
function verR(suena){if(run){rfU();RL=[];for(const R of[cur.R,cur.R+1])if(RO.vueltas[R])RO.vueltas[R]=rondaR(RO.vueltas[R].bo);tab();textoDe('texto').textContent='Cambia sobre la marcha.'}else{still();rfU();tab();if(suena){unsolo();audio();playAlone(TL,15/S.bpm)}}}
// el editor lo dibuja React (src/components/riff); acá se publica lo que solo sabe esta app
function rfU(){const e=nsel!=null&&RO.vueltas[-1]?.call?.find(x=>x.id==nsel);tiendaRiff.setState({corriendo:!!run,hayAnterior:hist_.length>0,nota:e&&!run?{texto:`${NOM[md(e.m)]}, ${e.n.s}ª cuerda, ${tr(e.n.f)}`,muda:!!e.mu}:null})}
const ed=f=>cambR(r=>{const o=r.ed[nsel]??={};f(o)},true);
registrarAcciones({
 cambiarRiff:(k,v)=>cambR(f=>{f[k]=v},k=='q'||k=='sg'),
 otroRitmo:()=>cambR(f=>{f.a=sem()}),otroDibujo:()=>cambR(f=>{f.b=sem()}),
 volverRiff:()=>{if(hist_.length){S.riff=JSON.parse(hist_.pop());nsel=null;save();verR(true)}},
 elegirNotaRiff:id=>{if(run||S.mode!='riff')return;nsel=nsel==id?null:id;tab();rfU();if(nsel!=null){audio();unsolo();const k=TL.findIndex(x=>x.id==nsel);tocaR(TL.map(x=>({...x,t:'',mu:0})),k,C.currentTime+.02,15/S.bpm)}},
 moverNotaRiff:p=>{if(nsel!=null)ed(o=>o.d=Math.max(-8,Math.min(8,(o.d||0)+p)))},
 silenciarNotaRiff:()=>{if(nsel!=null)ed(o=>o.mu=o.mu?0:1)},
 guardarRiff:()=>{let i=1;while(S.rfs.some(x=>x.n=='Riff '+i))i++;S.rfs.push({n:'Riff '+i,r:JSON.parse(pcR())});save();rfU();textoDe('texto').textContent=`Guardado en este navegador como Riff ${i}.`},
 elegirRiffGuardado:i=>{const x=S.rfs[i];if(!x)return;hist_.push(pcR());S.riff=JSON.parse(JSON.stringify(x.r));nsel=null;save();verR(true)},
 borrarRiffGuardado:()=>{S.rfs=S.rfs.filter(x=>JSON.stringify(x.r)!=pcR());save();rfU()}});


/* ---------- controles ---------- */
const SG=[],segs=()=>SG.forEach(f=>f());
function seg(id,key,opts,cb){const d=()=>{$(id).innerHTML=opts.map(([v,n])=>`<button data-v="${v}" aria-pressed="${S[key]==v}">${n}</button>`).join('')};d();SG.push(d);$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[key]=typeof S[key]=='number'?+b.dataset.v:b.dataset.v;d();save();cb();$(id).querySelector('[aria-pressed=true]').focus()}}
function txt(){temas();const m=S.mode,p=m=='preg',lb=m=='libre',ri=m=='riff',D=ri?(S.call?'Que suene el riff':'Lo toco yo'):lb?(jam?'Ahora toco yo':'Que improvise la página'):S.demo?'Ahora contesto yo':'Ver una respuesta';document.body.dataset.m=m;
 tiendaPantalla.setState({demo:{visible:p||lb||ri,texto:D,activo:ri?!!S.call:lb?jam:S.demo},otra:{visible:!(m=='solo'&&S.who=='yo'),texto:{preg:'Otra frase',solo:'Otro solo',base:'Sorprendeme',riff:'Otro riff',libre:'Otra consigna'}[m]},repetir:{visible:p,texto:'Repetirla',activo:RO.repetir}})}
function redo(){const r=run;mk();RO.base=null;RO.solo=null;last=null;nsel=null;stop();txt();if(S.mode=='base')ui();if(S.mode=='riff')rfU();if(r)start();neck();sheet();arc();if(!run)tab()}
// subir de nivel (ajuste 'up'): la barra de React lo ve en el store
function setDif(d){S.dif=clamp(d,1,10);const v=DF[S.dif-1];S.df={n:v[0],f:v[1],j:v[2],t:v[3]};save()}
function difNew(){save();RO.repetir=false;RO.solo=null;if(run){if(S.mode=='solo')compose();else RO.forzar=true;textoDe('texto').textContent='Cambia en la próxima vuelta.'}else{unsolo();RO.base=null;still();sheet();tab();dots()}txt()}


const alDemo=()=>{if(S.mode=='libre'){jam=!jam;IM.despertar();txt();if(jam&&!run)start();return}if(S.mode=='riff'){S.call=S.call?0:1;save();txt();textoDe('texto').textContent=S.call?'La banda te deja el lugar: el riff lo tocás vos.':'El riff vuelve a sonar.';if(!run)start();return}S.demo=!S.demo;save();txt();sheet();tab()};
const alOtra=()=>{if(S.mode=='solo'){RO.solo=null;if(run){stop();start()}else{unsolo();still();sheet();tab();dots()}return}
 if(S.mode=='base'){surprise();if(!run)start();return}if(S.mode=='riff'){cambR(f=>Object.assign(f,nuevoR()));return}RO.forzar=true;RO.repetir=false;txt();if(!run){RO.forzar=false;unsolo();if(S.mode=='preg'){RO.base=newBase();still();sheet();tab();dots();playAlone((audio(),TL),15/S.bpm)}else start()}else textoDe('texto').textContent='Cambia en la próxima vuelta.'};
registrarAcciones({tocar:()=>run?stop():start(),demo:alDemo,otra:alOtra,repetir:()=>{RO.repetir=!RO.repetir;txt()},zapar:alZapar});
addEventListener('keydown',e=>{if(e.key==' '&&!e.target.matches('input,button,textarea,select,summary')){e.preventDefault();run?stop():start()}});
registrarAcciones({cambiarCancion:()=>{S.aj='banda';save();abrirPanel('ps1')},oirCuerda:m=>{audio();str(m,C.currentTime+.02,PUEDE?2.2:4,.8,bus.ci,14,.5)}});
// el Afinador escucha mientras su panel está abierto
{let antes=null;tiendaPantalla.subscribe(({panel})=>{if(panel===antes)return;const era=antes=='pt1';antes=panel;if(era!=(panel=='pt1'))afOpen(!era)})}
/* ---------- ajustes que cambian desde React (src/components/ajustes) ---------- */
/* el panel cambia el store; acá se copia a S y se hace lo que hacía cada control */
const DESDE_REACT=['mode','who','len','ay','afin','ran','zona','lvl','lab','left','mv','enl','fx','int','snd','vol','bpm','dif','df','up','tec','ear','gate','parl','dev','aj'];let difT;
tiendaZapada.subscribe(n=>{if(eco)return;const c=DESDE_REACT.filter(k=>JSON.stringify(n[k])!==JSON.stringify(S[k]));if(!c.length)return;for(const k of c)S[k]=structuredClone(n[k]);const h=k=>c.includes(k);
 if(h('zona')&&!all4()&&!zonasVen()){S.ran='todo';save()}
 if(h('ran')&&!all4()&&!zonasVen()){const v=zonasElegidas(S.zona).filter(z=>ZK().includes(z));S.zona=textoDeZonas(v);save()}
 if(h('bpm')){S.song.bpm=S.bpm;sync();save()}
 if(h('vol'))vols();
 if(h('snd')){audio();if(!run){S.mode=='riff'?verR(true):strum(0)}}
 if(h('tec')){RO.solo=null;if(run)RO.forzar=true;else{RO.base=null;still();sheet();tab()}}
 /* la dificultad se aplica cuando se deja de mover el deslizador */
 if(h('dif')||h('df')){clearTimeout(difT);difT=setTimeout(difNew,300)}
 if(h('parl')||h('dev'))reabre();
 if(h('who')){txt();act=null;sheet();tab();dots()}
 if(h('mode')||h('len')||h('ran')||h('zona')||h('lvl'))redo();else if(h('left')||h('ear')){neck();sheet();tab()}else if(h('lab')||h('enl'))dots()});mk();txt();still();quieto();idle();let lw=0;const ro=new ResizeObserver(()=>{const w=$('sc').clientWidth+'x'+$('sc').clientHeight;if(w!=lw){lw=w;neck();sheet();tab();arc()}});neck();sheet();tab();arc();if(S.mode=='base')ui();if(S.mode=='riff')rfU();ro.observe($('sc'));

}
