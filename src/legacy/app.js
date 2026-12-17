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
import { Tocada, avisosDelPaso, parteDe, vePregunta, veRespuesta } from "@/motor/tocada";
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

/* S es el estado de la tienda (src/estado/zapada), no una copia: lo guardado ya viene migrado y validado.
   Acá se lo cambia en el lugar y save() lo publica (una copia nueva, para que React se entere);
   cada vez que la tienda cambia, S y el generador pasan a apuntar al estado nuevo. */
let S=iniciarEstado();
let sel=0,VRm={};const G=new Generador(S,azar);tiendaZapada.subscribe(n=>{S=n;G.estado=n});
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
const curP=()=>{if(!RO.solo)compose();return RO.vueltas[TOC.actual.R]?.P||RO.solo.find(x=>x.sec==curS()).P};
const curS=()=>TOC.corriendo&&RO.vueltas[TOC.actual.R]?.sec!=null?RO.vueltas[TOC.actual.R].sec:RO.seccion,zn=()=>G.mapn;
const seeA=()=>veRespuesta(S),seeC=()=>vePregunta(S),part=(p,o)=>parteDe(S,p,o);
const round=R=>RO.preparar(R),serie=()=>RO.serie(),rondaR=bo=>RO.vueltaDeRiff(bo);
/* el acorde que sigue, aunque la vuelta próxima arranque en otro compás */
const sig=b=>{if(b<3||!TOC.corriendo)return[cn(b+1),ch(b+1)];const bo=RO.ventanaSiguiente(TOC.actual.R);return conBO(bo,()=>[cn(0),ch(0)])};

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
function finale(t){const c=acorde(casa());BA.final(t,c,versiones(c.id,G.cf)[0][1])}
/* la tocada (qué suena en cada semicorchea y qué se muestra cuando suena): src/motor/tocada */
const TOC=new Tocada({estado:()=>S,g:G,rondas:RO,improvisador:IM,acorde:ch,mapa:MP,swing:b=>W_(b),ligar:(l,k,t,sp)=>chain(l,k,t,sp),banda:(st,t,sp)=>band(st,t,sp),final:t=>finale(t)});
/* el reloj (src/audio) llama a cuenta en cada negra de la entrada y a paso en cada semicorchea */
const cuenta=(n,t)=>{BA.cuenta(n,t);TOC.cuenta(n,t)},paso=nt=>TOC.programar(nt);
function frame(){if(!TOC.corriendo)return;if(TOC.fin!=null&&C.currentTime>TOC.fin){stop(true);return}const now=C.currentTime-(C.outputLatency||0);
 for(const x of TOC.sonado(now)){if(x.tipo=='nota'){TOC.sonando=x;dots();tabOn()}else if(x.tipo=='cuenta')textoDe('tocar').textContent=x.c;else if(x.tipo=='fin'){TOC.marca=null;TOC.sonando=null;moon(-1);{const i=S.song.c.indexOf(casa());G.bo=i<0?G.bo:i&~3;TOC.actual.b=i<0?TOC.actual.b:i&3}TOC.actual.R=-1;recap();sky();dots();tabOn();arcP(1e3)}else{if(!TOC.marca)textoDe('tocar').textContent='Parar';TOC.marca=x;onStep(x.s)}}
 const z=TOC.progreso(now);if(z!=null){moon(z);if(S.mode=='solo')arcP((TOC.marca.s-(TOC.marca.s&63)+z)/64)}requestAnimationFrame(frame)}
