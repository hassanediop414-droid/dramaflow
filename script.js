const SUPABASE_URL = "https://ldscmkbdlwatzsmoqqzt.supabase.co";
const SUPABASE_KEY = "sb_publishable_OCMerXxYRGmCnAIJGvoXiw_hIfeMuNT";
const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

const $ = (id) => document.getElementById(id);
const grid = $("dramaGrid");
const search = $("searchInput");
const empty = $("emptyState");
let stories = [];
let episodeCounts = {};

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderStories() {
  const query = (search.value || "").trim().toLocaleLowerCase();
  const filtered = stories.filter((story) => story.title.toLocaleLowerCase().includes(query));
  grid.innerHTML = filtered.map((story) => {
    const episodeCount = episodeCounts[story.id] || 0;
    return '<a class="drama-card dynamic-drama" href="fiche.html?id=' + encodeURIComponent(story.id) + '">' +
      '<div class="dynamic-cover" style="' + (story.cover_url ? 'background-image:url(&quot;' + safe(story.cover_url) + '&quot;)' : '') + '">' +
        '<span>DRAMASAFRICA</span></div>' +
      '<div class="drama-info"><div><span class="tag">MINI-SÉRIE</span><span class="duration">' + episodeCount + ' épisodes · 2 min</span></div>' +
      '<h3>' + safe(story.title) + '</h3><p>' + safe(story.synopsis || "Découvrez les épisodes de ce drama.") + '</p>' +
      '<span class="outline-btn">Voir les épisodes <span>→</span></span></div></a>';
  }).join("");
  empty.hidden = filtered.length > 0;
  empty.textContent = query ? "Aucun drama trouvé." : "Aucun drama n'est encore publié.";
  if (!filtered.length && stories.length === 0) {
    grid.innerHTML = '<p class="loading-state">Aucun drama publié pour le moment.</p>';
  }
}

function limitLabel(value) {
  return value === null || value === undefined ? "Illimité" : String(value);
}

function renderPlans(plans) {
  const target = $("subscriptionPlans");
  if (!target) return;
  target.innerHTML = (plans || []).map((plan) => {
    const price = Number(plan.price_fcfa).toLocaleString("fr-FR") + " FCFA" +
      (plan.billing_period === "free" ? "" : " / mois");
    const lines = [
      limitLabel(plan.dramas_per_month) + " drama(s) " + (plan.dramas_limit_period === "total" ? "accessibles au total" : "consultables / mois"),
      limitLabel(plan.episodes_per_day) + " épisode(s) / jour",
      limitLabel(plan.texts_copy_per_day) + " texte(s) copiable(s) / jour",
      limitLabel(plan.images_download_per_day) + " image(s) téléchargeable(s) / jour",
      plan.premium_access ? "Accès aux scénarios premium" : "Scénarios gratuits uniquement",
      plan.ads_enabled ? "Avec publicités" : "Sans publicité",
      plan.priority_access ? "Accès prioritaire aux nouveautés" : null
    ].filter(Boolean);
    const classes = "pricing-card" +
      (plan.id === "premium" ? " featured-plan" : "") +
      (plan.id === "vip" ? " vip-plan" : "");
    return '<article class="' + classes + '"><span class="plan-name">' + safe(plan.name) +
      '</span><strong class="plan-price">' + safe(price) + '</strong><ul>' +
      lines.map((line) => "<li>" + safe(line) + "</li>").join("") +
      "</ul></article>";
  }).join("") || "<p>Aucune formule disponible pour le moment.</p>";
}

async function init() {
  try {
    const [plansResult, storiesResult, episodesResult] = await Promise.all([
      db.from("subscription_plans").select("*").eq("active", true).order("sort_order"),
      db.from("stories").select("id,title,slug,synopsis,cover_url,status,created_at")
        .eq("status", "published").order("created_at", { ascending: false }),
      db.from("episodes").select("story_id")
    ]);
    if (plansResult.error) throw plansResult.error;
    if (storiesResult.error) throw storiesResult.error;
    if (episodesResult.error) throw episodesResult.error;
    renderPlans(plansResult.data || []);
    stories = storiesResult.data || [];
    episodeCounts = (episodesResult.data || []).reduce((counts, episode) => {
      counts[episode.story_id] = (counts[episode.story_id] || 0) + 1;
      return counts;
    }, {});
    renderStories();
  } catch (error) {
    grid.innerHTML = '<p class="loading-state">Le catalogue est momentanément indisponible.</p>';
    console.error(error);
  }
}

search.addEventListener("input", renderStories);
$("year").textContent = new Date().getFullYear();
document.querySelector(".menu-toggle")?.addEventListener("click", () =>
  document.querySelector(".topbar").classList.toggle("menu-open")
);
document.querySelectorAll(".desktop-nav a").forEach((anchor) => {
  anchor.addEventListener("click", () => document.querySelector(".topbar").classList.remove("menu-open"));
});
const language = $("language");
language?.addEventListener("change", () => {
  if (language.value !== "fr") {
    alert("Cette langue sera disponible dans une prochaine version.");
    language.value = "fr";
  }
});
init();
