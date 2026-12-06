(() => {
  const cfg = window.KRITI_CONFIG || {};
  const ready = !!(window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY);
  const db = ready ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY) : null;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  let currentUser = null, mediaItems = [], heroItems = [], heroIndex = 0, heroTimer = null;
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const status = (id, msg, bad=false) => { const el=$(id); if(el){el.textContent=msg;el.style.color=bad?'#c0392b':'#18865b';} };

  $('#year').textContent = new Date().getFullYear();
  $('#menuToggle').addEventListener('click',()=>$('#mainNav').classList.toggle('open'));
  $$('#mainNav a').forEach(a=>a.addEventListener('click',()=>$('#mainNav').classList.remove('open')));
  $('#adminOpen').addEventListener('click',openAdmin);
  $('#adminClose').addEventListener('click',()=>$('#adminModal').classList.add('hidden'));
  $('#adminModal').addEventListener('click',e=>{if(e.target===$('#adminModal'))$('#adminModal').classList.add('hidden')});

  async function loadPublicContent(){
    if(!db) return;
    const [{data:content},{data:media}] = await Promise.all([
      db.from('site_content').select('key,value'),
      db.from('site_media').select('*').order('created_at',{ascending:false})
    ]);
    (content||[]).forEach(row=>{
      const v=row.value||'';
      if(row.key==='site_name') $('#siteName').textContent=v;
      if(row.key==='hero_title') $('#heroTitle').textContent=v;
      if(row.key==='hero_description') $('#heroDescription').textContent=v;
      if(row.key==='about_title') $('#aboutTitle').textContent=v;
      if(row.key==='about_text') $('#aboutText').textContent=v;
      if(row.key==='services_text' && v) $('.services .section-lead').textContent=v;
    });
    mediaItems=media||[];
    const logo=mediaItems.find(m=>m.type==='logo');
    if(logo) $('#brandLogo').innerHTML=`<img src="${esc(logo.public_url)}" alt="KRITI logo">`;
    const about=mediaItems.find(m=>m.type==='about');
    if(about) $('#aboutImage').innerHTML=mediaMarkup(about,false);
    heroItems=mediaItems.filter(m=>m.type==='hero').reverse();
    renderHero();
    renderGallery();
    const wa=mediaItems.find(m=>m.type==='whatsapp');
    if(wa) $$('.floating-whatsapp').forEach(el=>el.innerHTML=mediaMarkup(wa,true));
  }
  function mediaMarkup(m,iconOnly=false){
    const url=esc(m.public_url||'');
    if((m.mime_type||'').startsWith('video/')) return `<video ${iconOnly?'':'controls'} playsinline ${iconOnly?'':'autoplay muted loop'} src="${url}"></video>`;
    return `<img src="${url}" alt="${esc(m.title||'KRITI printing work')}" loading="lazy">`;
  }
  function renderHero(){
    const dots=$('#heroDots');
    if(!heroItems.length){dots.innerHTML='';return;}
    const item=heroItems[heroIndex%heroItems.length];
    const bg=(item.mime_type||'').startsWith('image/')?`url("${item.public_url}")`:'';
    if(bg) $('.hero').style.backgroundImage=`linear-gradient(90deg,#101d36eF,#101d36a8 60%,#101d3640),url("${item.public_url}")`;
    dots.innerHTML=heroItems.map((_,i)=>`<button aria-label="Slide ${i+1}" class="${i===heroIndex?'active':''}" data-slide="${i}"></button>`).join('');
    dots.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{heroIndex=Number(b.dataset.slide);renderHero();}));
    clearInterval(heroTimer);
    if(heroItems.length>1) heroTimer=setInterval(()=>{heroIndex=(heroIndex+1)%heroItems.length;renderHero();},6000);
  }
  function renderGallery(){
    const items=mediaItems.filter(m=>['gallery','service'].includes(m.type));
    $('#galleryGrid').innerHTML=items.length?items.map(m=>`<div class="gallery-item ${m.orientation==='portrait'?'portrait':''}">${mediaMarkup(m)}${m.title?`<div class="gallery-caption">${esc(m.title)}</div>`:''}</div>`).join(''):'<div class="gallery-empty">Gallery images and videos will appear here.</div>';
  }
  $('#feedbackForm').addEventListener('submit',async e=>{
    e.preventDefault(); if(!db){status('#feedbackStatus','Supabase is not configured. Please check config.js.',true);return;}
    const f=new FormData(e.currentTarget), payload={name:f.get('name').trim(),phone:f.get('phone').trim(),email:f.get('email').trim()||null,message:f.get('message').trim()};
    const {error}=await db.from('feedback').insert(payload);
    if(error){status('#feedbackStatus',error.message,true);return;}
    e.currentTarget.reset();status('#feedbackStatus','Thank you! Your feedback has been submitted.');
  });

  function openAdmin(){
    $('#adminModal').classList.remove('hidden');
    if(!db){$('#loginStatus').textContent='Supabase configuration is missing. Update config.js.';return;}
    db.auth.getSession().then(({data})=>{if(data.session) verifyAdmin(data.session.user);});
  }
  $('#loginForm').addEventListener('submit',async e=>{
    e.preventDefault(); const f=new FormData(e.currentTarget);
    status('#loginStatus','Signing in…');
    const {data,error}=await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});
    if(error){status('#loginStatus',error.message,true);return;}
    await verifyAdmin(data.user);
  });
  async function verifyAdmin(user){
    const {data,error}=await db.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle();
    if(error||!data){await db.auth.signOut();status('#loginStatus','This account is not authorised as a website administrator.',true);return;}
    currentUser=user;$('#loginView').classList.add('hidden');$('#dashboardView').classList.remove('hidden');
    await Promise.all([loadAdminContent(),loadAdminMedia(),loadFeedback()]);
  }
  $('#logoutBtn').addEventListener('click',async()=>{await db.auth.signOut();currentUser=null;$('#dashboardView').classList.add('hidden');$('#loginView').classList.remove('hidden');});
  $$('.admin-tabs button').forEach(b=>b.addEventListener('click',()=>{
    $$('.admin-tabs button').forEach(x=>x.classList.toggle('active',x===b));
    $$('.admin-tab').forEach(x=>x.classList.toggle('hidden',x.id!==b.dataset.tab));
  }));
  async function loadAdminContent(){
    const {data}=await db.from('site_content').select('key,value');
    const form=$('#contentForm');
    (data||[]).forEach(r=>{if(form.elements[r.key])form.elements[r.key].value=r.value||'';});
  }
  $('#contentForm').addEventListener('submit',async e=>{
    e.preventDefault();const f=new FormData(e.currentTarget);
    const rows=['site_name','hero_title','hero_description','about_title','about_text','services_text'].map(key=>({key,value:String(f.get(key)||'').trim()}));
    const {error}=await db.from('site_content').upsert(rows,{onConflict:'key'});
    if(error){status('#contentStatus',error.message,true);return;}
    status('#contentStatus','Website content saved.');await loadPublicContent();
  });
  $('#uploadForm').addEventListener('submit',async e=>{
    e.preventDefault();const f=new FormData(e.currentTarget), file=f.get('file');
    if(!file||!file.size){status('#uploadStatus','Please choose an image or video.',true);return;}
    if(file.size>50*1024*1024){status('#uploadStatus','File exceeds the 50 MB upload limit.',true);return;}
    status('#uploadStatus','Uploading…');
    const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
    const path=`${currentUser.id}/${Date.now()}-${safeName}`;
    const {error:upErr}=await db.storage.from(cfg.STORAGE_BUCKET).upload(path,file,{upsert:false,contentType:file.type});
    if(upErr){status('#uploadStatus',upErr.message,true);return;}
    const {data:urlData}=db.storage.from(cfg.STORAGE_BUCKET).getPublicUrl(path);
    const {error}=await db.from('site_media').insert({type:f.get('type'),title:String(f.get('title')||'').trim(),orientation:f.get('orientation'),storage_path:path,public_url:urlData.publicUrl,mime_type:file.type});
    if(error){await db.storage.from(cfg.STORAGE_BUCKET).remove([path]);status('#uploadStatus',error.message,true);return;}
    e.currentTarget.reset();status('#uploadStatus','Media uploaded successfully.');await loadAdminMedia();await loadPublicContent();
  });
  async function loadAdminMedia(){
    const {data,error}=await db.from('site_media').select('*').order('created_at',{ascending:false});
    if(error){$('#adminMediaList').textContent=error.message;return;}
    mediaItems=data||[];
    $('#adminMediaList').innerHTML=mediaItems.map(m=>`<div class="admin-media">${mediaMarkup(m)}<strong>${esc(m.type)}${m.title?' · '+esc(m.title):''}</strong><br><button data-delete="${m.id}" data-path="${esc(m.storage_path)}">Delete</button></div>`).join('')||'<p>No uploaded media yet.</p>';
    $$('#adminMediaList [data-delete]').forEach(b=>b.addEventListener('click',()=>deleteMedia(b.dataset.delete,b.dataset.path)));
  }
  async function deleteMedia(id,path){
    if(!confirm('Delete this media item?'))return;
    const {error}=await db.from('site_media').delete().eq('id',id);
    if(error){alert(error.message);return;}
    await db.storage.from(cfg.STORAGE_BUCKET).remove([path]);await loadAdminMedia();await loadPublicContent();
  }
  async function loadFeedback(){
    const {data,error}=await db.from('feedback').select('*').order('created_at',{ascending:false}).limit(100);
    if(error){$('#adminFeedbackList').textContent=error.message;return;}
    $('#adminFeedbackList').innerHTML=(data||[]).map(x=>`<div class="feedback-entry"><strong>${esc(x.name)} · ${esc(x.phone)}</strong><small>${esc(x.email||'No email')} · ${new Date(x.created_at).toLocaleString()}</small><p>${esc(x.message)}</p></div>`).join('')||'<p>No feedback received yet.</p>';
  }
  if(db){
    db.auth.onAuthStateChange((_event,session)=>{if(!session&&currentUser){currentUser=null;$('#dashboardView').classList.add('hidden');$('#loginView').classList.remove('hidden');}});
    loadPublicContent().catch(console.error);
  } else {
    console.warn('Supabase is not configured. Public static content will still display.');
  }
})();