function start(){audio();all=[];still();M.precargar(new Set((S.mode=='solo'?RO.solo.flatMap(x=>[...x.call,...x.ans]):S.mode=='preg'?RO.base:[]).map(e=>e.n.m)));TOC.empezar();unsolo();textoDe('tocar').textContent='…';RJ.iniciar({bpm:S.bpm,cuenta:4,alContar:cuenta,alPaso:paso});requestAnimationFrame(frame);if(S.mode=='riff')rfU()}
function stop(done){TOC.parar();tiendaCompas.setState({suena:null});RJ.parar();M.callar();G.bo=0;RL=[];still();quieto();textoDe('tocar').textContent='Empezar';if(done!==true)idle();arc();sky();sheet();moon(-1);dots();tab();if(S.mode=='riff')rfU()}
function still(){RO.quieta()}
/* con la banda parada, qué acorde muestra el mapa */
function quieto(){if(S.mode=='base'){sel=Math.min(sel,NC()-1);G.bo=sel&~3;TOC.actual.b=sel&3;return}const i=[0,1,2,3].findIndex(b=>cid(b)==casa());TOC.actual.b=i<0?0:i}
function onStep(s){const rec0=TOC.grabadas,bo0=G.bo,{R,o,b,i,nuevaVuelta:nr,nuevoCompas:nb,p,antes:a0}=TOC.alSonar(s);
 if(nr){TOC.grabadas=[];G.bo=p.bo}
 if(S.mode=='solo'&&nr)arcS();
 for(const x of avisosDelPaso({estado:S,R,o,nuevaVuelta:nr,vuelta:p,anterior:RO.vueltas[R-1],siguiente:RO.vueltas[R+1]||(!RO.practicando&&RO.solo&&RO.solo[R+1]),practicando:RO.practicando,grabadas:rec0,secciones:SEC,tonica:nm(TO()),acorde:ch,acordeAnterior:b=>conBO(bo0,()=>ch(b)),nombres:NOM}))tell(x.titulo,x.texto);
 if(nr)sheet();if(S.mode=='base')tiendaCompas.setState({suena:{b:ix(b),i}});if(nr&&S.mode=='riff')rfU();if(nr||o==32)tab();else if(a0!==TOC.sonando)tabOn();if(nb)sky();if(nb||a0!==TOC.sonando||i==12)dots()}
const tell=(a,b)=>tiendaPantalla.setState({titulo:a,texto:b});
function recap(){tell('Terminó el solo',resumenDelSolo(all,SEC,TO(),NOM))}
function idle(){const x=textoEnReposo({modo:S.mode,seccion:SEC[RO.seccion],tonica:nm(TO()),cancion:S.song});tell(x.titulo,x.texto)}

/* ---------- acordes del compás ---------- */
function sky(){const b=TOC.actual.b;tiendaPantalla.setState({acorde:cn(b),despues:sig(b)[0],actual:b})}
function sheet(){const n=NC(),k=Math.max(n<4?n:4,TOC.corriendo||S.mode!='base'?4:1);tiendaPantalla.setState({compases:[0,1,2,3].slice(0,k).map(b=>cn(b)),siguientes:n>4&&!TOC.corriendo&&S.mode=='libre'?`Compases ${ix(0)+1} a ${ix(3)+1} de ${n}. Ver los que siguen`:null});sky()}
function moon(o){if(tiendaPantalla.getState().progreso!==o)tiendaPantalla.setState({progreso:o})}
registrarAcciones({verSiguientes:()=>{G.bo=G.bo+4>=NC()?0:G.bo+4;TOC.actual.b=0;sheet();dots();textoDe('texto').textContent=`Compases ${ix(0)+1} a ${ix(3)+1} de ${NC()}.`},tocarCompas:b=>{if(S.mode=='base'){if(TOC.corriendo)return;sel=ix(b);quieto();strum(sel);ui();sheet();return}if(TOC.corriendo)return;audio();TOC.actual.b=b;const c=ch(b),t=C.currentTime+.02;pad(c,t,2.4);shape(b)[1].map((f,x)=>f<0?0:LO[x]+f).filter(Boolean).forEach((m,i)=>str(m,t+i*.14,2,.5,bus.ci,5,.5));sky();dots();textoDe('texto').textContent=`${cn(b)}: las cuerdas bajan en las notas de este acorde.`}});

/* ---------- improvisación de la página ---------- */
/* que improvise la página: src/motor/improvisacion, desde src/motor/tocada */

/* ---------- tablatura ---------- */
let TL=[];
function tab(){const p=RO.vueltas[TOC.actual.R],RI=S.mode=='riff',ve=seeC();if(!ve||!p?.call){tiendaTablatura.setState({visible:ve});return}const me=TOC.corriendo&&TOC.marca&&(TOC.marca.s&63)>=32,ans=me&&seeA();TL=ans?p.ans:p.call;
 tiendaTablatura.setState({visible:true,titulo:tituloDeTablatura({modo:S.mode,segunda:!!me,respuesta:!!ans,acordesDelRiff:RI&&S.riff.sg?[cn(me?2:0),cn(me?3:1)]:null,oido:!!S.ear,seccion:S.mode=='solo'?SEC[p.sec].n:undefined}),
  cantidad:S.ear||RI?'':TL.length+' notas',parado:!TOC.corriendo,riff:RI,oido:S.ear&&!RI,atenuada:!!(me&&!ans),seleccionada:nsel??null,activa:TL.indexOf(TOC.sonando),
  notas:notasDeTablatura(TL)})}
