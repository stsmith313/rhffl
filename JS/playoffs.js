(() => {
  const LEAGUE_ID = "467985";
  const DEFAULT_SEASON = 2026;
  const LOGOS = {
    1:"ridge.png",3:"kevin.png",4:"josiah.png",5:"scott.png",10:"chandler.png",
    12:"garrett.png",13:"spencer.png",16:"krista.png",18:"gabi.png",20:"joey.png",
    19:"sam.png",15:"chris.png"
  };
  const $ = (id) => document.getElementById(id);
  const seasonSelect = $("playoff-season");
  const bracketRoot = $("playoff-bracket");
  const status = $("playoff-status");
  const tierTabs = $("playoff-tiers");
  let activeTier = "WINNERS_BRACKET";
  let cached = null;

  function tierName(value) {
    if (value === 0 || value === "0") return "WINNERS_BRACKET";
    if (value === 1 || value === "1") return "LOSERS_BRACKET";
    const v = String(value || "").toUpperCase();
    if (v === "NONE" || !v) return null;
    if (v.includes("CONSOLATION") || v.includes("LOSER")) return "LOSERS_BRACKET";
    if (v.includes("WINNER")) return "WINNERS_BRACKET";
    return null;
  }

  function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  function teamById(id) {
    return cached.teams.find(t => t.id === id) || null;
  }

  function teamLogo(team) {
    return team ? "Logos/" + (LOGOS[team.id] || "default.png") : "Logos/default.png";
  }

  function getWinner(match) {
    const winner = String(match.winner || "").toUpperCase();
    if (winner === "HOME") return "home";
    if (winner === "AWAY") return "away";
    if (winner === "TIE") return "tie";
    if (winner === "BYE") return "home";
    if (winner === "UNDECIDED") return null;
    const home = match.home?.totalPoints;
    const away = match.away?.totalPoints;
    if (home == null || away == null || (Number(home) === 0 && Number(away) === 0)) return null;
    if (Number(home) > Number(away)) return "home";
    if (Number(away) > Number(home)) return "away";
    return "tie";
  }

  function score(value) {
    return value == null ? "—" : Number(value).toFixed(2);
  }

  function matchupCard(match) {
    const home = teamById(match.home?.teamId);
    const away = teamById(match.away?.teamId);
    const winner = getWinner(match);
    const isBye = !!home && !away;
    const side = (team, sideName) => {
      const selected = winner === sideName;
      const eliminated = winner && winner !== sideName && winner !== "tie";
      return `
        <div class="pb-team ${selected ? "is-winner" : ""} ${eliminated ? "is-loser" : ""}">
          <img src="${teamLogo(team)}" alt="" onerror="this.src='Logos/default.png'">
          <span class="pb-team-name">${team ? safeText(team.name || team.location || ("Team " + team.id)) : "TBD"}</span>
          <strong>${team ? score(match[sideName]?.totalPoints) : "—"}</strong>
        </div>`;
    };
    const period = match.matchupPeriodId;
    return `
      <article class="pb-game">
        <div class="pb-game-meta"><span>WEEK ${period}</span><span>${winner === "tie" ? "TIE" : winner ? "FINAL" : isBye ? "BYE" : "UPCOMING"}</span></div>
        ${side(home, "home")}
        ${isBye ? '<div class="pb-bye-note">Advances with a first-round bye</div>' : side(away, "away")}
      </article>`;
  }

  function renderTierTabs(tiers) {
    tierTabs.innerHTML = "";
    const options = [
      {id:"WINNERS_BRACKET",label:"Championship Bracket"},
      {id:"LOSERS_BRACKET",label:"Consolation Bracket"}
    ].filter(t => tiers.has(t.id));
    if (!options.length) {
      tierTabs.hidden = true;
      return;
    }
    tierTabs.hidden = options.length < 2;
    options.forEach(option => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pb-tab" + (activeTier === option.id ? " active" : "");
      button.textContent = option.label;
      button.addEventListener("click", () => {
        activeTier = option.id;
        renderBracket();
      });
      tierTabs.appendChild(button);
    });
    if (!tiers.has(activeTier)) activeTier = options[0].id;
  }

  function renderBracket() {
    if (!cached) return;
    const {schedule, regularSeasonWeeks} = cached;
    let playoffGames = schedule.filter(m => {
      const tier = tierName(m.playoffTierType);
      return tier === activeTier && Number(m.matchupPeriodId) > regularSeasonWeeks;
    });
    if (!playoffGames.length) {
      bracketRoot.innerHTML = '<div class="pb-empty">No matchups are available in this bracket yet.</div>';
      return;
    }

    const periods = [...new Set(playoffGames.map(m => Number(m.matchupPeriodId)))].sort((a,b) => a-b);
    bracketRoot.innerHTML = periods.map((period, index) => {
      const games = playoffGames.filter(m => Number(m.matchupPeriodId) === period);
      const title = periods.length === 1 ? "Playoffs" :
        (periods.length === 2 ? ["Semifinals","Championship"][index] :
        (index === 0 ? "First Round" : index === periods.length - 1 ? "Championship" : "Round " + (index + 1)));
      return `
        <section class="pb-round">
          <h3>${title}</h3>
          <div class="pb-round-games">${games.map(matchupCard).join("")}</div>
        </section>`;
    }).join("");
  }

  async function loadSeason(year) {
    status.textContent = "Loading ESPN playoff data…";
    bracketRoot.innerHTML = "";
    const url = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${year}/segments/0/leagues/${LEAGUE_ID}?view=mMatchupScore&view=mTeam&view=mSettings`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("ESPN returned HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data.schedule) || !Array.isArray(data.teams)) throw new Error("ESPN did not return schedule/team data. Check that the league is public.");
      const regularSeasonWeeks = Number(data.settings?.scheduleSettings?.matchupPeriodCount || 0);
      const schedule = data.schedule;
      const tiers = new Set(schedule.filter(m => Number(m.matchupPeriodId) > regularSeasonWeeks).map(m => tierName(m.playoffTierType)).filter(Boolean));
      if (!tiers.size) {
        status.textContent = "ESPN data loaded, but no playoff matchups were found for " + year + ".";
        bracketRoot.innerHTML = '<div class="pb-empty">The ESPN schedule does not contain playoff matchups for this season yet. The bracket will populate when ESPN publishes them.</div>';
        tierTabs.hidden = true;
        return;
      }
      cached = {teams:data.teams, schedule, regularSeasonWeeks};
      renderTierTabs(tiers);
      renderBracket();
      status.textContent = year + " season · " + data.teams.length + " teams · Updated from ESPN";
    } catch (error) {
      console.error("Playoff bracket error:", error);
      status.textContent = "Unable to load playoff data.";
      bracketRoot.innerHTML = '<div class="pb-empty">Could not retrieve the ESPN league schedule. If the league is private, ESPN may require authentication.</div>';
    }
  }

  seasonSelect.addEventListener("change", () => loadSeason(Number(seasonSelect.value)));
  $("playoff-refresh").addEventListener("click", () => loadSeason(Number(seasonSelect.value)));
  for (let year = DEFAULT_SEASON; year >= 2018; year--) {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    if (year === DEFAULT_SEASON) option.selected = true;
    seasonSelect.appendChild(option);
  }
  loadSeason(DEFAULT_SEASON);
  setInterval(() => loadSeason(Number(seasonSelect.value)), 120000);
})();