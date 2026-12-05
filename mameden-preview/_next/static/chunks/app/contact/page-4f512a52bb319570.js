(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[977],{3922:(e,t,r)=>{"use strict";let s,a;r.d(t,{default:()=>ea});var n,o=r(5813),l=r(1009);function i(){for(var e,t,r=0,s="",a=arguments.length;r<a;r++)(e=arguments[r])&&(t=function e(t){var r,s,a="";if("string"==typeof t||"number"==typeof t)a+=t;else if("object"==typeof t)if(Array.isArray(t)){var n=t.length;for(r=0;r<n;r++)t[r]&&(s=e(t[r]))&&(a&&(a+=" "),a+=s)}else for(s in t)t[s]&&(a&&(a+=" "),a+=s);return a}(e))&&(s&&(s+=" "),s+=t);return s}let c={data:""},d=/(?:([\u0080-\uFFFF\w-%@]+) *:? *([^{;]+?);|([^;}{]*?) *{)|(}\s*)/g,p=/\/\*[^]*?\*\/|  +/g,m=/\n+/g,x=(e,t)=>{let r="",s="",a="";for(let n in e){let o=e[n];"@"==n[0]?"i"==n[1]?r=n+" "+o+";":s+="f"==n[1]?x(o,n):n+"{"+x(o,"k"==n[1]?"":t)+"}":"object"==typeof o?s+=x(o,t?t.replace(/([^,])+/g,e=>n.replace(/([^,]*:\S+\([^)]*\))|([^,])+/g,t=>/&/.test(t)?t.replace(/&/g,e):e?e+" "+t:t)):n):null!=o&&(n=/^--/.test(n)?n:n.replace(/[A-Z]/g,"-$&").toLowerCase(),a+=x.p?x.p(n,o):n+":"+o+";")}return r+(t&&a?t+"{"+a+"}":a)+s},u={},b=e=>{if("object"==typeof e){let t="";for(let r in e)t+=r+b(e[r]);return t}return e};function h(e){let t,r,s=this||{},a=e.call?e(s.p):e;return((e,t,r,s,a)=>{var n;let o=b(e),l=u[o]||(u[o]=(e=>{let t=0,r=11;for(;t<e.length;)r=101*r+e.charCodeAt(t++)>>>0;return"go"+r})(o));if(!u[l]){let t=o!==e?e:(e=>{let t,r,s=[{}];for(;t=d.exec(e.replace(p,""));)t[4]?s.shift():t[3]?(r=t[3].replace(m," ").trim(),s.unshift(s[0][r]=s[0][r]||{})):s[0][t[1]]=t[2].replace(m," ").trim();return s[0]})(e);u[l]=x(a?{["@keyframes "+l]:t}:t,r?"":"."+l)}let i=r&&u.g?u.g:null;return r&&(u.g=u[l]),n=u[l],i?t.data=t.data.replace(i,n):-1===t.data.indexOf(n)&&(t.data=s?n+t.data:t.data+n),l})(a.unshift?a.raw?(t=[].slice.call(arguments,1),r=s.p,a.reduce((e,s,a)=>{let n=t[a];if(n&&n.call){let e=n(r),t=e&&e.props&&e.props.className||/^go/.test(e)&&e;n=t?"."+t:e&&"object"==typeof e?e.props?"":x(e,""):!1===e?"":e}return e+s+(null==n?"":n)},"")):a.reduce((e,t)=>Object.assign(e,t&&t.call?t(s.p):t),{}):a,(e=>{if("object"==typeof window){let t=(e?e.querySelector("#_goober"):window._goober)||Object.assign(document.createElement("style"),{innerHTML:" ",id:"_goober"});return t.nonce=window.__nonce__,t.parentNode||(e||document.head).appendChild(t),t.firstChild}return e||c})(s.target),s.g,s.o,s.k)}h.bind({g:1});let f,g,v,y=h.bind({k:1});function j(e,t){let r=this||{};return function(){let s=arguments;function a(n,o){let l=Object.assign({},n),i=l.className||a.className;r.p=Object.assign({theme:g&&g()},l),r.o=/ *go\d+/.test(i),l.className=h.apply(r,s)+(i?" "+i:""),t&&(l.ref=o);let c=e;return e[0]&&(c=l.as||e,delete l.as),v&&c[0]&&v(l),f(c,l)}return t?t(a):a}}var N=(e,t)=>"function"==typeof e?e(t):e,w=(s=0,()=>(++s).toString()),k=()=>{if(void 0===a&&"u">typeof window){let e=matchMedia("(prefers-reduced-motion: reduce)");a=!e||e.matches}return a},C="default",E=(e,t)=>{let{toastLimit:r}=e.settings;switch(t.type){case 0:return{...e,toasts:[t.toast,...e.toasts].slice(0,r)};case 1:return{...e,toasts:e.toasts.map(e=>e.id===t.toast.id?{...e,...t.toast}:e)};case 2:let{toast:s}=t;return E(e,{type:+!!e.toasts.find(e=>e.id===s.id),toast:s});case 3:let{toastId:a}=t;return{...e,toasts:e.toasts.map(e=>e.id===a||void 0===a?{...e,dismissed:!0,visible:!1}:e)};case 4:return void 0===t.toastId?{...e,toasts:[]}:{...e,toasts:e.toasts.filter(e=>e.id!==t.toastId)};case 5:return{...e,pausedAt:t.time};case 6:let n=t.time-(e.pausedAt||0);return{...e,pausedAt:void 0,toasts:e.toasts.map(e=>({...e,pauseDuration:e.pauseDuration+n}))}}},$=[],O={toasts:[],pausedAt:void 0,settings:{toastLimit:20}},D={},P=(e,t=C)=>{D[t]=E(D[t]||O,e),$.forEach(([e,r])=>{e===t&&r(D[t])})},A=e=>Object.keys(D).forEach(t=>P(e,t)),I=(e=C)=>t=>{P(t,e)},z={blank:4e3,error:4e3,success:2e3,loading:1/0,custom:4e3},F=e=>(t,r)=>{let s,a=((e,t="blank",r)=>({createdAt:Date.now(),visible:!0,dismissed:!1,type:t,ariaProps:{role:"status","aria-live":"polite"},message:e,pauseDuration:0,...r,id:(null==r?void 0:r.id)||w()}))(t,e,r);return I(a.toasterId||(s=a.id,Object.keys(D).find(e=>D[e].toasts.some(e=>e.id===s))))({type:2,toast:a}),a.id},S=(e,t)=>F("blank")(e,t);S.error=F("error"),S.success=F("success"),S.loading=F("loading"),S.custom=F("custom"),S.dismiss=(e,t)=>{let r={type:3,toastId:e};t?I(t)(r):A(r)},S.dismissAll=e=>S.dismiss(void 0,e),S.remove=(e,t)=>{let r={type:4,toastId:e};t?I(t)(r):A(r)},S.removeAll=e=>S.remove(void 0,e),S.promise=(e,t,r)=>{let s=S.loading(t.loading,{...r,...null==r?void 0:r.loading});return"function"==typeof e&&(e=e()),e.then(e=>{let a=t.success?N(t.success,e):void 0;return a?S.success(a,{id:s,...r,...null==r?void 0:r.success}):S.dismiss(s),e}).catch(e=>{let a=t.error?N(t.error,e):void 0;a?S.error(a,{id:s,...r,...null==r?void 0:r.error}):S.dismiss(s)}),e};var _=1e3,L=y`
from {
  transform: scale(0) rotate(45deg);
	opacity: 0;
}
to {
 transform: scale(1) rotate(45deg);
  opacity: 1;
}`,T=y`
from {
  transform: scale(0);
  opacity: 0;
}
to {
  transform: scale(1);
  opacity: 1;
}`,M=y`
from {
  transform: scale(0) rotate(90deg);
	opacity: 0;
}
to {
  transform: scale(1) rotate(90deg);
	opacity: 1;
}`,B=j("div")`
  width: 20px;
  opacity: 0;
  height: 20px;
  border-radius: 10px;
  background: ${e=>e.primary||"#ff4b4b"};
  position: relative;
  transform: rotate(45deg);

  animation: ${L} 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)
    forwards;
  animation-delay: 100ms;

  &:after,
  &:before {
    content: '';
    animation: ${T} 0.15s ease-out forwards;
    animation-delay: 150ms;
    position: absolute;
    border-radius: 3px;
    opacity: 0;
    background: ${e=>e.secondary||"#fff"};
    bottom: 9px;
    left: 4px;
    height: 2px;
    width: 12px;
  }

  &:before {
    animation: ${M} 0.15s ease-out forwards;
    animation-delay: 180ms;
    transform: rotate(90deg);
  }
`,H=y`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`,R=j("div")`
  width: 12px;
  height: 12px;
  box-sizing: border-box;
  border: 2px solid;
  border-radius: 100%;
  border-color: ${e=>e.secondary||"#e0e0e0"};
  border-right-color: ${e=>e.primary||"#616161"};
  animation: ${H} 1s linear infinite;
`,X=y`
from {
  transform: scale(0) rotate(45deg);
	opacity: 0;
}
to {
  transform: scale(1) rotate(45deg);
	opacity: 1;
}`,U=y`
0% {
	height: 0;
	width: 0;
	opacity: 0;
}
40% {
  height: 0;
	width: 6px;
	opacity: 1;
}
100% {
  opacity: 1;
  height: 10px;
}`,V=j("div")`
  width: 20px;
  opacity: 0;
  height: 20px;
  border-radius: 10px;
  background: ${e=>e.primary||"#61d345"};
  position: relative;
  transform: rotate(45deg);

  animation: ${X} 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)
    forwards;
  animation-delay: 100ms;
  &:after {
    content: '';
    box-sizing: border-box;
    animation: ${U} 0.2s ease-out forwards;
    opacity: 0;
    animation-delay: 200ms;
    position: absolute;
    border-right: 2px solid;
    border-bottom: 2px solid;
    border-color: ${e=>e.secondary||"#fff"};
    bottom: 6px;
    left: 6px;
    height: 10px;
    width: 6px;
  }
`,W=j("div")`
  position: absolute;
`,q=j("div")`
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  min-width: 20px;
  min-height: 20px;
`,Z=y`
from {
  transform: scale(0.6);
  opacity: 0.4;
}
to {
  transform: scale(1);
  opacity: 1;
}`,G=j("div")`
  position: relative;
  transform: scale(0.6);
  opacity: 0.4;
  min-width: 20px;
  animation: ${Z} 0.3s 0.12s cubic-bezier(0.175, 0.885, 0.32, 1.275)
    forwards;
`,Y=({toast:e})=>{let{icon:t,type:r,iconTheme:s}=e;return void 0!==t?"string"==typeof t?l.createElement(G,null,t):t:"blank"===r?null:l.createElement(q,null,l.createElement(R,{...s}),"loading"!==r&&l.createElement(W,null,"error"===r?l.createElement(B,{...s}):l.createElement(V,{...s})))},J=j("div")`
  display: flex;
  align-items: center;
  background: #fff;
  color: #363636;
  line-height: 1.3;
  will-change: transform;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.1), 0 3px 3px rgba(0, 0, 0, 0.05);
  max-width: 350px;
  pointer-events: auto;
  padding: 8px 10px;
  border-radius: 8px;
`,K=j("div")`
  display: flex;
  justify-content: center;
  margin: 4px 10px;
  color: inherit;
  flex: 1 1 auto;
  white-space: pre-line;
`,Q=l.memo(({toast:e,position:t,style:r,children:s})=>{let a=e.height?((e,t)=>{let r=e.includes("top")?1:-1,[s,a]=k()?["0%{opacity:0;} 100%{opacity:1;}","0%{opacity:1;} 100%{opacity:0;}"]:[`
0% {transform: translate3d(0,${-200*r}%,0) scale(.6); opacity:.5;}
100% {transform: translate3d(0,0,0) scale(1); opacity:1;}
`,`
0% {transform: translate3d(0,0,-1px) scale(1); opacity:1;}
100% {transform: translate3d(0,${-150*r}%,-1px) scale(.6); opacity:0;}
`];return{animation:t?`${y(s)} 0.35s cubic-bezier(.21,1.02,.73,1) forwards`:`${y(a)} 0.4s forwards cubic-bezier(.06,.71,.55,1)`}})(e.position||t||"top-center",e.visible):{opacity:0},n=l.createElement(Y,{toast:e}),o=l.createElement(K,{...e.ariaProps},N(e.message,e));return l.createElement(J,{className:e.className,style:{...a,...r,...e.style}},"function"==typeof s?s({icon:n,message:o}):l.createElement(l.Fragment,null,n,o))});n=l.createElement,x.p=void 0,f=n,g=void 0,v=void 0;var ee=({id:e,className:t,style:r,onHeightUpdate:s,children:a})=>{let n=l.useCallback(t=>{if(t){let r=()=>{s(e,t.getBoundingClientRect().height)};r(),new MutationObserver(r).observe(t,{subtree:!0,childList:!0,characterData:!0})}},[e,s]);return l.createElement("div",{ref:n,className:t,style:r},a)},et=h`
  z-index: 9999;
  > * {
    pointer-events: auto;
  }
`,er=({reverseOrder:e,position:t="top-center",toastOptions:r,gutter:s,children:a,toasterId:n,containerStyle:o,containerClassName:i})=>{let{toasts:c,handlers:d}=((e,t="default")=>{let{toasts:r,pausedAt:s}=((e={},t=C)=>{let[r,s]=(0,l.useState)(D[t]||O),a=(0,l.useRef)(D[t]);(0,l.useEffect)(()=>(a.current!==D[t]&&s(D[t]),$.push([t,s]),()=>{let e=$.findIndex(([e])=>e===t);e>-1&&$.splice(e,1)}),[t]);let n=r.toasts.map(t=>{var r,s,a;return{...e,...e[t.type],...t,removeDelay:t.removeDelay||(null==(r=e[t.type])?void 0:r.removeDelay)||(null==e?void 0:e.removeDelay),duration:t.duration||(null==(s=e[t.type])?void 0:s.duration)||(null==e?void 0:e.duration)||z[t.type],style:{...e.style,...null==(a=e[t.type])?void 0:a.style,...t.style}}});return{...r,toasts:n}})(e,t),a=(0,l.useRef)(new Map).current,n=(0,l.useCallback)((e,t=_)=>{if(a.has(e))return;let r=setTimeout(()=>{a.delete(e),o({type:4,toastId:e})},t);a.set(e,r)},[]);(0,l.useEffect)(()=>{if(s)return;let e=Date.now(),a=r.map(r=>{if(r.duration===1/0)return;let s=(r.duration||0)+r.pauseDuration-(e-r.createdAt);if(s<0){r.visible&&S.dismiss(r.id);return}return setTimeout(()=>S.dismiss(r.id,t),s)});return()=>{a.forEach(e=>e&&clearTimeout(e))}},[r,s,t]);let o=(0,l.useCallback)(I(t),[t]),i=(0,l.useCallback)(()=>{o({type:5,time:Date.now()})},[o]),c=(0,l.useCallback)((e,t)=>{o({type:1,toast:{id:e,height:t}})},[o]),d=(0,l.useCallback)(()=>{s&&o({type:6,time:Date.now()})},[s,o]),p=(0,l.useCallback)((e,t)=>{let{reverseOrder:s=!1,gutter:a=8,defaultPosition:n}=t||{},o=r.filter(t=>(t.position||n)===(e.position||n)&&t.height),l=o.findIndex(t=>t.id===e.id),i=o.filter((e,t)=>t<l&&e.visible).length;return o.filter(e=>e.visible).slice(...s?[i+1]:[0,i]).reduce((e,t)=>e+(t.height||0)+a,0)},[r]);return(0,l.useEffect)(()=>{r.forEach(e=>{if(e.dismissed)n(e.id,e.removeDelay);else{let t=a.get(e.id);t&&(clearTimeout(t),a.delete(e.id))}})},[r,n]),{toasts:r,handlers:{updateHeight:c,startPause:i,endPause:d,calculateOffset:p}}})(r,n);return l.createElement("div",{"data-rht-toaster":n||"",style:{position:"fixed",zIndex:9999,top:16,left:16,right:16,bottom:16,pointerEvents:"none",...o},className:i,onMouseEnter:d.startPause,onMouseLeave:d.endPause},c.map(r=>{let n,o,i=r.position||t,c=d.calculateOffset(r,{reverseOrder:e,gutter:s,defaultPosition:t}),p=(n=i.includes("top"),o=i.includes("center")?{justifyContent:"center"}:i.includes("right")?{justifyContent:"flex-end"}:{},{left:0,right:0,display:"flex",position:"absolute",transition:k()?void 0:"all 230ms cubic-bezier(.21,1.02,.73,1)",transform:`translateY(${c*(n?1:-1)}px)`,...n?{top:0}:{bottom:0},...o});return l.createElement(ee,{id:r.id,key:r.id,onHeightUpdate:d.updateHeight,className:r.visible?et:"",style:p},"custom"===r.type?N(r.message,r):a?a(r):l.createElement(Q,{toast:r,position:i}))}))};let es={name:"",company:"",phone:"",email:"",category:[],status:"",budget:"",schedule:"",reference:"",message:"",file:null,agreement:!1};function ea({scrollRef:e}){let[t,r]=(0,l.useState)(1),[s,a]=(0,l.useState)(!1),[n,c]=(0,l.useState)(!1),[d,p]=(0,l.useState)(!1),[m,x]=(0,l.useState)(es),[u,b]=(0,l.useState)({});(0,l.useEffect)(()=>{e?.current&&e.current.scrollIntoView({behavior:"smooth",block:"start"})},[t,e]);let h=e=>{let{name:t,value:r}=e.target,s=r;if("phone"===t){let e=r.replace(/[^0-9]/g,"");s=e.startsWith("02")?e.length<=2?e:e.length<=5?`${e.slice(0,2)}-${e.slice(2)}`:e.length<=9?`${e.slice(0,2)}-${e.slice(2,5)}-${e.slice(5)}`:`${e.slice(0,2)}-${e.slice(2,6)}-${e.slice(6,10)}`:e.length<=3?e:e.length<=7?`${e.slice(0,3)}-${e.slice(3)}`:`${e.slice(0,3)}-${e.slice(3,7)}-${e.slice(7,11)}`}x({...m,[t]:s}),u[t]&&b(e=>({...e,[t]:!1}))},f=e=>{let t={},r=!0,s="";return 1===e?(m.name.trim()||(t.name=!0),m.company.trim()||(t.company=!0),m.phone.trim()?m.phone.replace(/[^0-9]/g,"").length<9&&(t.phone=!0,s="연락처를 끝까지 입력해주세요."):(t.phone=!0,s||(s="올바른 연락처 형식을 입력해주세요.")),m.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email)&&(t.email=!0,s||(s="이메일은 형식에 맞게 입력해주세요."))):2===e?(0===m.category.length&&(t.category=!0),m.status||(t.status=!0)):3===e?m.budget||(t.budget=!0):4===e&&(m.reference.trim()||(t.reference=!0),!m.agreement&&(t.agreement=!0,s||(s="개인정보 수집 및 이용에 동의해주세요."))),Object.keys(t).length>0&&(b(t),r=!1,S.error(s||"필수 항목을 올바르게 입력해주세요.",{style:{background:"#1a1a1a",color:"#fb7185",border:"1px solid #fb7185"},icon:"\uD83D\uDEA8"})),r},g=()=>{f(t)&&t<4&&r(t+1)},v=async e=>{if(e.preventDefault(),4!==t)return void g();if(!f(t)||s||n)return;a(!0);let o=new FormData;o.append("name",m.name),o.append("company",m.company),o.append("phone",m.phone),o.append("email",m.email),o.append("category",m.category.join(", ")),o.append("status",m.status),o.append("budget",m.budget),o.append("schedule",m.schedule),o.append("reference",m.reference),o.append("message",m.message),m.file&&o.append("file",m.file);try{let e=await fetch("/api/submit",{method:"POST",body:o});if(e.ok)S.success(`${m.name}님, 문의가 접수되었습니다. 24시간 안에 답변드립니다.`,{duration:5e3,style:{background:"#1a1a1a",color:"var(--accent)",border:"1px solid var(--main-key)"},iconTheme:{primary:"var(--main-key)",secondary:"#000"}}),x(es),r(1),c(!1),setTimeout(()=>{let e=document.getElementById("faq-section");e&&e.scrollIntoView({behavior:"smooth",block:"start"})},1e3);else{let t=await e.json();throw Error(t.error||"전송 실패")}}catch(e){console.error(e),S.error("전송하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",{style:{background:"#1a1a1a",color:"#fff"}})}finally{a(!1)}};return(0,o.jsx)("section",{className:"w-full px-4 py-[clamp(48px,6vw,96px)] flex justify-center",children:(0,o.jsxs)("div",{className:"w-full max-w-3xl",children:[(0,o.jsxs)("div",{className:"mb-10 text-center",children:[(0,o.jsx)("span",{className:"text-[var(--accent)] font-mono text-sm tracking-widest mb-2 block",children:"문의 접수"}),(0,o.jsx)("h2",{className:"text-3xl md:text-5xl font-bold mb-6",children:"제작 문의서"}),(0,o.jsx)("div",{className:"w-full h-1 bg-[var(--line)] rounded-full overflow-hidden relative",children:(0,o.jsx)("div",{className:"h-full bg-[var(--accent-bg)] transition-all duration-500 ease-out",style:{width:`${t/4*100}%`}})}),(0,o.jsxs)("div",{className:"flex justify-between mt-2 text-xs text-[var(--fg-3)] font-mono",children:[(0,o.jsxs)("span",{children:[t," / ",4]}),(0,o.jsx)("span",{children:"필수 항목은 * 표시"})]})]}),(0,o.jsxs)("form",{onSubmit:v,className:"bg-[#20261B] border border-[var(--line)] rounded-[2px] p-6 md:p-12 shadow-2xl relative min-h-[500px] flex flex-col",children:[s&&(0,o.jsxs)("div",{className:"absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-[2px] transition-opacity duration-300",children:[(0,o.jsx)("div",{className:"w-16 h-16 border-4 border-[var(--accent-bg)]/30 border-t-[var(--main-key)] rounded-full animate-spin mb-6"}),(0,o.jsx)("p",{className:"text-[var(--accent)] font-bold text-xl animate-pulse",children:"보내는 중입니다"}),(0,o.jsx)("p",{className:"text-[var(--fg-2)] text-sm mt-3 font-medium",children:"잠시만 기다려 주세요."})]}),1===t&&(0,o.jsxs)("div",{className:"flex-1 animate-in fade-in slide-in-from-right duration-300",children:[(0,o.jsx)("h3",{className:"text-2xl font-bold mb-1 text-[var(--accent)]",children:"기본 정보"}),(0,o.jsx)("p",{className:"text-[var(--fg-2)] mb-8 text-sm",children:"답변 받으실 연락처를 적어 주세요."}),(0,o.jsxs)("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-6",children:[(0,o.jsxs)("div",{className:"group",children:[(0,o.jsxs)("label",{className:i("block text-xs mb-2 transition-colors",u.name?"text-rose-400":"text-[var(--fg-3)] group-focus-within:text-[var(--accent)]"),children:["담당자 성함 ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("input",{type:"text",name:"name",value:m.name,onChange:h,placeholder:"홍길동",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-3 outline-none transition-all",u.name?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")})]}),(0,o.jsxs)("div",{className:"group",children:[(0,o.jsxs)("label",{className:i("block text-xs mb-2 transition-colors",u.company?"text-rose-400":"text-[var(--fg-3)] group-focus-within:text-[var(--accent)]"),children:["회사/브랜드명 ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("input",{type:"text",name:"company",value:m.company,onChange:h,placeholder:"마메든랩",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-3 outline-none transition-all",u.company?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")})]}),(0,o.jsxs)("div",{className:"group",children:[(0,o.jsxs)("label",{className:i("block text-xs mb-2 transition-colors",u.phone?"text-rose-400":"text-[var(--fg-3)] group-focus-within:text-[var(--accent)]"),children:["연락처 ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("input",{type:"text",name:"phone",value:m.phone,onChange:h,placeholder:"010-1234-5678",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-3 outline-none transition-all",u.phone?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")})]}),(0,o.jsxs)("div",{className:"group",children:[(0,o.jsx)("label",{className:i("block text-xs mb-2 transition-colors",u.email?"text-rose-400":"text-[var(--fg-3)] group-focus-within:text-[var(--accent)]"),children:"이메일 (선택)"}),(0,o.jsx)("input",{type:"email",name:"email",value:m.email,onChange:h,placeholder:"hello@mameden.com",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-3 outline-none transition-all",u.email?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")})]})]})]}),2===t&&(0,o.jsxs)("div",{className:"flex-1 animate-in fade-in slide-in-from-right duration-300",children:[(0,o.jsx)("h3",{className:"text-2xl font-bold mb-1 text-[var(--accent)]",children:"작업 범위"}),(0,o.jsx)("p",{className:"text-[var(--fg-2)] mb-8 text-sm",children:"필요한 작업을 골라 주세요. 여러 개를 골라도 됩니다."}),(0,o.jsxs)("div",{className:"mb-8",children:[(0,o.jsxs)("label",{className:i("block text-sm font-bold mb-4",u.category?"text-rose-400":""),children:["의뢰 분야 ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("div",{className:"grid grid-cols-2 md:grid-cols-3 gap-3",children:["홈페이지 구축","쇼핑몰 구축","랜딩페이지","유지보수","기획/디자인","기타 개발"].map(e=>(0,o.jsx)("div",{onClick:()=>{x(t=>t.category.includes(e)?{...t,category:t.category.filter(t=>t!==e)}:{...t,category:[...t.category,e]}),u.category&&b(e=>({...e,category:!1}))},className:i("cursor-pointer border rounded-[2px] p-4 text-center text-sm transition-all",m.category.includes(e)?"bg-[var(--accent-bg)] text-[#1A1E17] border-[var(--accent-bg)] font-bold":u.category?"border-rose-400 text-rose-400 hover:bg-rose-400/10":"bg-[var(--tint)] border-[var(--line-strong)] text-[var(--fg-2)] hover:border-[var(--accent-bg)]"),children:e},e))})]}),(0,o.jsxs)("div",{children:[(0,o.jsxs)("label",{className:i("block text-sm font-bold mb-4",u.status?"text-rose-400":""),children:["프로젝트 현황 ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("div",{className:"grid grid-cols-2 gap-4",children:["신규 구축","리뉴얼"].map(e=>(0,o.jsx)("div",{onClick:()=>{x({...m,status:e}),u.status&&b(e=>({...e,status:!1}))},className:i("cursor-pointer border rounded-[2px] p-4 text-center transition-all flex items-center justify-center h-full",m.status===e?"bg-[var(--accent-bg)]/20 border-[var(--accent-bg)] text-[var(--accent)] font-bold":u.status?"border-rose-400 text-rose-400 hover:bg-rose-400/10":"bg-[var(--tint)] border-[var(--line-strong)] text-[var(--fg-2)] hover:border-[var(--accent-bg)]"),children:e},e))})]})]}),3===t&&(0,o.jsxs)("div",{className:"flex-1 animate-in fade-in slide-in-from-right duration-300",children:[(0,o.jsx)("h3",{className:"text-2xl font-bold mb-1 text-[var(--accent)]",children:"예산 및 일정"}),(0,o.jsx)("p",{className:"text-[var(--fg-2)] mb-8 text-sm",children:"범위를 정할 때 필요한 항목입니다. 모르시면 비워 두셔도 됩니다."}),(0,o.jsxs)("div",{className:"space-y-6",children:[(0,o.jsxs)("div",{children:[(0,o.jsxs)("label",{className:i("block text-sm font-bold mb-3",u.budget?"text-rose-400":""),children:["예상 예산 (VAT 별도)"," ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsxs)("div",{className:"relative",children:[(0,o.jsxs)("select",{name:"budget",value:m.budget,onChange:h,className:i("w-full bg-[var(--tint)] border rounded-[2px] p-4 pr-10 outline-none appearance-none cursor-pointer",u.budget?"border-rose-400 text-rose-400":"border-[var(--line-strong)] text-[var(--fg)] focus:border-[var(--accent-bg)]"),children:[(0,o.jsx)("option",{value:"",children:"예산 범위 선택"}),(0,o.jsx)("option",{value:"100만원 이하",children:"100만원 이하"}),(0,o.jsx)("option",{value:"100~300만원",children:"100 ~ 300만원"}),(0,o.jsx)("option",{value:"300~500만원",children:"300 ~ 500만원"}),(0,o.jsx)("option",{value:"500만원 이상",children:"500만원 이상"}),(0,o.jsx)("option",{value:"미정",children:"미정 \xb7 상담에서 정함"})]}),(0,o.jsx)("div",{className:"absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--fg-3)]",children:(0,o.jsx)("svg",{xmlns:"http://www.w3.org/2000/svg",fill:"none",viewBox:"0 0 24 24",strokeWidth:2,stroke:"currentColor",className:"w-5 h-5",children:(0,o.jsx)("path",{strokeLinecap:"round",strokeLinejoin:"round",d:"M19.5 8.25l-7.5 7.5-7.5-7.5"})})})]})]}),(0,o.jsxs)("div",{children:[(0,o.jsx)("label",{className:i("block text-sm font-bold mb-3",u.schedule?"text-rose-400":""),children:"희망 오픈 일정 (선택)"}),(0,o.jsx)("input",{type:"text",name:"schedule",value:m.schedule,onChange:h,placeholder:"예) 2026년 3월 초 런칭 희망",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-4 outline-none transition-all",u.schedule?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")})]})]})]}),4===t&&(0,o.jsxs)("div",{className:"flex-1 animate-in fade-in slide-in-from-right duration-300",children:[(0,o.jsx)("h3",{className:"text-2xl font-bold mb-1 text-[var(--accent)]",children:"상세 내용"}),(0,o.jsx)("p",{className:"text-[var(--fg-2)] mb-8 text-sm",children:"참고할 사이트나 요청 사항을 적어 주세요."}),(0,o.jsxs)("div",{className:"space-y-6",children:[(0,o.jsxs)("div",{children:[(0,o.jsxs)("label",{className:i("block text-sm font-bold mb-3",u.reference?"text-rose-400":""),children:["참고 사이트 (Reference URL)"," ",(0,o.jsx)("span",{className:"text-rose-400",children:"*"})]}),(0,o.jsx)("input",{type:"text",name:"reference",value:m.reference,onChange:h,placeholder:"https://example.com (마음에 드는 경쟁사 사이트 등)",className:i("w-full bg-[var(--tint)] border rounded-[2px] px-4 py-4 outline-none transition-all",u.reference?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] focus:border-[var(--accent-bg)]")}),(0,o.jsx)("p",{className:"text-xs text-[var(--fg-3)] mt-2",children:"* 마음에 드는 사이트가 있으면 주소만 남겨 주세요."})]}),(0,o.jsxs)("div",{children:[(0,o.jsx)("label",{className:"block text-sm font-bold mb-3",children:"기획서 또는 관련 자료 (선택)"}),(0,o.jsxs)("div",{className:"relative",children:[(0,o.jsx)("input",{type:"file",id:"file-upload",className:"hidden",onChange:e=>{e.target.files&&e.target.files[0]&&x({...m,file:e.target.files[0]})}}),(0,o.jsxs)("label",{htmlFor:m.file?"":"file-upload",className:i("flex items-center justify-between w-full bg-[var(--tint)] border rounded-[2px] px-4 py-3 cursor-pointer transition-all",m.file?"border-[var(--accent-bg)] text-[var(--accent)]":"border-[var(--line-strong)] text-[var(--fg-2)] hover:border-[var(--accent-bg)]"),children:[(0,o.jsx)("span",{className:"truncate",children:m.file?m.file.name:"파일을 선택하거나 이곳으로 드래그해주세요 (PDF, PPT, ZIP ...)"}),m.file?(0,o.jsx)("button",{type:"button",onClick:e=>{e.preventDefault(),x({...m,file:null})},className:"text-xs bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-[var(--fg)] px-2 py-1 rounded ml-2 transition-all",children:"삭제"}):(0,o.jsx)("span",{className:"text-xs bg-white/5 px-2 py-1 rounded ml-2",children:"Upload"})]})]})]}),(0,o.jsxs)("div",{children:[(0,o.jsx)("label",{className:i("block text-sm font-bold mb-3",u.message?"text-rose-400":""),children:"문의 내용 및 요청사항 (선택)"}),(0,o.jsx)("textarea",{name:"message",value:m.message,onChange:h,placeholder:"지금 사이트에서 불편한 점, 꼭 넣고 싶은 기능, 원하는 분위기를 적어 주세요.",className:i("w-full h-32 bg-[var(--tint)] border rounded-[2px] p-4 outline-none resize-none",u.message?"border-rose-400 text-rose-400 placeholder:text-rose-400/50":"border-[var(--line-strong)] text-[var(--fg)] focus:border-[var(--accent-bg)]")})]}),(0,o.jsx)("div",{className:"pt-4",children:(0,o.jsxs)("label",{className:i("flex items-start gap-3 cursor-pointer group p-4 border rounded-[2px] transition-all",u.agreement?"border-rose-400 bg-rose-400/5":"border-[var(--line-strong)] bg-[var(--tint)] hover:border-[var(--accent-bg)]"),children:[(0,o.jsxs)("div",{className:"relative flex items-center mt-0.5",children:[(0,o.jsx)("input",{type:"checkbox",name:"agreement",checked:m.agreement,onChange:e=>{x({...m,agreement:e.target.checked}),u.agreement&&b(e=>({...e,agreement:!1}))},className:"peer h-5 w-5 cursor-pointer appearance-none rounded border border-[var(--line-strong)] checked:border-[var(--accent-bg)] checked:bg-[var(--accent-bg)] transition-all"}),(0,o.jsx)("svg",{className:"absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#1A1E17] pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity",xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"4",strokeLinecap:"round",strokeLinejoin:"round",children:(0,o.jsx)("polyline",{points:"20 6 9 17 4 12"})})]}),(0,o.jsxs)("div",{className:"text-sm text-[var(--fg-2)] select-none",children:[(0,o.jsx)("span",{className:u.agreement?"text-rose-400":"",children:"(필수) 개인정보 수집 및 이용에 동의합니다."}),(0,o.jsx)("button",{type:"button",onClick:e=>{e.preventDefault(),p(!0)},className:"text-[var(--accent)] underline ml-2 hover:text-[var(--fg)] transition-colors text-xs",children:"[약관보기]"}),(0,o.jsx)("p",{className:"text-xs text-[var(--fg-3)] mt-1 leading-relaxed",children:"수집된 정보는 견적 산출 및 상담 목적으로만 사용되며, 관련 법령에 따라 안전하게 보호됩니다."})]})]})})]})]}),(0,o.jsxs)("div",{className:"flex justify-between items-center mt-10 pt-6 border-t border-[var(--line)]",children:[(0,o.jsx)("button",{type:"button",onClick:()=>{t>1&&r(t-1)},disabled:s,className:`text-[var(--fg-2)] hover:text-[var(--fg)] transition-colors flex items-center gap-2 ${1===t?"invisible":""}`,children:"← 이전 단계"}),t<4?(0,o.jsx)("button",{type:"button",onClick:e=>{e.preventDefault(),g()},className:"bg-[var(--accent-bg)] text-[#FEFEF9] px-8 py-3 rounded-[2px] font-semibold hover:bg-[var(--accent)] transition-colors",children:"다음으로 →"}):(0,o.jsx)("button",{type:"submit",disabled:s,className:i("bg-[var(--accent-bg)] text-[#FEFEF9] px-12 py-3 rounded-[2px] font-semibold transition-all",s?"opacity-50 cursor-not-allowed scale-100":"hover:scale-105"),children:s?"전송 중...":"문의 보내기"})]})]}),(0,o.jsx)(er,{position:"top-center",containerStyle:{zIndex:99999,top:"100px"}}),d&&(0,o.jsx)("div",{className:"fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm",children:(0,o.jsxs)("div",{className:"bg-[#20261B] border border-[var(--line)] w-full max-w-2xl rounded-2xl p-6 md:p-8 max-h-[80vh] flex flex-col relative animate-in fade-in zoom-in duration-200",children:[(0,o.jsx)("button",{type:"button",onClick:()=>p(!1),className:"absolute top-4 right-4 text-[var(--fg-2)] hover:text-[var(--fg)]",children:"✕"}),(0,o.jsx)("h3",{className:"text-xl font-bold mb-4 text-[var(--accent)]",children:"개인정보 처리방침"}),(0,o.jsxs)("div",{className:"flex-1 overflow-y-auto text-[var(--fg-2)] text-xs leading-relaxed pr-2 space-y-4 font-mono",children:[(0,o.jsx)("p",{children:"회사명(이하 ‘회사’라 한다)는 개인정보 보호법 제30조에 따라 정보 주체의 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리할 수 있도록 하기 위하여 다음과 같이 개인정보 처리지침을 수립, 공개합니다."}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제1조 (개인정보의 처리목적)"}),(0,o.jsx)("p",{children:"회사는 다음의 목적을 위하여 개인정보를 처리합니다. 처리하고 있는 개인정보는 다음의 목적 이외의 용도로는 이용되지 않으며, 이용 목적이 변경되는 경우에는 개인정보보호법 제18조에 따라 별도의 동의를 받는 등 필요한 조치를 이행할 예정입니다."}),(0,o.jsxs)("ul",{className:"list-decimal list-inside pl-2 space-y-2",children:[(0,o.jsxs)("li",{children:[(0,o.jsx)("strong",{children:"홈페이지 회원 가입 및 관리"}),(0,o.jsx)("br",{}),"회원 가입 의사 확인, 회원제 서비스 제공에 따른 본인 식별․인증, 회원자격 유지․관리, 제한적 본인확인제 시행에 따른 본인확인, 서비스 부정 이용 방지, 만 14세 미만 아동의 개인정보처리 시 법정대리인의 동의 여부 확인, 각종 고지․통지, 고충 처리 등을 목적으로 개인정보를 처리합니다."]}),(0,o.jsxs)("li",{children:[(0,o.jsx)("strong",{children:"재화 또는 서비스 제공"}),(0,o.jsx)("br",{}),"물품 배송, 서비스 제공, 계약서 및 청구서 발송, 콘텐츠 제공, 맞춤서비스 제공, 본인인증, 연령인증, 요금 결제 및 정산, 채권추심 등을 목적으로 개인정보를 처리합니다."]}),(0,o.jsxs)("li",{children:[(0,o.jsx)("strong",{children:"고충 처리"}),(0,o.jsx)("br",{}),"민원인의 신원 확인, 민원사항 확인, 사실조사를 위한 연락․통지, 처리 결과 통보 등의 목적으로 개인정보를 처리합니다."]})]}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제2조 (개인정보의 처리 및 보유기간)"}),(0,o.jsxs)("p",{children:["① 회사는 법령에 따른 개인정보 보유, 이용 기간 또는 정보주체로부터 개인정보를 수집 시에 동의 받은 개인정보 보유, 이용 기간 내에서 개인정보를 처리, 보유합니다.",(0,o.jsx)("br",{}),"② 각각의 개인정보 처리 및 보유 기간은 다음과 같습니다."]}),(0,o.jsxs)("ul",{className:"list-disc list-inside pl-2",children:[(0,o.jsx)("li",{children:"홈페이지 회원 가입 및 관리 : 사업자/단체 홈페이지 탈퇴 시까지"}),(0,o.jsx)("li",{children:"재화 또는 서비스 제공 : 재화․서비스 공급완료 및 요금결제․정산 완료 시까지"})]}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제3조 (개인정보의 제3자 제공)"}),(0,o.jsx)("p",{children:"① 회사는 정보주체의 개인정보를 제1조(개인정보의 처리목적)에서 명시한 범위 내에서만 처리하며, 정보주체의 동의, 법률의 특별한 규정 등 개인정보 보호법 제17조 및 제 18조에 해당하는 경우에만 개인정보를 제3자에게 제공하고 그 외에는 정보주체의 개인정보를 제3자에게 제공하지 않습니다."}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제4조(개인정보처리의 위탁)"}),(0,o.jsx)("p",{children:"① 회사는 원활한 개인정보 업무처리를 위하여 다음과 같이 개인정보 처리업무를 위탁하고 있습니다."}),(0,o.jsxs)("ul",{className:"list-disc list-inside pl-2 space-y-1",children:[(0,o.jsx)("li",{children:"위탁받는 자 (수탁자) : (주)아임웹"}),(0,o.jsx)("li",{children:"위탁받는 자 (수탁자) : OOO PG / OOO 택배 / OOO 고객센터"}),(0,o.jsxs)("li",{children:[(0,o.jsx)("strong",{children:"재위탁사: (주)아임웹 → 인포빕(유), (주)루나소프트"}),(0,o.jsx)("br",{}),"(문자메시지 발송, 카카오톡 알림톡 등)"]})]}),(0,o.jsx)("p",{children:"② 회사는 위탁계약 체결 시 개인정보 보호법 제25조에 따라 위탁업무 수행목적 외 개인정보 처리금지, 기술적․관리적 보호조치, 재위탁 제한, 수탁자에 대한 관리․감독, 손해배상 등 책임에 관한 사항을 계약서 등 문서에 명시하고, 수탁자가 개인정보를 안전하게 처리하는지를 감독하고 있습니다."}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제5조(정보주체 및 법정대리인의 권리와 그 행사 방법)"}),(0,o.jsxs)("p",{children:["① 정보주체는 회사에 대해 언제든지 개인정보 열람, 정정, 삭제, 처리정지 요구 등의 권리를 행사할 수 있습니다.",(0,o.jsx)("br",{}),"② 제1항에 따른 권리 행사는 회사에 대해 서면, 전화, 전자우편, 모사전송(FAX) 등을 통하여 하실 수 있으며 회사는 이에 대해 지체없이 조치하겠습니다."]}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제6조(처리하는 개인정보 항목)"}),(0,o.jsx)("p",{children:"회사는 다음의 개인정보 항목을 처리하고 있습니다."}),(0,o.jsxs)("ul",{className:"list-disc list-inside pl-2",children:[(0,o.jsx)("li",{children:"홈페이지 회원 가입 및 관리 : 성명, 생년월일, 아이디, 비밀번호, 주소, 전화번호, 성별, 이메일주소 등"}),(0,o.jsx)("li",{children:"재화 또는 서비스 제공 : 결제정보, 관심분야, 과거 구매내역 등"})]}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제7조(개인정보의 파기)"}),(0,o.jsx)("p",{children:"① 회사는 개인정보 보유 기간의 경과, 처리목적 달성 등 개인정보가 불필요하게 되었을 때에는 지체없이 해당 개인정보를 파기합니다."}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제8조(개인정보의 안전성 확보조치)"}),(0,o.jsx)("p",{children:"회사는 개인정보의 안전성 확보를 위해 관리적, 기술적, 물리적 조치를 하고 있습니다."}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제10조(개인정보 보호책임자)"}),(0,o.jsxs)("p",{children:["성명 : OOO / 직책 : OOO / 연락처 : 010-0000-0000",(0,o.jsx)("br",{}),"※ 개인정보 보호 담당부서로 연결됩니다."]}),(0,o.jsx)("p",{className:"font-bold text-[var(--fg)] mt-4",children:"제13조(개인정보 처리방침 시행 및 변경)"}),(0,o.jsx)("p",{children:"이 개인정보 처리방침은 20XX. X. X. 부터 적용됩니다."})]}),(0,o.jsx)("div",{className:"mt-6 pt-4 border-t border-[var(--line)] flex justify-end",children:(0,o.jsx)("button",{type:"button",onClick:()=>p(!1),className:"bg-[#333] hover:bg-[#444] text-[var(--fg)] px-6 py-2 rounded text-sm transition-colors",children:"닫기"})})]})})]})})}},7738:(e,t,r)=>{Promise.resolve().then(r.bind(r,159)),Promise.resolve().then(r.bind(r,6593)),Promise.resolve().then(r.bind(r,3922)),Promise.resolve().then(r.bind(r,658))}},e=>{e.O(0,[277,356,77,990,358],()=>e(e.s=7738)),_N_E=e.O()}]);