function tabOn(){tiendaTablatura.setState({activa:TL.indexOf(TOC.sonando)})}
let tms=[];function unsolo(){tms.forEach(clearTimeout);tms=[];M.callar();TOC.sonando=null}
function playAlone(l,sp,at=0){const t=C.currentTime+.06+at;l.forEach((e,k)=>{if(!e.t)e.rf?tocaR(l,k,t+W_(e.b)*sp,sp):chain(l,k,t+W_(e.b)*sp,sp);tms.push(setTimeout(()=>{TOC.sonando=e;tabOn();dots()},(at+.06+W_(e.b)*sp)*1000))});const z=l[l.length-1];tms.push(setTimeout(()=>{TOC.sonando=null;tabOn();dots()},(at+(z.b+z.d)*sp)*1000))}
registrarAcciones({escucharFrase:lenta=>{audio();unsolo();playAlone(TL,(lenta?25:15)/S.bpm)}});

/* ---------- técnicas ---------- */
const G5={s:3,f:5,m:60},G7={s:3,f:7,m:62},E=(b,d,n,t='',x='',m=n.m)=>({b,d,n,t,x,m,ok:1});
// Las notas de cada técnica (sin y con la técnica); los textos están en src/components/ayuda/textos.ts.
const TC={h:[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'h')]],
p:[[E(0,4,G7),E(4,7,G5)],[E(0,4,G7),E(4,7,G5,'p')]],
s:[[E(0,4,G5),E(4,7,G7)],[E(0,4,G5),E(4,7,G7,'s')]],
b:[[E(0,8,G7)],[E(0,11,G7,'','b',64)]],
v:[[E(0,8,G7)],[E(0,12,G7,'','v')]]};
registrarAcciones({oirTecnica:k=>{if(TOC.corriendo)stop();audio();unsolo();const x=TC[k],z=x[0].at(-1),sp=.14;playAlone(x[0],sp);playAlone(x[1],sp,(z.b+z.d)*sp+.7)}});

/* ---------- el mástil ---------- */
/* qué notas se ven y cómo: lo dibuja el componente Mastil (React) sobre el mar */
const gid=n=>(n.s-1)*18+n.f,ok60=n=>n.f>=LI()&&n.f<=LS();
let tap=null,tt,last=null,lastT=-9,seen=null,ph2=[],SUG=[],mio=null,pausa=null;
/* una nota que suena (de quien toca, de la página o del micrófono) */
// las últimas notas tocadas: dicen dónde está la mano (para ubicar las del micrófono)
let oidas=[];const note=(n)=>{if(!ok60(n))return;last=n;lastT=ahora();oidas.push({s:n.s,f:n.f,t:lastT});if(oidas.length>8)oidas.shift();registrarToque(gid(n),kind(n.m,ch(TOC.actual.b)));textoDe('posicion').textContent=posicion(n.s,n.f);clearTimeout(pausa);pausa=setTimeout(closeP,1900)};
const neck=()=>dots();
function dots(){const c=ch(TOC.actual.b),hide=S.ear&&TOC.corriendo;
 const a=TOC.sonando&&!hide?TOC.sonando.n:null;if(TOC.sonando!==seen){seen=TOC.sonando;if(a){note(a);mio=null}}const ai=a&&ok60(a)?gid(a):-1;
 const E=escenaDelMastil({acorde:c,siguiente:TOC.corriendo&&TOC.actual.i>=12?sig(TOC.actual.b)[1]:null,mapa:MP(c),todas:ALL,primerTraste:LI(),suena:ai,tocada:tap,etiqueta:S.lab,nombres:NOM,zonaDelSolo:S.mode=='solo'?new Set(curP().map(gid)):null,ultima:last});
 SUG=S.enl=='renovados'&&mio!=null&&!hide?sugerir(E.visibles.find(n=>n.i==mio),E.visibles):[];
 tiendaMastil.setState({notas:E.notas,primerTraste:LI(),ultimoTraste:LS(),sugeridas:SUG,zona:S.mode=='solo'?zonaDelSolo(curP()):null,soloAgua:muda()});
 tiendaTablatura.setState({tecnica:hide?'':tecnicaDe(TOC.sonando,NOM)})}
