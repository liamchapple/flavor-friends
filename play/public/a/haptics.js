/* Shared haptics for Kitchen Run and Pizza Line Dance-Off.
   Android and other browsers with navigator.vibrate: real patterns of different strength.
   iPhone (Safari has no vibrate): iOS 18+ gives a light system tap when a hidden switch toggles, so each
   pattern becomes 1 to 3 taps. Taps work most reliably straight from a touch, so game events that happen
   on their own (a miss, a hit taken) may be silent on iPhone.
   Rules: off when the player turns it off (saved, shared by both games), never while typing a name,
   never on a desktop mouse, and rate-limited so fast streams of events do not turn into one long buzz. */
(function(){'use strict';
const KEY='ff-haptics';
const P={ // Android pattern (ms) and iPhone tap count
 tap:[8,1], light:[12,1], beat:[6,1], medium:[24,1], heavy:[[45],2], double:[[10,45,10],2], success:[[14,50,14,50,30],3], error:[[30,40,30],2]};
const touch=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window);
const canVibrate=typeof navigator.vibrate==='function';
let ios=null,last=0,lastKind='';
function on(){try{return localStorage.getItem(KEY)!=='0'}catch(_){return true}}
function set(v){try{localStorage.setItem(KEY,v?'1':'0')}catch(_){}if(v)buzz('double',true)}
function iosSwitch(){if(ios)return ios;const lab=document.createElement('label'),inp=document.createElement('input');inp.type='checkbox';inp.setAttribute('switch','');inp.tabIndex=-1;inp.setAttribute('aria-hidden','true');
 lab.setAttribute('aria-hidden','true');lab.style.cssText='position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;z-index:-1';lab.appendChild(inp);document.body.appendChild(lab);return ios=lab}
function typing(){const a=document.activeElement;return a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&a.type!=='checkbox'}
function tick(){const l=iosSwitch(),prev=document.activeElement;l.click();const i=l.firstChild;if(document.activeElement===i){i.blur();if(prev&&prev.focus&&prev!==document.body)try{prev.focus({preventScroll:true})}catch(_){}}}
function buzz(kind,force){if(!touch||(!force&&!on())||typing())return;const p=P[kind];if(!p)return;const now=performance.now();
 // strong events always get through; light ones are dropped if one fired in the last 45 ms
 const strong=kind==='heavy'||kind==='error'||kind==='success';if(!strong&&now-last<45)return;if(strong&&lastKind===kind&&now-last<120)return;last=now;lastKind=kind;
 if(canVibrate){try{navigator.vibrate(p[0])}catch(_){}return}
 tick();for(let i=1;i<p[1];i++)setTimeout(tick,i*80)}
window.FFH={buzz,on,set,supported:touch};
})();
