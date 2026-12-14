const categoryButtons = document.querySelectorAll("[data-category]");
const filterButtons = document.querySelectorAll("[data-filter]");
const cards = [...document.querySelectorAll(".drama-card")];
const searchInput = document.getElementById("searchInput");
const emptyState = document.getElementById("emptyState");
let activeFilter = "tout";

function updateCatalog() {
  const query = (searchInput.value || "").trim().toLocaleLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchesCategory = activeFilter === "tout" || card.dataset.category === activeFilter;
    const matchesSearch = card.dataset.title.toLocaleLowerCase().includes(query);
    card.hidden = !(matchesCategory && matchesSearch);
    if (!card.hidden) visible++;
  });
  emptyState.hidden = visible !== 0;
}
function setFilter(category) {
  activeFilter = category;
  filterButtons.forEach(button => button.classList.toggle("active", button.dataset.filter === category));
  updateCatalog();
  document.getElementById("dramas").scrollIntoView({ behavior: "smooth", block: "start" });
}
categoryButtons.forEach(button => button.addEventListener("click", () => setFilter(button.dataset.category)));
filterButtons.forEach(button => button.addEventListener("click", () => setFilter(button.dataset.filter)));
searchInput.addEventListener("input", updateCatalog);

const dialog = document.getElementById("previewDialog");
const dialogTitle = document.getElementById("dialogTitle");
let currentSummary = "";
const summaries = {
  "Les voix du fleuve": "Une jeune journaliste revient dans sa ville natale et découvre une histoire oubliée.",
  "Le prix des promesses": "Deux familles rivales doivent faire face à un secret qui bouleverse leur avenir.",
  "L'heure des choix": "À la croisée de leurs ambitions, trois amis voient leurs liens mis à l'épreuve."
};
document.querySelectorAll(".preview-btn").forEach(button => button.addEventListener("click", () => {
  const title = button.dataset.title;
  dialogTitle.textContent = title;
  currentSummary = summaries[title] || "";
  if (typeof dialog.showModal === "function") dialog.showModal();
  else alert(title + "\n\n" + currentSummary);
}));
document.getElementById("dialogClose").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
document.getElementById("copyConcept").addEventListener("click", async () => {
  const text = dialogTitle.textContent + "\n\n" + currentSummary;
  const button = document.getElementById("copyConcept");
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Résumé copié ✓";
  } catch {
    button.textContent = "Copie non disponible";
  }
  setTimeout(() => button.textContent = "Copier le résumé", 1800);
});
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click", () => document.querySelector(".topbar").classList.toggle("menu-open"));
document.querySelectorAll(".desktop-nav a").forEach(link => link.addEventListener("click", () => document.querySelector(".topbar").classList.remove("menu-open")));

const languageSelect = document.getElementById("language");
languageSelect.addEventListener("change", () => {
  if (languageSelect.value !== "fr") {
    alert("La traduction " + languageSelect.options[languageSelect.selectedIndex].text + " sera activée lors de la prochaine étape.");
    languageSelect.value = "fr";
  }
});