// tocar una nota en la pantalla suena con la guitarra grabada, sin vibrato; mientras cargan las
// muestras no suena (el sonido sintetizado de respaldo parecía un sintetizador)
function play1(n,mic){if(!mic){audio();if(TOC.improvisa){TOC.improvisa=false;txt()}if(M.tieneMuestras("electrica"))str(n.m,C.currentTime+.005,TOC.corriendo?.9:1.6,.9,bus.li,16,.6,false)}const c=ch(TOC.actual.b),k=kind(n.m,c);tap=n.i;note(n);mio=gid(n);dots();clearTimeout(tt);tt=setTimeout(()=>{tap=null;dots()},420);ph2.push(k);
 const msg=textoDeNota(n,c,cn(TOC.actual.b),vale(n.m,c),NOM);
 if(TOC.corriendo&&TOC.marca){const o=Math.max(0,(TOC.marca.s&63)+clamp((C.currentTime-(C.outputLatency||0)-TOC.marca.t)/TOC.marca.sp,0,1)-(mic?.09/TOC.marca.sp:0));if(S.mode=='libre'||(S.mode=='solo'&&S.who=='yo')||o>=31){TOC.grabadas.push({o,m:n.m,k});if(S.mode=='solo')all.push({m:n.m,sec:curS()});textoDe('texto').textContent=msg}}else textoDe('texto').textContent=msg}
tiendaMastil.setState({alTocar:i=>play1(ALL[i])});
function closeP(){if(ph2.length>2){const k=ph2[ph2.length-1];S.luces=(S.luces+k).slice(-40);save();if(S.mode=='libre')textoDe('texto').textContent=textoDeFrase(ph2.length,k)}ph2=[]}
const oirTipo=k=>{audio();let c=ch(TOC.actual.b),n=MP(c).find(n=>n.m>=57&&kind(n.m,c)==k)||null,m=n?.m;
 if(m==null)for(let x=60;x<72;x++)if(FU(c).has(x%12)&&kind(x,c)==k){m=x;break}
 if(m==null)return;const t=C.currentTime+.02;if(!TOC.corriendo){pad(c,t,2.6);osc('triangle',hz(c.b+12),hz(c.b+12),t,2.6,.4,bus.b,400,.03)}
 const T=k=='t';lead(m,t+(TOC.corriendo?0:.5),T?1.1:2);if(T)lead(m-1,t+(TOC.corriendo?1.1:1.6),1.6);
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
const donde=m=>{const mapa=new Set(MP(ch(TOC.actual.b)).map(n=>n.i));return ubicarNota(ALL.filter(n=>n.m==m&&ok60(n)),oidas,ahora(),n=>mapa.has(n.i))};
/* mientras la guitarra de la página suena, no la confunde con la tuya */
const sorda=()=>{if(TOC.sonando)hear=reloj();if(reloj()-hear<.35)return true;if(!TOC.corriendo)return false;if(!TOC.marca)return true;if(TOC.improvisa||(S.mode=='solo'&&S.who=='ej'))return true;return seeC()&&(TOC.marca.s&63)<31};
function oi(e){if(sorda()||muda())return;lastMic=reloj();const n=donde(e.m);if(n)play1(n,true);else{const x=textoFueraDeLaVista(e.m,LS(),ch(TOC.actual.b),cn(TOC.actual.b),NOM);textoDe('posicion').textContent=x.posicion;textoDe('texto').textContent=x.texto}}
function oiBend(e){if(sorda()||!last)return;lastMic=reloj();const k=kind(e.m,ch(TOC.actual.b));if(TOC.grabadas.length)Object.assign(TOC.grabadas[TOC.grabadas.length-1],{m:e.m,k});if(ph2.length)ph2[ph2.length-1]=k;const x=textoDeBend(e.m,last,ch(TOC.actual.b),cn(TOC.actual.b),NOM);textoDe('posicion').textContent=x.posicion;textoDe('texto').textContent=x.texto}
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
async function afOpen(o){if(o){if(TOC.corriendo)stop();afinador.abrir();if(PUEDE){afi=true;const e=await micOn();if(e){afi=false;afinador.sinMicrofono(e)}else if(!afAbierto()){afi=false;micClose()}else afinador.escuchando()}}else{afi=false;TR.reset();micClose()}}
registrarAcciones({afinadorOyendo:()=>afi});

/* ---------- mapa del solo ---------- */
// el mapa es de React (src/components/solo): acá se publica qué parte suena y por dónde va
function arc(){if(S.mode!='solo')return;tiendaSolo.setState({progreso:-1});arcS()}
function arcS(){tiendaSolo.setState({seccion:curS(),elegida:RO.seccion,practicando:RO.practicando})}
function arcP(r){tiendaSolo.setState({progreso:r})}
registrarAcciones({elegirSeccion:i=>{if(TOC.corriendo&&!RO.practicando)return;const rr=TOC.corriendo;if(rr)stop();RO.seccion=i;still();idle();sheet();tab();dots();arc();if(rr)start()},
 practicarSeccion:()=>{const c=curS(),rr=TOC.corriendo;if(rr)stop();RO.practicando=!RO.practicando;RO.seccion=c;still();idle();sheet();tab();dots();arc();start()}});

/* ---------- armar la base ---------- */
function strum(b){audio();if(TOC.corriendo)return;BA.rasguear(sh_(b)[1],C.currentTime+.03,son())}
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
 elegirCompas:b=>{sel=b;if(!TOC.corriendo)quieto();strum(sel);ui();if(!TOC.corriendo)sheet()},
 elegirVersion:v=>{S.song.v[sel]=v;strum(sel);save();ui();sheet()},
 cambiarAcordeCompas:cam1,
 agregarCompas:()=>{if(NC()>31)return;cambia(s=>{s.c.splice(sel+1,0,s.c[sel]);s.v.splice(sel+1,0,s.v[sel])});sel++;quieto();ui();sheet()},
 quitarCompas:()=>{if(NC()<2)return;cambia(s=>{s.c.splice(sel,1);s.v.splice(sel,1)})},
 cambiarPatron:(p,i)=>{S.song.p=p;save();if(i!=null&&!TOC.corriendo){audio();conBO(sel,()=>hit(0,i,C.currentTime+.02,.12))}}});
