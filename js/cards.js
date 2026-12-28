const PHOTOS = ["mem_02_warm_smile","mem_03_playful","mem_05_cat_walk","mem_06_kitten_hug","mem_07_superman","mem_14_bear_hood","mem_19_tinsel_smile","mem_cafe_2027"];
const BEST = "nurcan_cards_best";

export function initCards(onToggle) {
  const d = document.createElement("dialog");
  d.className = "cards";
  d.innerHTML = `<header><h2>Xatirə kartları</h2><button data-a="close" type="button">Bağla</button></header>
    <p class="cards-stats" aria-live="polite"></p><div class="cards-grid"></div>
    <div class="cards-win" hidden><h3>Bütün cütləri tapdın!</h3><p></p></div>
    <button data-a="restart" type="button">Yenidən başla</button>`;
  document.body.appendChild(d);
  const $ = (s) => d.querySelector(s);
  let open, lock, found, tries, score, sec, running, wait;

  const stats = () => ($(".cards-stats").textContent = `Xal: ${score}   Vaxt: ${sec} san   Cəhd: ${tries}`);
  setInterval(() => { if (running && !document.hidden) { sec++; stats(); } }, 1000);

  function restart() {
    clearTimeout(wait);
    open = []; lock = false; found = tries = score = sec = 0; running = false;
    const deck = [...PHOTOS, ...PHOTOS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    $(".cards-grid").replaceChildren(...deck.map((name, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "card"; b.dataset.id = name;
      b.setAttribute("aria-label", `Kart ${i + 1}`);
      b.innerHTML = `<span class="back">N</span><img src="assets/photos/${name}.jpg" alt="" loading="lazy">`;
      b.onclick = () => flip(b);
      return b;
    }));
    $(".cards-win").hidden = true;
    stats();
  }

  function flip(card) {
    if (lock || card.classList.contains("up")) return;
    running = true;
    card.classList.add("up");
    open.push(card);
    if (open.length < 2) return;
    tries++;
    const [a, b] = open;
    if (a.dataset.id === b.dataset.id) {
      a.classList.add("done"); b.classList.add("done");
      score += 100; open = [];
      if (++found === PHOTOS.length) win();
    } else {
      score = Math.max(0, score - 10); lock = true;
      wait = setTimeout(() => { a.classList.remove("up"); b.classList.remove("up"); open = []; lock = false; }, 900);
    }
    stats();
  }

  function win() {
    running = false;
    let best = 0;
    try { best = Number(localStorage.getItem(BEST)) || 0; localStorage.setItem(BEST, Math.max(best, score)); } catch (_) {}
    $(".cards-win p").textContent = `${score} xal, ${sec} saniyə, ${tries} cəhd. Ən yaxşı nəticə: ${Math.max(best, score)}.`;
    $(".cards-win").hidden = false;
    $(".cards-win").scrollIntoView({ block: "nearest" });
  }

  $('[data-a="restart"]').onclick = restart;
  $('[data-a="close"]').onclick = () => d.close();
  d.addEventListener("close", () => { running = false; clearTimeout(wait); onToggle(false); });
  return () => { restart(); d.showModal(); onToggle(true); };
}
