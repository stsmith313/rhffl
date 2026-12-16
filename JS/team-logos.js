// Shared local RHFL team-logo map.
// Prefer persistent ESPN owner IDs and historical team names because ESPN team IDs
// are not guaranteed to remain the same between seasons.
(function (window) {
  "use strict";

  const TEAM_ID_LOGOS = Object.freeze({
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

  // ESPN owner/member IDs persist across team-ID changes in the league.
  // Use the primary owner ID only: some ESPN teams list co-managers as additional owners.
  const OWNER_LOGOS = Object.freeze({
    "{DB2C45EF-F80D-4C68-A40E-127DBC82D0B3}": "Logos/ridge.png",
    "{AAE5BD45-6989-446D-A5BD-456989C46D92}": "Logos/kevin.png",
    "{2BCE28C4-5197-445B-8BDB-B6BC2608FAF1}": "Logos/josiah.png",
    "{7E183E0B-0397-48E4-B6BC-D49966D49813}": "Logos/scott.png",
    "{5D6B4F4A-40A7-4E27-89A7-DAE7A30D7C89}": "Logos/chandler.png",
    "{F16E37EC-E714-45F1-AE37-ECE714B5F18E}": "Logos/chandler.png",
    "{60D5C1F2-DC7F-4159-95C1-F2DC7F3159F2}": "Logos/garrett.png",
    "{711415AC-6F65-4D7D-9415-AC6F65FD7DF3}": "Logos/spencer.png",
    "{2B12E665-A98B-42B9-92E6-65A98BD2B95D}": "Logos/chris.png",
    "{CCF90ECC-D9F4-45A5-9214-E0F94EECEFC9}": "Logos/krista.png",
    "{3DEE35F6-60DB-473B-BD72-6AA4D70775E4}": "Logos/gabi.png",
    "{AB7270A6-5651-40D8-ADF1-865A76C19447}": "Logos/sam.png",
    "{69D32236-09C6-41A6-B91F-329A4B7CA37A}": "Logos/joey.png",
    "{FA7CC1B1-E0D3-4DEC-885A-E515EA0ED9E5}": "Logos/skully.png",
    "{435B5CE6-AC9E-4136-AF5B-E968D038DD6D}": "Logos/hayden.png",
    "{D2883BF3-E866-4C3D-93D9-11812B765B3B}": "Logos/jason.png",
    "{E7B6494D-51D5-4464-BCE6-083BFA728569}": "Logos/heather.png",
    "{9D13FAB9-00EF-4D7F-93FA-B900EF4D7F3A}": "Logos/heather.png",
    "{88D70BD4-A121-4561-970B-D4A1216561EF}": "Logos/krista.png",
    "{B7AC758B-B40E-4098-AC75-8BB40EA09853}": "Logos/jay.png"
  });

  // Name-based aliases cover franchise name changes and older owner-account changes.
  function normalizeTeamName(name) {
    return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  const NAME_LOGOS = Object.freeze({
    "theheartbreakkids": "Logos/ridge.png",
    "teammerica": "Logos/kevin.png",
    "teamswayzecrazy": "Logos/josiah.png",
    "theterminators": "Logos/josiah.png",
    "moustachesevilempire": "Logos/scott.png",
    "thecerebralassassins": "Logos/chandler.png",
    "thelongbombers": "Logos/sam.png",
    "themoneyteam": "Logos/garrett.png",
    "thespencycle": "Logos/spencer.png",
    "ittybittysmitties": "Logos/jenna.png",
    "ittybittysmitty": "Logos/jenna.png",
    "rettlukespapa": "Logos/chris.png",
    "papaof3": "Logos/chris.png",
    "happyhour": "Logos/krista.png",
    "killertrav": "Logos/travis.png",
    "goldengoose": "Logos/gabi.png",
    "allendeepinthehamptons": "Logos/joey.png",
    "allenwentdeepinthehamptons": "Logos/joey.png",
    "teamskully": "Logos/skully.png",
    "floridacreeper": "Logos/hayden.png",
    "teamhenderson": "Logos/jason.png",
    "teamhendersondot": "Logos/heather.png",
    "whambamthankyoucam": "Logos/cam.png",
    "kristamichaelkandm": "Logos/krista.png",
    "2016champsfischer": "Logos/jay.png",
    "comebackkids": "Logos/jay.png"
  });

  const FALLBACK_LOGO = "Logos/trophy.svg";

  window.RHFL_TEAM_LOGOS = TEAM_ID_LOGOS;
  window.getRHFLTeamLogo = function (teamOrId) {
    // Backwards compatible with older pages passing a numeric ESPN team ID.
    if (teamOrId == null || typeof teamOrId !== "object") {
      return TEAM_ID_LOGOS[Number(teamOrId)] || FALLBACK_LOGO;
    }

    const team = teamOrId;
    const owners = Array.isArray(team.owners) ? team.owners : [];
    if (owners.length) {
      const byOwner = OWNER_LOGOS[String(owners[0]).toUpperCase()];
      if (byOwner) return byOwner;
    }

    const byName = NAME_LOGOS[normalizeTeamName(team.name || team.location)];
    if (byName) return byName;

    return FALLBACK_LOGO;
  };
})(window);
