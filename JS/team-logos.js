// Shared local RHFL team-logo map.
// All logos are served by GitHub Pages from the repository's Logos folder.
// ESPN is used for league data only; logo image URLs never come from ESPN.
(function (window) {
  "use strict";

  const TEAM_LOGOS = Object.freeze({
    1: "Logos/ridge.png",
    3: "Logos/kevin.png",
    4: "Logos/josiah.png",
    5: "Logos/scott.png",
    10: "Logos/chandler.png",
    12: "Logos/garrett.png",
    13: "Logos/spencer.png",
    15: "Logos/chris.png",
    16: "Logos/krista.png",
    18: "Logos/gabi.png",
    19: "Logos/sam.png",
    20: "Logos/joey.png"
  });

  const FALLBACK_LOGO = "Logos/trophy.svg";

  window.RHFL_TEAM_LOGOS = TEAM_LOGOS;
  window.getRHFLTeamLogo = function (teamId) {
    return TEAM_LOGOS[Number(teamId)] || FALLBACK_LOGO;
  };
})(window);
