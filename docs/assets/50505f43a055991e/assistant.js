/* Guia local SUNAFIL: no lee contenido de reportes ni envia datos. */
(() => {
    'use strict';
    const states = new Map();
    const animations = {idle:'asistente-sunafil.png',hello:'asistente-saludo.gif',work:'asistente-procesando.gif',success:'asistente-exito.gif',alert:'asistente-alerta.gif',bye:'asistente-despedida.gif'};
    const messages = {
        processing:['work','Estoy organizando tus archivos. Puedes cancelar si lo necesitas.'],
        success:['success','¡Listo! Revisa los resultados, aplica filtros o prepara tu Excel.'],
        warningResults:['alert','La carga terminó con observaciones. Revísalas antes de exportar.'],
        error:['alert','No se completó la carga. Revisa el mensaje del módulo y vuelve a intentarlo.'],
        cancel:['idle','Operación cancelada. Revisa el estado del módulo antes de continuar.'],
        exporting:['work','Estoy preparando tu Excel.'],
        exported:['success','¡Excel generado! Revisa las descargas de tu navegador.'],
        exportError:['alert','No se completó el Excel. Revisa el mensaje de exportación.'],
        farewell:['bye','¡Hasta la próxima consulta! Puedes cargar nuevos archivos.']
    };
    let root, image, toggle, bubble, message, timer, activeAnimation, minimized=false, lastText='';
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const page=()=>AppState.activePage;
    const module=()=>page()==='procesador'?'TR':page()==='ruc'?'RUC':null;
    const el=id=>document.getElementById(id);
    function animate(key) {
        clearTimeout(timer);
        if (!root || minimized || reduced.matches) key='idle';
        if (activeAnimation!==key) {
            activeAnimation=key;
            image.src=ReaderConfig.asset('img/'+animations[key]);
        }
        if (key!=='idle' && key!=='work') timer=setTimeout(()=>animate('idle'),key==='bye'?3000:2400);
    }
    function show(key,text) {
        if (!root) return;
        if(lastText!==text){message.textContent=text;lastText=text;}
        animate(key);
    }
    function context() {
        if (!AppState.intendencia) return ['idle','Selecciona tu intendencia para comenzar.'];
        const mod=module();
        if (!mod) return ['idle','Selecciona el módulo TR5/TR6 o RUC Masivo.'];
        const state=states.get(mod);
        if (state && messages[state]) return messages[state];
        const selected=el(mod==='TR'?'file_input':'ruc-files')?.files.length;
        if(selected) return ['idle',mod==='TR'?'Archivos seleccionados. Presiona Procesar y visualizar datos.':'Archivos seleccionados. Presiona Cargar y procesar.'];
        const hasResults=mod==='TR'?Boolean(AppState.trDatasets.length):!el('ruc-reset-all').disabled;
        if(hasResults) return ['idle','Puedes revisar los resultados, aplicar filtros o descargar Excel.'];
        return ['idle',mod==='TR'?'Selecciona un TR5, un TR6 o ambos de la misma empresa.':'Selecciona tus archivos TXT o ZIP de resultados RUC.'];
    }
    function navigation(){
        if(!root)return;
        root.hidden=page()==='dashboard'||!el('login-modal').classList.contains('hidden');
        if(root.hidden){animate('idle');return;}
        show(...context());
    }
    function event(mod,state){
        if(!root)return;
        if(state==='selection')states.delete(mod);else states.set(mod,state);
        if(module()===mod && !root.hidden)show(...context());
    }
    function invalidateExport(mod){if(states.get(mod)==='exporting'){states.delete(mod);if(module()===mod)navigation();}}
    function collapse(value){
        minimized=value;bubble.hidden=value;toggle.setAttribute('aria-expanded',String(!value));
        root.classList.toggle('assistant-minimized',value);
        try{sessionStorage.setItem('lector.guide.minimized',String(value));}catch{}
        navigation();
    }
    function init(){
        root=document.createElement('aside');root.id='sunafil-assistant';root.setAttribute('aria-label','Guía del Lector SUNAFIL');
        root.innerHTML='<section class="assistant-bubble" id="assistant-bubble"><div class="assistant-header"><strong>Asistente SUNAFIL</strong><button type="button" id="assistant-close" aria-label="Minimizar guía">−</button></div><p id="assistant-message" role="status" aria-live="polite"></p><small>Tu guía durante la consulta</small></section><button type="button" id="assistant-mascot" aria-label="Mostrar u ocultar guía" aria-controls="assistant-bubble" aria-expanded="true"><img id="assistant-image" alt="" width="120" height="120"></button>';
        document.body.append(root);image=el('assistant-image');toggle=el('assistant-mascot');bubble=el('assistant-bubble');message=el('assistant-message');
        image.addEventListener('error',()=>{if(activeAnimation!=='idle')animate('idle');else image.hidden=true;});
        toggle.addEventListener('click',()=>collapse(!minimized));el('assistant-close').addEventListener('click',()=>{collapse(true);toggle.focus();});
        new MutationObserver(navigation).observe(el('login-modal'),{attributes:true,attributeFilter:['class']});
        document.addEventListener('lector:reset',()=>{states.clear();navigation();});
        reduced.addEventListener?.('change',navigation);
        // Solo reacciona a controles de filtros; nunca lee texto introducido.
        document.addEventListener('change',e=>{if(['tr-person-filter','tr-worker-type','tr-worker-occupation','ruc-filter','tr-export-scope'].includes(e.target.id)&&module()&&!['processing','exporting'].includes(states.get(module()))){states.delete(module());show('idle','Puedes revisar los resultados filtrados y preparar el Excel correspondiente.');}});
        let saved=false;try{saved=sessionStorage.getItem('lector.guide.minimized')==='true';}catch{}
        collapse(saved);if(!saved&&!root.hidden)show('hello','¡Hola! Bienvenido al Lector SUNAFIL. Selecciona tu intendencia para comenzar.');
    }
    globalThis.LectorAssistant=Object.freeze({navigation,event,invalidateExport});
    document.addEventListener('DOMContentLoaded',init);
})();
