const STORE_KEY = 'morrow-journal-v1';
const moodMeta = {
  '平静': { emoji: '☀️', tone: 'calm', advice: '这份平静值得被好好感受。也许可以留意：此刻有什么让你觉得安心？' },
  '开心': { emoji: '🌼', tone: 'happy', advice: '开心也值得被记下来。停一会儿，看看能不能把这一刻多留一会儿。' },
  '疲惫': { emoji: '🌙', tone: 'tired', advice: '疲惫可能是在提醒你需要一点恢复时间。先喝口水、松开肩膀也很好。' },
  '焦虑': { emoji: '🌧️', tone: 'anxious', advice: '焦虑有时会把很多事情挤到同一刻。先只关注眼前这一分钟，慢慢呼吸。' },
  '低落': { emoji: '🌫️', tone: 'low', advice: '低落的时候，不需要逼自己马上振作。给自己一点陪伴，也是一种进展。' },
  '烦躁': { emoji: '🌋', tone: 'irritated', advice: '烦躁可能说明有些东西需要被看见。试着暂时离开一下，给身体一点空间。' }
};
let entries = loadEntries();
let selectedMood = '';
let timerInterval = null;
let timerSeconds = 60;
let toastTimeout;

function loadEntries() {
  try { const data = JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); return Array.isArray(data) ? data : []; }
  catch { return []; }
}
function persist() { localStorage.setItem(STORE_KEY, JSON.stringify(entries)); }
function dateKey(date = new Date()) { const d = new Date(date); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function shortDate(date) { return new Intl.DateTimeFormat('zh-CN', { month:'long', day:'numeric', weekday:'short' }).format(new Date(date)); }
function relativeTime(date) { const now = new Date(); const d = new Date(date); if(dateKey(d)===dateKey(now)) return '今天'; const y = new Date(now); y.setDate(y.getDate()-1); if(dateKey(d)===dateKey(y)) return '昨天'; return shortDate(d); }
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function moodOptions() { document.querySelectorAll('.mood-option').forEach(button => button.addEventListener('click', () => {
  selectedMood = button.dataset.mood;
  document.querySelectorAll('.mood-option').forEach(item => item.classList.toggle('selected', item===button));
  document.getElementById('careIntro').textContent = moodMeta[selectedMood].advice;
})); }
function showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimeout); toastTimeout=setTimeout(()=>toast.classList.remove('show'),2600); }
function saveEntry() {
  if (!selectedMood) { showToast('先选一个最接近此刻的感受吧'); return; }
  const content = document.getElementById('journalText').value.trim();
  const trigger = document.getElementById('triggerSelect').value;
  const intensity = Number(document.getElementById('intensity').value);
  entries.unshift({ id: (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`), mood:selectedMood, intensity, content, trigger, createdAt:new Date().toISOString() });
  persist();
  document.getElementById('journalText').value=''; document.getElementById('charCount').textContent='0 / 600'; document.getElementById('triggerSelect').value='';
  document.querySelectorAll('.mood-option').forEach(item=>item.classList.remove('selected')); selectedMood='';
  document.getElementById('careIntro').textContent='不必解决所有事情。选一件现在做得到的小事吧。';
  document.getElementById('saveFeedback').textContent='这次记录已经留在你的设备里。谢谢你愿意停下来。';
  setTimeout(()=>document.getElementById('saveFeedback').textContent='',3500);
  render();
}
function dayData() {
  const days=[]; const today=new Date();
  for(let i=6;i>=0;i--){const d=new Date(today);d.setDate(today.getDate()-i);const key=dateKey(d);const dayEntries=entries.filter(e=>dateKey(e.createdAt)===key);days.push({key,label:i===0?'今':new Intl.DateTimeFormat('zh-CN',{weekday:'short'}).format(d).replace('周',''),count:dayEntries.length, intensity:dayEntries.length?dayEntries.reduce((a,e)=>a+Number(e.intensity||3),0)/dayEntries.length:0, isToday:i===0});}
  return days;
}
function chartMarkup(large=false) {
  const days=dayData();
  if(!entries.length) return `<div class="empty-state" style="width:100%;align-self:center">记下一次心情后，这里会慢慢出现你的情绪趋势。</div>`;
  return days.map(d=>`<div class="day-column"><div class="day-bar-track"><i class="day-bar ${d.isToday?'today':''}" style="height:${d.count?Math.max(14,d.intensity*18):0}%"></i></div><span class="day-label">${d.label}</span></div>`).join('');
}
function entriesMarkup(list, compact=false) {
  if(!list.length) return `<div class="empty-state">还没有记录。今天可以从一个情绪词开始。</div>`;
  return list.map(e=>{
    const meta=moodMeta[e.mood]||{emoji:'☁️',tone:'calm'};
    const text=e.content ? escapeHtml(e.content) : '今天，我愿意停下来听听自己的感受。';
    if(compact) return `<article class="entry-mini"><div class="entry-mini-top"><div class="entry-mood"><span>${meta.emoji}</span>${escapeHtml(e.mood)}</div><time class="entry-time">${relativeTime(e.createdAt)}</time></div><p class="entry-preview">${text}</p></article>`;
    return `<article class="entry-row"><div class="entry-row-date"><b>${relativeTime(e.createdAt)} · ${meta.emoji} ${escapeHtml(e.mood)}</b>${new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit'}).format(new Date(e.createdAt))} · 强度 ${Number(e.intensity||3)}/5</div><div class="entry-row-content">${text}<div class="entry-row-tags">${e.trigger?`<span>${escapeHtml(e.trigger)}</span>`:''}</div></div><button class="delete-entry" data-delete="${escapeHtml(e.id)}" aria-label="删除这条记录">删除</button></article>`;
  }).join('');
}
function renderInsights() {
  document.getElementById('largeChart').innerHTML=chartMarkup(true);
  const counts=entries.reduce((all,e)=>(all[e.mood]=(all[e.mood]||0)+1,all),{});
  const sorted=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
  document.getElementById('moodSummary').innerHTML=sorted.length?sorted.slice(0,4).map(([mood,count])=>`<div class="mood-summary-item"><span>${moodMeta[mood]?.emoji||'☁️'} ${escapeHtml(mood)}</span><div class="summary-track"><i style="width:${Math.round(count/entries.length*100)}%"></i></div><small>${count} 次</small></div>`).join(''):`<div class="empty-state">有了几次记录后，就能看到你的情绪分布。</div>`;
  const triggers=entries.reduce((all,e)=>(e.trigger&&(all[e.trigger]=(all[e.trigger]||0)+1),all),{});
  const triggerList=Object.entries(triggers).sort((a,b)=>b[1]-a[1]);
  document.getElementById('triggerSummary').innerHTML=triggerList.length?triggerList.map(([trigger,count])=>`<span class="trigger-pill">${escapeHtml(trigger)}<b>${count} 次</b></span>`).join(''):`<span class="subheading">还没有足够的线索。记录时选择触发因素，之后可以回来看一看。</span>`;
  document.getElementById('entriesCount').textContent=`${entries.length} 条记录`;
  document.getElementById('allEntries').innerHTML=entriesMarkup(entries);
  document.querySelectorAll('[data-delete]').forEach(button=>button.addEventListener('click',()=>{entries=entries.filter(e=>e.id!==button.dataset.delete);persist();render();}));
}
function render() {
  document.getElementById('weekChart').innerHTML=chartMarkup();
  document.getElementById('recentEntries').innerHTML=entriesMarkup(entries.slice(0,3),true);
  renderInsights();
}
function switchView(name) {
  document.querySelectorAll('.view').forEach(view=>view.classList.toggle('active',view.id===`view-${name}`));
  document.querySelectorAll('[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view===name));
  if(name==='insights') renderInsights();
  window.scrollTo({top:0,behavior:'smooth'});
}
function showCare(kind) {
  const dialog=document.getElementById('careDialog'); const symbol=document.getElementById('dialogSymbol'); const kicker=document.getElementById('dialogKicker'); const title=document.getElementById('dialogTitle'); const copy=document.getElementById('dialogCopy'); const action=document.getElementById('dialogAction'); const orb=document.getElementById('breathOrb'); const timer=document.getElementById('dialogTimer');
  clearInterval(timerInterval); orb.className='breath-orb'; timer.style.display='block'; action.style.display='flex'; action.disabled=false;
  if(kind==='breathing') { timerSeconds=60; symbol.textContent='◌';kicker.textContent='TAKE A BREATH';title.textContent='跟着节奏呼吸';copy.textContent='让肩膀松一点。你只需要待在这里。';timer.textContent='01:00';action.innerHTML='开始练习 <span>→</span>';action.onclick=runBreathing; }
  else {timer.style.display='none';symbol.textContent='↗';kicker.textContent='A GENTLE PAUSE';title.textContent='散步也可以很慢';copy.textContent='先站起来，感受脚踩在地上的感觉。走到窗边，或在房间里慢慢走一圈。五分钟后，看看身体有什么变化。';action.innerHTML='开始 5 分钟 <span>→</span>';let remaining=300;action.onclick=()=>{action.disabled=true;action.textContent='开始吧，五分钟后见';const start=Date.now();timer.style.display='block';timer.textContent='05:00';timerInterval=setInterval(()=>{remaining=Math.max(0,300-Math.floor((Date.now()-start)/1000));timer.textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;if(!remaining){clearInterval(timerInterval);title.textContent='欢迎回来';copy.textContent='谢谢你给自己这五分钟。注意一下现在的感受。';action.disabled=false;action.innerHTML='完成 <span>✓</span>';action.onclick=()=>dialog.close();}},1000);}; }
  if(!dialog.open) dialog.showModal();
}
function runBreathing() {
  const action=document.getElementById('dialogAction'), orb=document.getElementById('breathOrb'), text=document.getElementById('breathText'), timer=document.getElementById('dialogTimer');
  action.disabled=true;action.textContent='跟着圆点的节奏就好';let remaining=60;let phase=0;timerInterval=setInterval(()=>{remaining--;timer.textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;phase=(phase+1)%8;const inhale=phase<4;orb.className=`breath-orb ${inhale?'inhale':'exhale'}`;text.textContent=inhale?'吸气':'呼气';if(remaining<=0){clearInterval(timerInterval);orb.className='breath-orb';text.textContent='做得很好';document.getElementById('dialogTitle').textContent='这一分钟属于你';document.getElementById('dialogCopy').textContent='不需要有任何变化。谢谢你愿意陪自己待一会儿。';action.disabled=false;action.innerHTML='完成 <span>✓</span>';action.onclick=()=>document.getElementById('careDialog').close();}},1000);
}

document.getElementById('todayDate').textContent=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date());
document.getElementById('intensity').addEventListener('input',event=>document.getElementById('intensityValue').textContent=event.target.value);
document.getElementById('journalText').addEventListener('input',event=>document.getElementById('charCount').textContent=`${event.target.value.length} / 600`);
document.getElementById('saveEntry').addEventListener('click',saveEntry);
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>switchView(button.dataset.view)));
document.querySelectorAll('.care-item,.care-library-card [data-care]').forEach(button=>button.addEventListener('click',()=>showCare(button.dataset.care)));
document.querySelectorAll('.prompt-chips button').forEach(button=>button.addEventListener('click',()=>{const field=document.getElementById('journalText');field.value+=`${field.value?'\n':''}${button.textContent} `;field.focus();field.dispatchEvent(new Event('input'));}));
document.getElementById('closeDialog').addEventListener('click',()=>{clearInterval(timerInterval);document.getElementById('careDialog').close();});
document.getElementById('closeSupport').addEventListener('click',()=>document.getElementById('supportDialog').close());
document.getElementById('closeSupportButton').addEventListener('click',()=>document.getElementById('supportDialog').close());
document.querySelectorAll('#supportLink,#supportLink2').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();document.getElementById('supportDialog').showModal();}));
moodOptions();render();
