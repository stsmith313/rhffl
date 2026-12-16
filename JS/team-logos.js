// Shared local RHFL team-logo map.
// Resolve by historical team name first, then any owner/member ID.
// ESPN team IDs change between seasons and must never be used as a global logo key.
(function (window) {
  "use strict";

  const FALLBACK_LOGO = "Logos/trophy.svg";

  function normalizeTeamName(name) {
    return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  // Team-name aliases collected from every cached league season (2019–2026).
  // Name matching comes before owner matching because a member can co-manage
  // or inherit a team whose franchise name/logo is different from their own.
  const NAME_LOGOS = Object.freeze({
    "theheartbreakkids": "Logos/ridge.png",

    "keepmericagreat": "Logos/kevin.png",
    "teammerica": "Logos/kevin.png",

    "teamlexiandjojo": "Logos/josiah.png",
    "teamswayzecrazy": "Logos/josiah.png",
    "theterminators": "Logos/josiah.png",

    "bigpotato": "Logos/scott.png",
    "moustachesevilempire": "Logos/scott.png",

    "swansonsarmy": "Logos/chandler.png",
    "straightedgesociety": "Logos/chandler.png",
    "thecerebralassassins": "Logos/chandler.png",

    "themoneyteam": "Logos/garrett.png",
    "thespencycle": "Logos/spencer.png",
    "thelongbombers": "Logos/sam.png",

    "ittybittysmitty": "Logos/jenna.png",
    "ittybittysmitties": "Logos/jenna.png",

    "rettspapa": "Logos/chris.png",
    "rettlukespapa": "Logos/chris.png",
    "papaof3": "Logos/chris.png",
    "teambeard": "Logos/chris.png",

    "happyhour": "Logos/krista.png",
    "kristamichaelkandm": "Logos/krista.png",
    "goldengoose": "Logos/gabi.png",

    "killertrav": "Logos/travis.png",

    "allendeepinthehamptons": "Logos/joey.png",
    "allenwentdeepinthehamptons": "Logos/joey.png",

    "teamskully": "Logos/skully.png",
    "cputeam2": "Logos/skully.png",
    "floridacreeper": "Logos/hayden.png",

    "teamhenderson": "Logos/jason.png",
    "whambamthankyoucam": "Logos/cam.png",
    "2016champsfischer": "Logos/jay.png",
    "comebackkids": "Logos/jay.png"
  });

  // ESPN owner/member IDs are a secondary signal. Iterate all owners because
  // co-manager order has changed in some historical seasons.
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
    "{B7AC758B-B40E-4098-AC75-8BB40EA09853}": "Logos/jay.png",
    "{559D3229-09B1-4469-BCF9-F9D75E403DA5}": "Logos/jenna.png",
    "{B61EACF9-C994-4384-9EAC-F9C994638459}": "Logos/travis.png",
    "{601FE234-310E-46D4-B589-625AAB8AE06D}": "Logos/scott.png"
  });

  window.RHFL_TEAM_LOGOS = NAME_LOGOS;

  window.getRHFLTeamLogo = function (team) {
    // A numeric ESPN team ID is season-specific and cannot identify a franchise.
    // All callers should pass the full team object from the cached season data.
    if (!team || typeof team !== "object") return FALLBACK_LOGO;

    const rawName = String(team.name || team.location || "").trim();

    // Two historical teams shared the Henderson name; preserve the period distinction.
    if (rawName === "Team Henderson.") return "Logos/heather.png";
    if (rawName === "Team Henderson") return "Logos/jason.png";

    const byName = NAME_LOGOS[normalizeTeamName(rawName)];
    if (byName) return byName;

    const owners = Array.isArray(team.owners) ? team.owners : [];
    for (const owner of owners) {
      const byOwner = OWNER_LOGOS[String(owner).toUpperCase()];
      if (byOwner) return byOwner;
    }

    return FALLBACK_LOGO;
  };
})(window);