/* acordes nuevos dentro del mismo tono */
function surprise(){const k=S.song.k,P=propios(k).filter(x=>!acorde(x).t.includes(6)&&!acorde(x).t.includes(8)),T=P[0],q=GE[S.song.g].snd=='pesada'?x=>acorde(x).r+':5':x=>x;let c,t=0;do{c=[rnd()<.6?T:pick(P)];while(c.length<4){const l=P.map(x=>[x,pega(c[c.length-1],x,k)]).filter(([,w])=>w>0);let r=rnd()*l.reduce((a,b)=>a+b[1],0),i=0;while(i<l.length-1&&(r-=l[i][1])>0)i++;c.push(l[i][0])}}while(++t<60&&(!c.includes(T)||c[3]==c[0]||new Set(c).size<3||c.map(q).join()==S.song.c.join()));cambia(s=>{s.a=0;s.c=c.map(q);s.v=c.map(()=>['balada','ambiental'].includes(s.g)?1:0)})}
const alZapar=()=>{if(S.mode=='riff')S.song.rf=JSON.parse(JSON.stringify(S.riff));S.mode='libre';const r=TOC.corriendo;if(r)stop();save();segs();redo();if(!TOC.corriendo)start();scrollTo({top:0})};
registrarAcciones({sacarRiff:()=>{S.song.rf=null;RL=[];save();temas()}});

