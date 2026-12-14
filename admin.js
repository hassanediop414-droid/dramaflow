const URL="https://ldscmkbdlwatzsmoqqzt.supabase.co";
const KEY="sb_publishable_OCMerXxYRGmCnAIJGvoXiw_hIfeMuNT";
const db=window.supabase.createClient(URL,KEY);
const nav=document.getElementById("nav"), title=document.getElementById("pageTitle"), sidebar=document.getElementById("sidebar");
const names={dashboard:"Vue d'ensemble",stories:"Scénarios",categories:"Catégories",media:"Bibliothèque média",users:"Utilisateurs",settings:"Paramètres"};
function show(name){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===name));title.textContent=names[name]||names.dashboard;sidebar.classList.remove("open");window.scrollTo(0,0)}
nav.addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)show(b.dataset.view)});
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
document.getElementById("menu").addEventListener("click",()=>sidebar.classList.toggle("open"));
document.getElementById("newStory").addEventListener("click",()=>document.getElementById("storyForm").hidden=false);
document.getElementById("closeForm").addEventListener("click",()=>document.getElementById("storyForm").hidden=true);
document.getElementById("year").textContent=new Date().getFullYear();
const authPanel=document.getElementById("authPanel"), statusNotice=document.getElementById("statusNotice"), logoutBtn=document.getElementById("logoutBtn");
function message(el,text,isError=false){el.textContent=text;el.style.color=isError?"#a33":"#28734c"}
function setLocked(locked){
  document.querySelectorAll(".view").forEach(v=>{v.hidden=locked});
  authPanel.hidden=!locked; logoutBtn.hidden=locked;
  statusNotice.textContent=locked?"Connectez-vous avec un compte autorisé pour gérer les contenus.":"Connecté à la base DramasAfrica.";
}
async function loadData(){
 const [catsRes,storiesRes,epsRes]=await Promise.all([
  db.from("categories").select("*").order("sort_order"),
  db.from("stories").select("*, categories(name)").order("created_at",{ascending:false}),
  db.from("episodes").select("id")
 ]);
 if(catsRes.error) throw catsRes.error;
 if(storiesRes.error) throw storiesRes.error;
 if(epsRes.error) throw epsRes.error;
 const cats=catsRes.data||[], stories=storiesRes.data||[];
 const catSelect=document.getElementById("storyCategory");
 catSelect.innerHTML=cats.map(c=>'<option value="'+c.id+'">'+escapeHtml(c.name)+'</option>').join("");
 const rows=stories.map(s=>'<tr><td>'+escapeHtml(s.title)+'</td><td>'+escapeHtml(s.categories?.name||"—")+'</td><td>—</td><td><i class="status">'+escapeHtml(s.status)+'</i></td></tr>').join("")||'<tr><td colspan="4">Aucun scénario enregistré.</td></tr>';
 document.getElementById("dashboardRows").innerHTML=rows;
 document.getElementById("storyRows").innerHTML=stories.map(s=>'<tr><td>'+escapeHtml(s.title)+'</td><td>'+escapeHtml(s.categories?.name||"—")+'</td><td>Voir épisodes</td><td><i class="status">'+escapeHtml(s.status)+'</i></td></tr>').join("")||'<tr><td colspan="4">Aucun scénario.</td></tr>';
 const stats=document.querySelectorAll(".stats article strong");
 if(stats[0])stats[0].textContent=String(stories.filter(s=>s.status==="published").length).padStart(2,"0");
 if(stats[1])stats[1].textContent=String(cats.length).padStart(2,"0");
 if(stats[2])stats[2].textContent=String(epsRes.data.length).padStart(2,"0");
 if(stats[3])stats[3].textContent="1";
}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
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
   response=await fetch(URL+"/auth/v1/token?grant_type=password",{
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
document.getElementById("storyCreateForm").addEventListener("submit",async e=>{
 e.preventDefault();const out=document.getElementById("storyMessage");
 const title=document.getElementById("storyTitle").value.trim();
 const category_id=document.getElementById("storyCategory").value;
 const synopsis=document.getElementById("storySynopsis").value.trim();
 const slug=title.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const {error}=await db.from("stories").insert({title,slug,category_id,synopsis,status:"draft"});
 if(error){message(out,error.message,true);return}
 message(out,"Scénario enregistré dans Supabase.");
 e.currentTarget.reset();document.getElementById("storyForm").hidden=true;await loadData();
});
window.addEventListener("dramas:authenticated",event=>activate(event.detail));
db.auth.getSession().then(({data,error})=>{if(error){setLocked(true);message(document.getElementById("authMessage"),error.message,true)}else activate(data.session)});
db.auth.onAuthStateChange((_event,session)=>{if(!session)setLocked(true)});
