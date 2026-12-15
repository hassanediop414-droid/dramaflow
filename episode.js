const URL="https://ldscmkbdlwatzsmoqqzt.supabase.co";
const KEY="sb_publishable_OCMerXxYRGmCnAIJGvoXiw_hIfeMuNT";
const db=window.supabaseClient||(await import("https://esm.sh/@supabase/supabase-js@2")).createClient(URL,KEY);
const $=id=>document.getElementById(id);
const id=new URLSearchParams(location.search).get("id");
let images=[],index=0,playing=false,elapsed=0,interval=null;
function safeText(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function publicUrl(path){return db.storage.from("dramas-media").getPublicUrl(path).data.publicUrl}
function render(){
 if(!images.length){$("frame").hidden=true;$("empty").hidden=false;return}
 $("frame").hidden=false;$("empty").hidden=true;
 $("frame").src=publicUrl(images[index].file_path);
 $("counter").textContent=(index+1)+" / "+images.length+" images";
 $("progress").style.width=((index+1)/Math.max(images.length,1)*100)+"%";
 document.querySelectorAll(".gallery button").forEach((b,i)=>b.classList.toggle("active",i===index));
}
function stop(){playing=false;clearInterval(interval);interval=null;$("play").textContent="▶ Lire le diaporama"}
function step(){if(!images.length)return;index=(index+1)%images.length;elapsed+=8;const left=Math.max(0,120-elapsed);$("timer").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");render();if(elapsed>=120)stop()}
$("previous").onclick=()=>{if(!images.length)return;stop();index=(index-1+images.length)%images.length;render()};
$("next").onclick=()=>{if(!images.length)return;stop();index=(index+1)%images.length;render()};
$("play").onclick=()=>{if(playing){stop();return}if(!images.length)return;playing=true;$("play").textContent="Ⅱ Pause";if(elapsed>=120)elapsed=0;interval=setInterval(step,8000)};
async function init(){
 if(!id){$("episodeTitle").textContent="Épisode introuvable";return}
 const {data:ep,error}=await db.from("episodes").select("id,title,synopsis,content,episode_number,duration_seconds,story_id,stories(title)").eq("id",id).single();
 if(error||!ep){$("episodeTitle").textContent="Épisode introuvable";return}
 const story=Array.isArray(ep.stories)?ep.stories[0]:ep.stories;
 $("storyName").textContent=story?.title||"DRAMASAFRICA";
 $("episodeTitle").textContent="Épisode "+ep.episode_number+" — "+ep.title;
 $("duration").textContent="2 minutes";
 $("backStory").href="fiche.html?id="+ep.story_id;
 const body=String(ep.content||"").replace(/\\n/g,"\n").replace(/\n/g,"\n");
 $("episodeText").hidden=false;
 $("episodeText").innerHTML="<h2>Lecture de l’épisode</h2>"+(ep.synopsis?"<div class='synopsis'><strong>Résumé</strong><br>"+safeText(ep.synopsis)+"</div>":"")+"<div>"+safeText(body)+"</div>";
 const {data,error:mediaError}=await db.from("media_assets").select("id,file_path,title,created_at").eq("episode_id",id).eq("media_type","image").order("created_at");
 images=mediaError?[]:(data||[]);
 $("gallery").innerHTML=images.map((im,i)=>'<button type="button" aria-label="Afficher image '+(i+1)+'"><img src="'+safeText(publicUrl(im.file_path))+'" alt="'+safeText(im.title||("Image "+(i+1)))+'"></button>').join("");
 $("gallery").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{stop();index=i;render()});
 if(!images.length){$("empty").textContent="Le scénario est lisible ci-dessus. Les images de cet épisode ne sont pas encore ajoutées.";$("counter").textContent="Aucune image importée"}
 render();
}
init();