/* ---------- riffs en pantalla ---------- */
S.riff??=nuevoR();
const pcR=()=>JSON.stringify(S.riff);
function cambR(f,ked){hist_.push(pcR());if(hist_.length>30)hist_.shift();f(S.riff);if(!ked){S.riff.ed={};nsel=null}save();verR(true)}
function verR(suena){if(TOC.corriendo){rfU();RL=[];for(const R of[TOC.actual.R,TOC.actual.R+1])if(RO.vueltas[R])RO.vueltas[R]=rondaR(RO.vueltas[R].bo);tab();textoDe('texto').textContent='Cambia sobre la marcha.'}else{still();rfU();tab();if(suena){unsolo();audio();playAlone(TL,15/S.bpm)}}}
// el editor lo dibuja React (src/components/riff); acá se publica lo que solo sabe esta app
function rfU(){const e=nsel!=null&&RO.vueltas[-1]?.call?.find(x=>x.id==nsel);tiendaRiff.setState({corriendo:!!TOC.corriendo,hayAnterior:hist_.length>0,nota:e&&!TOC.corriendo?{texto:`${NOM[md(e.m)]}, ${e.n.s}ª cuerda, ${tr(e.n.f)}`,muda:!!e.mu}:null})}
const ed=f=>cambR(r=>{const o=r.ed[nsel]??={};f(o)},true);
registrarAcciones({
 cambiarRiff:(k,v)=>cambR(f=>{f[k]=v},k=='q'||k=='sg'),
 otroRitmo:()=>cambR(f=>{f.a=sem()}),otroDibujo:()=>cambR(f=>{f.b=sem()}),
 volverRiff:()=>{if(hist_.length){S.riff=JSON.parse(hist_.pop());nsel=null;save();verR(true)}},
 elegirNotaRiff:id=>{if(TOC.corriendo||S.mode!='riff')return;nsel=nsel==id?null:id;tab();rfU();if(nsel!=null){audio();unsolo();const k=TL.findIndex(x=>x.id==nsel);tocaR(TL.map(x=>({...x,t:'',mu:0})),k,C.currentTime+.02,15/S.bpm)}},
 moverNotaRiff:p=>{if(nsel!=null)ed(o=>o.d=Math.max(-8,Math.min(8,(o.d||0)+p)))},
 silenciarNotaRiff:()=>{if(nsel!=null)ed(o=>o.mu=o.mu?0:1)},
 guardarRiff:()=>{let i=1;while(S.rfs.some(x=>x.n=='Riff '+i))i++;S.rfs.push({n:'Riff '+i,r:JSON.parse(pcR())});save();rfU();textoDe('texto').textContent=`Guardado en este navegador como Riff ${i}.`},
 elegirRiffGuardado:i=>{const x=S.rfs[i];if(!x)return;hist_.push(pcR());S.riff=JSON.parse(JSON.stringify(x.r));nsel=null;save();verR(true)},
 borrarRiffGuardado:()=>{S.rfs=S.rfs.filter(x=>JSON.stringify(x.r)!=pcR());save();rfU()}});


/* ---------- controles ---------- */
const SG=[],segs=()=>SG.forEach(f=>f());
function seg(id,key,opts,cb){const d=()=>{$(id).innerHTML=opts.map(([v,n])=>`<button data-v="${v}" aria-pressed="${S[key]==v}">${n}</button>`).join('')};d();SG.push(d);$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[key]=typeof S[key]=='number'?+b.dataset.v:b.dataset.v;d();save();cb();$(id).querySelector('[aria-pressed=true]').focus()}}
function txt(){temas();const m=S.mode,p=m=='preg',lb=m=='libre',ri=m=='riff',D=ri?(S.call?'Que suene el riff':'Lo toco yo'):lb?(TOC.improvisa?'Ahora toco yo':'Que improvise la página'):S.demo?'Ahora contesto yo':'Ver una respuesta';document.body.dataset.m=m;
 tiendaPantalla.setState({demo:{visible:p||lb||ri,texto:D,activo:ri?!!S.call:lb?TOC.improvisa:S.demo},otra:{visible:!(m=='solo'&&S.who=='yo'),texto:{preg:'Otra frase',solo:'Otro solo',base:'Sorprendeme',riff:'Otro riff',libre:'Otra consigna'}[m]},repetir:{visible:p,texto:'Repetirla',activo:RO.repetir}})}
function redo(){const r=TOC.corriendo;mk();RO.base=null;RO.solo=null;last=null;nsel=null;stop();txt();if(S.mode=='base')ui();if(S.mode=='riff')rfU();if(r)start();neck();sheet();arc();if(!TOC.corriendo)tab()}
// subir de nivel (ajuste 'up'): la barra de React lo ve en el store
function setDif(d){S.dif=clamp(d,1,10);const v=DF[S.dif-1];S.df={n:v[0],f:v[1],j:v[2],t:v[3]};save()}
function difNew(){save();RO.repetir=false;RO.solo=null;if(TOC.corriendo){if(S.mode=='solo')compose();else RO.forzar=true;textoDe('texto').textContent='Cambia en la próxima vuelta.'}else{unsolo();RO.base=null;still();sheet();tab();dots()}txt()}


