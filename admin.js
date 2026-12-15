const SUPABASE_URL="https://ldscmkbdlwatzsmoqqzt.supabase.co";
const KEY="sb_publishable_OCMerXxYRGmCnAIJGvoXiw_hIfeMuNT";
const db=window.dramasDb || window.supabase.createClient(SUPABASE_URL,KEY,{auth:{storageKey:"dramasafrica-admin-auth",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
const $=id=>document.getElementById(id);
function renderSubscriptionCards(plans){
 const target=$("subscriptionRows");
 if(!target)return;
 if(!plans||!plans.length){target.innerHTML='<p class="subscription-empty">Aucune formule active.</p>';return;}
 const value=(v,unit="")=>v==null?"Illimité":String(v)+(unit||"");
 target.innerHTML=plans.map(p=>{
  const slug=String(p.name||"").toLowerCase();
  const planClass=["free","standard","premium","vip"].includes(slug)?slug:"standard";
  const price=Number(p.price_fcfa||0)===0?"Gratuit":Number(p.price_fcfa).toLocaleString("fr-FR")+" FCFA";
  const period=Number(p.price_fcfa||0)===0?"":"<small>/ mois</small>";
  const dramas=p.dramas_per_month==null?"Illimités":p.dramas_per_month+(p.dramas_limit_period==="total"?" au total":"/mois");
  const items=[
   ["Dramas",dramas],
   ["Épisodes par jour",value(p.episodes_per_day)],
   ["Copies de textes par jour",value(p.texts_copy_per_day)],
   ["Images téléchargées par jour",value(p.images_download_per_day)],
   ["Accès aux contenus premium",p.premium_access?"Oui":"Non"],
   ["Publicités",p.ads_enabled?"Oui":"Non"]
  ];
  return '<article class="subscription-plan '+planClass+'"><div class="subscription-topbar" aria-hidden="true"></div><p class="subscription-plan-name">'+escapeHtml(p.name)+'</p><p class="subscription-price">'+price+period+'</p><h3 class="subscription-section-title">Limites et accès</h3><ul class="subscription-limits">'+items.map(([label,val])=>'<li><span class="subscription-check" aria-hidden="true">✓</span><span class="subscription-label">'+label+'</span><strong class="subscription-value">'+escapeHtml(val)+'</strong></li>').join("")+'</ul><button type="button" class="subscription-action" data-plan-button="'+escapeHtml(p.name)+'">'+(planClass==="free"?"Formule gratuite":"Passer au "+escapeHtml(p.name))+'</button><p class="subscription-feedback" aria-live="polite"></p></article>';
 }).join("");
}


const subscriptionRows=document.getElementById("subscriptionRows");
if(subscriptionRows)subscriptionRows.addEventListener("click",event=>{
 const button=event.target.closest("[data-plan-button]");
 if(!button)return;
 const card=button.closest(".subscription-plan");
 const feedback=card&&card.querySelector(".subscription-feedback");
 if(feedback)feedback.textContent="La souscription sera bientôt disponible. Aucun paiement ni changement de formule n’est effectué.";
});
async function loadSubscriptionPlans(){
 const target=$("subscriptionRows");
 if(!target)return;
 target.innerHTML='<p class="subscription-loading">Chargement des formules…</p>';
 try{
  const {data,error}=await db.from("subscription_plans").select("*").eq("active",true).order("sort_order");
  if(error)throw error;
  renderSubscriptionCards(data||[]);
 }catch(error){
  console.error("Chargement des formules:",error);
  target.innerHTML='<p class="subscription-error">Impossible de charger les formules : '+escapeHtml(error.message||String(error))+'</p>';
 }
}
const nav=document.getElementById("nav"), title=document.getElementById("pageTitle"), sidebar=document.getElementById("sidebar");
const names={dashboard:"Vue d'ensemble",stories:"Scénarios",categories:"Catégories",media:"Images & médias",subscriptions:"Abonnement",users:"Utilisateurs",settings:"Paramètres"};
function renderDramaSummary(story){
 const target=$("view-stories");
 const cover=story.cover_url?'<img class="drama-summary-cover" src="'+escapeHtml(story.cover_url)+'" alt="Couverture de '+escapeHtml(story.title)+'">':'';
 target.innerHTML='<div class="drama-summary"><div class="drama-summary-media">'+cover+'</div><div class="drama-summary-copy"><h2>'+escapeHtml(story.title)+'</h2><p>'+escapeHtml(story.synopsis||"Aucun résumé ajouté pour le moment.")+'</p></div></div><section id="episodeManager" style="margin-top:28px"><h2 style="font-family:inherit;font-size:20px;margin:0 0 6px">Les 15 épisodes</h2><p style="margin:0 0 16px;color:#b8c7df">Ajoutez les épisodes un par un. Chaque épisode peut avoir sa couverture, son résumé et son scénario.</p><div id="episodeSlots" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px"></div></section>';
 renderEpisodeManager(story);
}
async async function renderEpisodeManager(story){
 const slots=$("episodeSlots");
 if(!slots)return;
 slots.innerHTML='<p>Chargement des épisodes…</p>';
 try{
  const {data,error}=await db.from("episodes").select("id,story_id,episode_number,title,synopsis,content,cover_url,duration_seconds").eq("story_id",story.id).order("episode_number");
  if(error)throw error;
  const episodes=data||[];
  slots.innerHTML=Array.from({length:15},(_,i)=>{
   const n=i+1,ep=episodes.find(x=>x.episode_number===n);
   const cover=ep?.cover_url?'<img src="'+escapeHtml(ep.cover_url)+'" alt="" style="width:54px;height:72px;object-fit:cover;border-radius:7px">':'<div style="width:54px;height:72px;border-radius:7px;background:#193765;display:grid;place-items:center;color:#9db5da;font-size:22px">＋</div>';
   return '<article style="background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;display:flex;gap:11px;align-items:center;min-width:0"><div>'+cover+'</div><div style="min-width:0;flex:1"><strong style="display:block;color:#fff">Épisode '+n+'</strong><span style="display:block;color:#b8c7df;font-size:13px;overflow-wrap:anywhere">'+(ep?escapeHtml(ep.title):'Pas encore ajouté')+'</span><button type="button" class="quiet" data-edit-episode="'+n+'" style="margin-top:8px">'+(ep?'Modifier':'＋ Ajouter')+'</button></div></article>';
  }).join("");
  slots.querySelectorAll("[data-edit-episode]").forEach(btn=>btn.addEventListener("click",()=>{
   const n=Number(btn.dataset.editEpisode),ep=episodes.find(x=>x.episode_number===n);
   openEpisodeEditor(story,n,ep);
  }));
 }catch(error){slots.innerHTML='<p style="color:#ffb5b5">Impossible de charger les épisodes : '+escapeHtml(error.message||String(error))+'</p>';}
}
function openEpisodeEditor(story,number,episode){
 const old=$("episodeEditor");if(old)old.remove();
 const panel=document.createElement("section");
 panel.id="episodeEditor";
 panel.style.cssText="margin-top:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:16px";
 panel.innerHTML='<h3 style="margin:0 0 14px;color:#fff">Épisode '+number+'</h3><form id="episodeEditForm" style="display:grid;gap:12px"><label style="display:grid;gap:6px;color:#dbe7fa">Titre de l’épisode<input id="episodeTitle" required maxlength="160" value="'+escapeHtml(episode?.title||'')+'" style="padding:12px;border-radius:8px;border:1px solid #7890b8;background:#fff;color:#17233c"></label><label style="display:grid;gap:6px;color:#dbe7fa">Petit résumé<textarea id="episodeSynopsis" required rows="2" style="padding:12px;border-radius:8px;border:1px solid #7890b8;background:#fff;color:#17233c">'+escapeHtml(episode?.synopsis||'')+'</textarea></label><label style="display:grid;gap:6px;color:#dbe7fa">Scénario complet<textarea id="episodeContent" required rows="8" placeholder="Écrivez ici le scénario de cet épisode…" style="padding:12px;border-radius:8px;border:1px solid #7890b8;background:#fff;color:#17233c">'+escapeHtml(episode?.content||'')+'</textarea></label><label style="display:grid;gap:6px;color:#dbe7fa">Couverture de l’épisode (facultatif)<input id="episodeCover" type="file" accept="image/*" style="padding:8px;background:#fff;color:#17233c;border-radius:8px"></label><div style="display:flex;gap:9px;flex-wrap:wrap"><button class="primary" type="submit">Enregistrer l’épisode</button><button class="quiet" type="button" id="cancelEpisodeEdit">Annuler</button></div><p id="episodeEditMessage" role="status" aria-live="polite"></p></form>';
 $("episodeManager").appendChild(panel);
 $("cancelEpisodeEdit").addEventListener("click",()=>panel.remove());
 $("episodeEditForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const form=e.currentTarget,button=form.querySelector('button[type="submit"]'),out=$("episodeEditMessage"),file=$("episodeCover").files?.[0];
  const titleValue=$("episodeTitle").value.trim(),synopsisValue=$("episodeSynopsis").value.trim(),contentValue=$("episodeContent").value.trim();
  if(!titleValue||!synopsisValue||!contentValue)return message(out,"Remplissez le titre, le résumé et le scénario.",true);
  if(file&&!file.type.startsWith("image/"))return message(out,"Choisissez un fichier image.",true);
  button.disabled=true;button.textContent="Enregistrement…";
  let path=null;
  try{
   let coverUrl=episode?.cover_url||null;
   if(file){
    path="episodes/"+story.id+"/episode-"+number+"-"+Date.now()+"-"+slugify(file.name);
    const {error:uploadError}=await db.storage.from("dramas-media").upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)throw uploadError;
    coverUrl=db.storage.from("dramas-media").getPublicUrl(path).data.publicUrl;
   }
   const payload={story_id:story.id,episode_number:number,title:titleValue,synopsis:synopsisValue,content:contentValue,cover_url:coverUrl,duration_seconds:120};
   let saved;
   if(episode){
    const {data,error}=await db.from("episodes").update(payload).eq("id",episode.id).select("id").single();
    if(error)throw error;saved=data;
   }else{
    const {data,error}=await db.from("episodes").insert(payload).select("id").single();
    if(error)throw error;saved=data;
   }
   if(file){
    const {data:oldMedia,error:lookupError}=await db.from("media_assets").select("id,file_path").eq("episode_id",saved.id).limit(1).maybeSingle();
    if(lookupError)throw lookupError;
    const mediaPayload={story_id:story.id,episode_id:saved.id,title:story.title+" — Épisode "+number,file_path:path,media_type:"image"};
    const mediaResult=oldMedia?await db.from("media_assets").update(mediaPayload).eq("id",oldMedia.id):await db.from("media_assets").insert(mediaPayload);
    if(mediaResult.error)throw mediaResult.error;
    if(oldMedia?.file_path&&oldMedia.file_path!==path)await db.storage.from("dramas-media").remove([oldMedia.file_path]);
   }
   message(out,"Épisode "+number+" enregistré.");
   await renderEpisodeManager(story);
   panel.remove();
   await loadData();
  }catch(error){
   if(path)await db.storage.from("dramas-media").remove([path]);
   message(out,"Erreur : "+(error.message||String(error)),true);
   button.disabled=false;button.textContent="Enregistrer l’épisode";
  }
 });
}

 const target=$("view-stories");
 const cover=story.cover_url?'<img class="drama-summary-cover" src="'+escapeHtml(story.cover_url)+'" alt="Couverture de '+escapeHtml(story.title)+'">':'';
 target.innerHTML='<div class="drama-summary"><div class="drama-summary-media">'+cover+'</div><div class="drama-summary-copy"><h2>'+escapeHtml(story.title)+'</h2><p>'+escapeHtml(story.synopsis||"Aucun résumé ajouté pour le moment.")+'</p></div></div>';
}
function renderStoriesWorkspace(){
 const target=$("view-stories");
 if(!target)return;
 target.innerHTML='<div class="view-head"><div><h2>Premier drama</h2><p>Modifiez le titre et le résumé. La couverture actuelle est conservée si vous ne choisissez pas une nouvelle image.</p></div></div><section class="panel form-panel"><form id="newDramaForm"><label>Nom du drama<input id="newDramaTitle" required value="La Reine des Cendres"></label><label>Résumé (facultatif)<textarea id="newDramaSynopsis" rows="3" placeholder="Résumé officiel du drama"></textarea></label><div id="currentDramaCover"></div><label>Remplacer la couverture (facultatif)<input id="newDramaCover" type="file" accept="image/*"></label><p class="form-hint">La couverture actuelle reste utilisée si aucun nouveau fichier n’est choisi.</p><button class="primary" type="submit">Enregistrer les modifications</button><p id="newDramaMessage" role="status" aria-live="polite"></p></form></section>';
 const form=$("newDramaForm"),slug=slugify("La Reine des Cendres");
 let existingStory=null;
 (async()=>{
  try{
   const {data,error}=await db.from("stories").select("id,title,slug,synopsis,cover_url").eq("slug",slug).maybeSingle();
   if(error)throw error;
   existingStory=data;
   if(data){renderDramaSummary(data);return;}
   $("currentDramaCover").innerHTML='<p class="form-hint">Aucune couverture enregistrée pour ce drama. Choisissez une couverture pour le créer.</p>';
  }catch(error){message($("newDramaMessage"),"Impossible de charger le drama : "+(error.message||String(error)),true);}
 })();
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const button=form.querySelector('button[type="submit"]'),out=$("newDramaMessage");
  const titleValue=$("newDramaTitle").value.trim(),file=$("newDramaCover").files?.[0];
  if(!titleValue)return message(out,"Saisissez le nom du drama.",true);
  if(file&&!file.type.startsWith("image/"))return message(out,"Choisissez un fichier image.",true);
  button.disabled=true;button.textContent="Enregistrement…";
  let path=null;
  try{
   const newSlug=slugify(titleValue);
   let coverUrl=existingStory?.cover_url||null;
   if(file){
    message(out,"Import de la nouvelle couverture…");
    path="covers/"+Date.now()+"-"+slugify(file.name);
    const {error:uploadError}=await db.storage.from("dramas-media").upload(path,file,{upsert:false,contentType:file.type});
    if(uploadError)throw uploadError;
    coverUrl=db.storage.from("dramas-media").getPublicUrl(path).data.publicUrl;
   }
   if(!existingStory&&!coverUrl)throw new Error("Choisissez une couverture pour créer le drama.");
   const payload={title:titleValue,slug:newSlug,synopsis:$("newDramaSynopsis").value.trim(),cover_url:coverUrl,status:"published"};
   let storyId;
   if(existingStory){
    const {error}=await db.from("stories").update(payload).eq("id",existingStory.id);
    if(error)throw error;
    storyId=existingStory.id;
   }else{
    const {data,error}=await db.from("stories").insert(payload).select("id").single();
    if(error)throw error;
    storyId=data.id;
   }
   if(file){
    const {data:oldMedia,error:mediaLookupError}=await db.from("media_assets").select("id,file_path").eq("story_id",storyId).is("episode_id",null).limit(1).maybeSingle();
    if(mediaLookupError)throw mediaLookupError;
    const mediaPayload={story_id:storyId,title:titleValue+" — couverture principale",file_path:path,media_type:"image"};
    const result=oldMedia?await db.from("media_assets").update(mediaPayload).eq("id",oldMedia.id):await db.from("media_assets").insert(mediaPayload);
    if(result.error)throw result.error;
    if(oldMedia?.file_path&&oldMedia.file_path!==path)await db.storage.from("dramas-media").remove([oldMedia.file_path]);
   }
   existingStory={...existingStory,...payload,id:storyId};
   renderDramaSummary(existingStory);
  }catch(error){
   if(path)await db.storage.from("dramas-media").remove([path]);
   message(out,"Échec de l’enregistrement : "+(error.message||String(error)),true);
   button.disabled=false;button.textContent="Enregistrer les modifications";
  }
 });
}
function show(name){document.querySelectorAll(".view").forEach(v=>{v.hidden=v.id!=="view-"+name;v.classList.toggle("active",v.id==="view-"+name)});document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));title.textContent=names[name]||names.dashboard;const status=document.getElementById("statusNotice"),footer=document.querySelector("footer");if(status)status.hidden=name==="stories";if(footer)footer.hidden=name==="stories";if(name==="stories")renderStoriesWorkspace();sidebar.classList.remove("open");window.scrollTo(0,0)}
nav.addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)show(b.dataset.view)});
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
document.getElementById("menu").addEventListener("click",()=>sidebar.classList.toggle("open"));
document.getElementById("year").textContent=new Date().getFullYear();
loadSubscriptionPlans();
const authPanel=document.getElementById("authPanel"), statusNotice=document.getElementById("statusNotice"), logoutBtn=document.getElementById("logoutBtn");
function message(el,text,isError=false){el.textContent=text;el.style.color=isError?"#a33":"#28734c"}
function setLocked(locked){
  document.querySelectorAll(".view").forEach(v=>{v.hidden=locked});
  authPanel.hidden=!locked; logoutBtn.hidden=locked;
  statusNotice.textContent=locked?"Connectez-vous avec un compte autorisé pour gérer les contenus.":"Connecté à la base DramasAfrica.";
}
async function loadData(){
 const [catsRes,storiesRes,epsRes,mediaRes,usersRes,plansRes]=await Promise.all([
  db.from("categories").select("*").order("sort_order"),
  db.from("stories").select("*, genre_category:categories!stories_category_id_fkey(name), origin_category:categories!stories_origin_category_id_fkey(name)").order("created_at",{ascending:false}),
  db.from("episodes").select("id,story_id,episode_number,title,cover_url,duration_seconds"),
  db.from("media_assets").select("*").order("created_at",{ascending:false}),
  db.from("admin_profiles").select("user_id,display_name,created_at").order("created_at"),
  db.from("subscription_plans").select("*").order("sort_order")
 ]);
 const plans=plansRes.data||[];
 if(plansRes.error){$("subscriptionRows").innerHTML='<p class="subscription-error">Erreur de chargement : '+escapeHtml(plansRes.error.message)+'</p>';}else{renderSubscriptionCards(plans);}

 if(plansRes.error)console.error("DramasAfrica subscription plans:",plansRes.error);
 for(const r of [catsRes,storiesRes,epsRes,mediaRes,usersRes])if(r.error)throw r.error;
 const cats=catsRes.data||[],stories=storiesRes.data||[],eps=epsRes.data||[],media=mediaRes.data||[];
 $("categoryRows").innerHTML=cats.map(c=>'<tr><td>'+escapeHtml(c.name)+'</td><td>'+(c.category_type==="origin"?"Origine":"Genre")+'</td><td>'+escapeHtml(c.slug)+'</td><td>'+escapeHtml(c.description||"—")+'</td><td><button class="quiet" data-edit-category="'+c.id+'">Modifier</button> <button class="quiet" data-delete-category="'+c.id+'">Supprimer</button></td></tr>').join("")||'<tr><td colspan="5">Aucune catégorie.</td></tr>';
 $("mediaStory").innerHTML='<option value="">Choisir un drama</option>'+stories.map(x=>'<option value="'+x.id+'">'+escapeHtml(x.title)+'</option>').join("");
 $("mediaEpisode").innerHTML='<option value="">Choisir un épisode</option>'+eps.map(x=>{const st=stories.find(y=>y.id===x.story_id);return '<option value="'+x.id+'" data-story="'+x.story_id+'">'+escapeHtml(st?.title||"Drama")+' — Épisode '+x.episode_number+' : '+escapeHtml(x.title)+'</option>'}).join("");
 const rows=stories.map(x=>'<tr><td>'+escapeHtml(x.title)+'</td><td>'+escapeHtml(x.genre_category?.name||"—")+'</td><td>'+eps.filter(e=>e.story_id===x.id).length+'</td><td><i class="status">'+escapeHtml(x.status)+'</i></td></tr>').join("")||'<tr><td colspan="4">Aucun scénario enregistré.</td></tr>';
 $("dashboardRows").innerHTML=rows;
 const stats=document.querySelectorAll(".stats article strong");
 if(stats[0])stats[0].textContent=String(stories.filter(x=>x.status==="published").length).padStart(2,"0");
 if(stats[1])stats[1].textContent=String(cats.length).padStart(2,"0");
 if(stats[2])stats[2].textContent=String(eps.length).padStart(2,"0");
 if(stats[3])stats[3].textContent=String(usersRes.data.length).padStart(2,"0");
 $("userRows").innerHTML=(usersRes.data||[]).map(x=>'<tr><td>'+escapeHtml(x.display_name||"Administrateur")+'</td><td>'+escapeHtml(x.user_id)+'</td><td>'+new Date(x.created_at).toLocaleDateString("fr-FR")+'</td></tr>').join("")||'<tr><td colspan="3">Aucun profil administrateur.</td></tr>';
 $("mediaGrid").innerHTML=media.map(x=>{const url=db.storage.from("dramas-media").getPublicUrl(x.file_path).data.publicUrl;return '<article class="tile"><img src="'+escapeHtml(url)+'" alt="'+escapeHtml(x.title)+'" style="width:100%;height:180px;object-fit:cover;border-radius:9px"><h3>'+escapeHtml(x.title)+'</h3><p>'+escapeHtml(x.media_type)+'</p><button class="quiet" data-delete-media="'+x.id+'" data-path="'+escapeHtml(x.file_path)+'">Supprimer</button></article>'}).join("")||'<div class="empty"><div>▧</div><h3>Aucun média importé</h3><p>Importez votre première affiche ou image.</p></div>';
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function fillProfile(user){
 const meta=user?.user_metadata||{};
 $("profileName").value=meta.full_name||meta.name||"";
 $("profileEmail").value=user?.email||"";
 $("profilePhone").value=meta.phone||"";
 $("profileLanguage").value=meta.preferred_language||"fr";
 const label=meta.full_name||meta.name||"Administrateur";
 const profile=document.querySelector(".profile");
 if(profile){profile.querySelector("b").textContent=label;profile.querySelector("small").textContent=user?.email||"DramasAfrica";profile.querySelector(".avatar").textContent=(label.trim()[0]||"A").toUpperCase()}
}
$("profileForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const button=$("saveProfile"),out=$("settingsMessage");
 button.disabled=true;button.textContent="Enregistrement…";
 try{
  const {data:{user},error:whoError}=await db.auth.getUser();
  if(whoError)throw whoError;
  const email=$("profileEmail").value.trim();
  const metadata={...(user.user_metadata||{}),full_name:$("profileName").value.trim(),phone:$("profilePhone").value.trim(),preferred_language:$("profileLanguage").value};
  const updates={data:metadata};
  if(email!==user.email)updates.email=email;
  const {data,error}=await db.auth.updateUser(updates);
  if(error)throw error;
  fillProfile(data.user||user);
  message(out,email!==user.email?"Profil enregistré. Vérifiez votre boîte e-mail pour confirmer la nouvelle adresse.":"Profil enregistré avec succès.");
 }catch(error){message(out,"Impossible d'enregistrer : "+error.message,true)}
 finally{button.disabled=false;button.textContent="Enregistrer les modifications"}
});
async function activate(session){
 if(!session){setLocked(true);return}
 const role=session.user?.app_metadata?.role;
 if(role!=="admin"){
  await db.auth.signOut();
  setLocked(true);
  message(document.getElementById("authMessage"),"Ce compte n'a pas les droits administrateur DramasAfrica.",true);
  return;
 }
 setLocked(false);
 fillProfile(session.user);
 show("dashboard");
 message(document.getElementById("authMessage"),"Connexion réussie. Bienvenue dans DramasAfrica.");
 try{await loadData()}catch(e){statusNotice.textContent="Erreur de chargement : "+e.message+" (vérifiez l'accès Data API)."}
}
document.getElementById("loginForm").addEventListener("submit",async e=>{
 e.preventDefault();
 const form=e.currentTarget;
 const btn=form.querySelector('button[type="submit"]');
 const out=document.getElementById("authMessage");
 const email=document.getElementById("loginEmail").value.trim();
 const password=document.getElementById("loginPassword").value;
 btn.disabled=true;
 btn.textContent="Connexion…";
 message(out,"Connexion à Supabase en cours…");
 try {
  if(!email || !password) throw new Error("Saisissez votre adresse e-mail et votre mot de passe.");
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  let response;
  try {
   response=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{
    method:"POST",
    headers:{"apikey":KEY,"Content-Type":"application/json"},
    body:JSON.stringify({email,password}),
    signal:controller.signal
   });
  } catch(networkError) {
   if(networkError.name==="AbortError") throw new Error("Le serveur de connexion ne répond pas après 15 secondes. Vérifiez la connexion réseau ou le service Auth Supabase.");
   throw new Error("Connexion réseau impossible : "+networkError.message);
  } finally { clearTimeout(timeout); }
  const payload=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(payload.msg||payload.message||payload.error_description||payload.error||("Erreur HTTP "+response.status));
  if(!payload.access_token||!payload.refresh_token) throw new Error("Supabase a répondu sans jeton de session.");
  message(out,"Identifiants acceptés. Ouverture de votre espace…");
  const {data,error}=await db.auth.setSession({access_token:payload.access_token,refresh_token:payload.refresh_token});
  if(error) throw error;
  if(!data.session) throw new Error("La session n'a pas pu être enregistrée sur cet appareil.");
  await activate(data.session);
 } catch(error) {
  console.error("DramasAfrica login:",error);
  message(out,"Échec de connexion : "+(error && error.message ? error.message : String(error)),true);
 } finally {
  btn.disabled=false;
  btn.textContent="Se connecter";
 }
});
logoutBtn.addEventListener("click",async()=>{await db.auth.signOut();setLocked(true)});
function slugify(v){return String(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
$("newCategory").addEventListener("click",()=>{$("categoryForm").reset();$("categoryId").value="";$("categoryFormTitle").textContent="Nouvelle catégorie";$("categoryFormPanel").hidden=false});
$("cancelCategory").addEventListener("click",()=>$("categoryFormPanel").hidden=true);
$("categoryRows").addEventListener("click",async e=>{const edit=e.target.closest("[data-edit-category]"),del=e.target.closest("[data-delete-category]");if(edit){const {data,error}=await db.from("categories").select("*").eq("id",edit.dataset.editCategory).single();if(error)return message($("categoryMessage"),error.message,true);$("categoryId").value=data.id;$("categoryName").value=data.name;$("categoryType").value=data.category_type||"genre";$("categoryDescription").value=data.description||"";$("categoryOrder").value=data.sort_order;$("categoryFormPanel").hidden=false;$("categoryFormTitle").textContent="Modifier la catégorie"}if(del&&confirm("Supprimer cette catégorie ?")){const {error}=await db.from("categories").delete().eq("id",del.dataset.deleteCategory);if(error)alert(error.message);else await loadData()}});
$("categoryForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("categoryId").value,name=$("categoryName").value.trim(),data={name,slug:slugify(name),category_type:$("categoryType").value,description:$("categoryDescription").value.trim(),sort_order:Number($("categoryOrder").value)||0};const q=id?db.from("categories").update(data).eq("id",id):db.from("categories").insert(data);const {error}=await q;if(error)return message($("categoryMessage"),error.message,true);$("categoryFormPanel").hidden=true;await loadData()});
$("mediaStory").addEventListener("change",()=>{const sid=$("mediaStory").value;Array.from($("mediaEpisode").options).forEach(o=>{if(o.value)o.hidden=o.dataset.story!==sid});$("mediaEpisode").value=""});
$("mediaForm").addEventListener("submit",async e=>{e.preventDefault();const files=Array.from($("mediaFile").files||[]),sid=$("mediaStory").value,eid=$("mediaEpisode").value;if(!files.length||!sid||!eid)return message($("mediaMessage"),"Choisissez un drama, un épisode et au moins une image.",true);if(files.length>15)return message($("mediaMessage"),"Maximum 15 images par épisode.",true);message($("mediaMessage"),"Import de "+files.length+" image(s)…");const {data:ep,error:epErr}=await db.from("episodes").select("cover_url").eq("id",eid).single();if(epErr)return message($("mediaMessage"),epErr.message,true);const rows=[];for(let i=0;i<files.length;i++){const file=files[i];if(!file.type.startsWith("image/"))return message($("mediaMessage"),"Seules les images sont acceptées.",true);const path=Date.now()+"-"+i+"-"+slugify(file.name);const {error:up}=await db.storage.from("dramas-media").upload(path,file,{upsert:false,contentType:file.type});if(up)return message($("mediaMessage"),up.message,true);rows.push({title:file.name,file_path:path,media_type:"image",story_id:sid,episode_id:eid})}const {error}=await db.from("media_assets").insert(rows);if(error)return message($("mediaMessage"),error.message,true);if(!ep.cover_url&&rows.length){const cover=db.storage.from("dramas-media").getPublicUrl(rows[0].file_path).data.publicUrl;await db.from("episodes").update({cover_url:cover}).eq("id",eid)}e.currentTarget.reset();message($("mediaMessage"),files.length+" image(s) importée(s).");await loadData()});
$("mediaGrid").addEventListener("click",async e=>{const b=e.target.closest("[data-delete-media]");if(!b||!confirm("Supprimer ce média ?"))return;const {error}=await db.from("media_assets").delete().eq("id",b.dataset.deleteMedia);if(error)return alert(error.message);await db.storage.from("dramas-media").remove([b.dataset.path]);await loadData()});
const refreshDataButton=$("refreshData");
if(refreshDataButton)refreshDataButton.addEventListener("click",async()=>{try{await loadData();message($("settingsMessage"),"Données actualisées.")}catch(e){message($("settingsMessage"),e.message,true)}});

window.addEventListener("dramas:authenticated",event=>activate(event.detail));
db.auth.getSession().then(({data,error})=>{if(error){setLocked(true);message(document.getElementById("authMessage"),error.message,true)}else activate(data.session)});
db.auth.onAuthStateChange((_event,session)=>{if(!session)setLocked(true)});
