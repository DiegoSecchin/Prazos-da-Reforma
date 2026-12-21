(function(){
'use strict';
function hoje(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function br(s){var p=s.split('-');return p[2]+'/'+p[1]+'/'+p[0];}
var data=null;
try{var q=new URLSearchParams(location.search).get('data');if(q&&/^\d{4}-\d{2}-\d{2}$/.test(q))data=q;}catch(e){}
if(!data){try{var s=sessionStorage.getItem('ct-data');if(s&&/^\d{4}-\d{2}-\d{2}$/.test(s))data=s;}catch(e){}}
if(!data)data=hoje();
var rows=document.querySelectorAll('.per[data-ini]');
for(var i=0;i<rows.length;i++){var r=rows[i];if(r.getAttribute('data-ini')<=data&&data<=r.getAttribute('data-fim'))r.classList.add('atual');}
var el=document.getElementById('ref-data');
if(el){el.textContent='Data de referência: '+br(data);el.hidden=false;}
})();