const alDemo=()=>{if(S.mode=='libre'){TOC.improvisa=!TOC.improvisa;IM.despertar();txt();if(TOC.improvisa&&!TOC.corriendo)start();return}if(S.mode=='riff'){S.call=S.call?0:1;save();txt();textoDe('texto').textContent=S.call?'La banda te deja el lugar: el riff lo tocás vos.':'El riff vuelve a sonar.';if(!TOC.corriendo)start();return}S.demo=!S.demo;save();txt();sheet();tab()};
const alOtra=()=>{if(S.mode=='solo'){RO.solo=null;if(TOC.corriendo){stop();start()}else{unsolo();still();sheet();tab();dots()}return}
 if(S.mode=='base'){surprise();if(!TOC.corriendo)start();return}if(S.mode=='riff'){cambR(f=>Object.assign(f,nuevoR()));return}RO.forzar=true;RO.repetir=false;txt();if(!TOC.corriendo){RO.forzar=false;unsolo();if(S.mode=='preg'){RO.base=newBase();still();sheet();tab();dots();playAlone((audio(),TL),15/S.bpm)}else start()}else textoDe('texto').textContent='Cambia en la próxima vuelta.'};
registrarAcciones({tocar:()=>TOC.corriendo?stop():start(),demo:alDemo,otra:alOtra,repetir:()=>{RO.repetir=!RO.repetir;txt()},zapar:alZapar});
addEventListener('keydown',e=>{if(e.key==' '&&!e.target.matches('input,button,textarea,select,summary')){e.preventDefault();TOC.corriendo?stop():start()}});
registrarAcciones({cambiarCancion:()=>{S.aj='banda';save();abrirPanel('ps1')},oirCuerda:m=>{audio();str(m,C.currentTime+.02,PUEDE?2.2:4,.8,bus.ci,14,.5)}});
// el Afinador escucha mientras su panel está abierto
{let antes=null;tiendaPantalla.subscribe(({panel})=>{if(panel===antes)return;const era=antes=='pt1';antes=panel;if(era!=(panel=='pt1'))afOpen(!era)})}
/* ---------- ajustes que cambian desde React (src/components/ajustes) ---------- */
/* React cambia el estado (los paneles); acá se hace lo que hacía cada control */
let difT;
tiendaZapada.subscribe((n,v)=>{if(eco)return;const c=Object.keys(n).filter(k=>JSON.stringify(n[k])!==JSON.stringify(v[k]));if(!c.length)return;const h=k=>c.includes(k);
 if(h('zona')&&!all4()&&!zonasVen()){S.ran='todo';save()}
 if(h('ran')&&!all4()&&!zonasVen()){const v=zonasElegidas(S.zona).filter(z=>ZK().includes(z));S.zona=textoDeZonas(v);save()}
 if(h('bpm')){S.song.bpm=S.bpm;sync();save()}
 if(h('vol'))vols();
 if(h('snd')){audio();if(!TOC.corriendo){S.mode=='riff'?verR(true):strum(0)}}
 if(h('tec')){RO.solo=null;if(TOC.corriendo)RO.forzar=true;else{RO.base=null;still();sheet();tab()}}
 /* la dificultad se aplica cuando se deja de mover el deslizador */
 if(h('dif')||h('df')){clearTimeout(difT);difT=setTimeout(difNew,300)}
 if(h('parl')||h('dev'))reabre();
 if(h('who')){txt();TOC.sonando=null;sheet();tab();dots()}
 if(h('mode')||h('len')||h('ran')||h('zona')||h('lvl'))redo();else if(h('left')||h('ear')){neck();sheet();tab()}else if(h('lab')||h('enl'))dots()});mk();txt();still();quieto();idle();let lw=0;const ro=new ResizeObserver(()=>{const w=$('sc').clientWidth+'x'+$('sc').clientHeight;if(w!=lw){lw=w;neck();sheet();tab();arc()}});neck();sheet();tab();arc();if(S.mode=='base')ui();if(S.mode=='riff')rfU();ro.observe($('sc'));

}
