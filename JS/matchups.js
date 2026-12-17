const LEAGUE_ID = "467985";
const SEASON_ID = 2026;
const REFRESH_INTERVAL = 15 * 60 * 1000; // Refresh the local snapshot every 15 minutes

let currentWeek = 15; // <-- Force starting week here

// --- Fetch and render matchups ---
async function fetchMatchups(leagueId, seasonId, week) {
  const container = document.getElementById("matchups");
  container.classList.add("fade-out");

  try {
    const data = await getRHFLSeasonData(seasonId);
    const matchups = data.schedule.filter((m) => m.matchupPeriodId === week);
    const teams = data.teams;

    await new Promise((resolve) => setTimeout(resolve, 30)); // fade delay

    // Update week label
    const weekLabelEl = document.getElementById("week-label");
    if (weekLabelEl) weekLabelEl.innerText = `Week ${week}`;

    // Clear old matchups
    container.innerHTML = "";

    // Build matchup cards (ESPN represents first-round byes with away: null).
    matchups.forEach((matchup) => {
      const home = matchup.home;
      const away = matchup.away;
      const isBye = !!home && !away;

      const homeTeam = home ? teams.find((t) => t.id === home.teamId) : null;
      const awayTeam = away ? teams.find((t) => t.id === away.teamId) : null;

      const homeName = homeTeam?.name || (home ? "Unnamed" : "TBD");
      const awayName = awayTeam?.name || (away ? "Unnamed" : "BYE");

      const homeRec = homeTeam
        ? `${homeTeam.record?.overall?.wins ?? 0}-${homeTeam.record?.overall?.losses ?? 0}`
        : "";
      const awayRec = awayTeam
        ? `${awayTeam.record?.overall?.wins ?? 0}-${awayTeam.record?.overall?.losses ?? 0}`
        : "";

      const homeScore = home
        ? Number(home.rosterForCurrentScoringPeriod?.appliedStatTotal ?? home.totalPoints ?? 0).toFixed(2)
        : "—";
      const awayScore = away
        ? Number(away.rosterForCurrentScoringPeriod?.appliedStatTotal ?? away.totalPoints ?? 0).toFixed(2)
        : "—";

      const homeLogo = homeTeam ? getRHFLTeamLogo(homeTeam) : "";
      const awayLogo = awayTeam ? getRHFLTeamLogo(awayTeam) : "";

      let homeClass = "tie";
      let awayClass = "tie";
      const hasScores = !isBye && homeScore !== "0.00" || (!isBye && awayScore !== "0.00");
      if (hasScores && +homeScore > +awayScore) {
        homeClass = "winner";
        awayClass = "loser";
      } else if (hasScores && +homeScore < +awayScore) {
        homeClass = "loser";
        awayClass = "winner";
      }

      const matchupEl = document.createElement("div");
      matchupEl.className = "matchup fade-up" + (isBye ? " matchup-bye" : "");

      if (isBye) {
        matchupEl.innerHTML = `
          <div class="team ${homeClass}">
            <img class="team-logo" src="${homeLogo}" alt="${homeName}" />
            <div>
              <div class="team-name">${homeName}</div>
              <div class="record">${homeRec}</div>
            </div>
          </div>
          <div class="score bye-score">FIRST-ROUND<br>BYE</div>
        `;
      } else {
        matchupEl.innerHTML = `
          <div class="team ${awayClass}">
            <img class="team-logo" src="${awayLogo}" alt="${awayName}" />
            <div>
              <div class="team-name">${awayName}</div>
              <div class="record">${awayRec}</div>
            </div>
          </div>
          <div class="score">
            ${awayScore} <br>vs<br> ${homeScore} <br>
          </div>
          <div class="team ${homeClass}">
            <img class="team-logo" src="${homeLogo}" alt="${homeName}" />
            <div>
              <div class="team-name">${homeName}</div>
              <div class="record">${homeRec}</div>
            </div>
          </div>
        `;
      }
      container.appendChild(matchupEl);
    });

    container.classList.remove("fade-out");
    container.classList.add("fade-in");
    setTimeout(() => container.classList.remove("fade-in"), 300);
  } catch (err) {
    console.error("Error fetching matchups:", err);
    container.innerText = "Error loading matchups.";
    container.classList.remove("fade-out");
  }
}

// --- Load matchups for current week ---
async function loadMatchups() {
  await fetchMatchups(LEAGUE_ID, SEASON_ID, currentWeek);
}

// --- Change week via arrows ---
async function changeWeek(delta) {
  currentWeek += delta;
  if (currentWeek < 1) currentWeek = 1;
  if (currentWeek > 17) currentWeek = 17;
  await loadMatchups();
}

// --- Initialize ---
document.addEventListener("DOMContentLoaded", async () => {
  await loadMatchups();                 // Load forced week
  setInterval(loadMatchups, REFRESH_INTERVAL); // Auto-refresh

  document.getElementById("prev-week").addEventListener("click", () => changeWeek(-1));
  document.getElementById("next-week").addEventListener("click", () => changeWeek(1));
});
