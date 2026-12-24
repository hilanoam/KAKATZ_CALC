let NCO_DATA = null;
let OFFICER_DATA = null;

const els = {
  activity: document.getElementById("activity"),
  profession: document.getElementById("profession"),
  incentiveGroup: document.getElementById("incentiveGroup"),
  s1_rank: document.getElementById("s1_rank"),
  s1_rating: document.getElementById("s1_rating"),
  s1_seniority: document.getElementById("s1_seniority"),
  s1_gamulA: document.getElementById("s1_gamulA"),
  s1_stations: document.getElementById("s1_stations"),

  s2_rank: document.getElementById("s2_rank"),
  s2_rating: document.getElementById("s2_rating"),
  s2_seniority: document.getElementById("s2_seniority"),
  s2_gamulA: document.getElementById("s2_gamulA"),

  s3_rank: document.getElementById("s3_rank"),
  s3_rating: document.getElementById("s3_rating"),
  s3_seniority: document.getElementById("s3_seniority"),
  s3_gamulA: document.getElementById("s3_gamulA"),

  s4_role: document.getElementById("s4_role"),
  s4_rating: document.getElementById("s4_rating"),
  s4_seniority: document.getElementById("s4_seniority"),
  s4_gamulA: document.getElementById("s4_gamulA"),
  s4_gamulB: document.getElementById("s4_gamulB"),
  s2_stations: document.getElementById("s2_stations"),
  s3_stations: document.getElementById("s3_stations"),
  s4_stations: document.getElementById("s4_stations"),
  s4_combatCommander: document.getElementById("s4_combatCommander"),
  calcBtn: document.getElementById("calcBtn"),
  resetBtn: document.getElementById("resetBtn"),
  pdfBtn: document.getElementById("pdfBtn"),
  results: document.getElementById("results")
};

const uniq = arr => [...new Set(
  arr.filter(v => v !== null && v !== undefined && String(v).trim() !== "")
     .map(v => String(v).trim())
)];

function same(a,b){ return String(a ?? "").trim() === String(b ?? "").trim(); }

function setOptions(selectEl, options, placeholder="בחרי") {
  if (!selectEl) return;
  const old = selectEl.value;
  selectEl.innerHTML = "";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = placeholder;
  ph.selected = true;
  selectEl.appendChild(ph);

  options.forEach(v => {
    const o = document.createElement("option");
    o.value = String(v);
    o.textContent = String(v);
    selectEl.appendChild(o);
  });

  if ([...selectEl.options].some(o => o.value === old)) selectEl.value = old;
}

function setSingleDisabled(selectEl, value) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  const o = document.createElement("option");
  o.value = value ?? "";
  o.textContent = value ?? "";
  selectEl.appendChild(o);
  selectEl.value = value ?? "";
  selectEl.disabled = true;
}

function money(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
  return Number(v).toLocaleString("he-IL", {minimumFractionDigits:0, maximumFractionDigits:0});
}

function emptyState() {
  return `
    <div class="empty-state">
      <div class="empty-icon"><i class="fa-solid fa-calculator"></i></div>
      <strong>התוצאה תופיע כאן</strong>
    </div>`;
}

function clearResults(){ if (els.results) els.results.innerHTML = emptyState(); }
function warn(msg){ if (els.results) els.results.innerHTML = `<div class="warn">${msg}</div>`; }

function currentNcoProfile() {
  const p = window.SALARY_DATA.professions.find(p => `${p.code} – ${p.name}` === els.profession.value.trim() || p.code === els.profession.value.trim());
  return p ? {...p, rows: NCO_DATA[`${p.group}|${els.activity.value}`] || []} : null;
}

function ncoRows() {
  return currentNcoProfile()?.rows || [];
}
function stage1Gamul() {
  return {
    a: !!els.s1_gamulA.checked,
    b: false
  };
}
function stage2Gamul() {
  return { a: !!els.s2_gamulA?.checked, b: false };
}
function stage3Gamul() {
  return { a: !!els.s3_gamulA?.checked, b: false };
}
function stage4Gamul() {
  return { a: !!els.s4_gamulA?.checked, b: !!els.s4_gamulB?.checked };
}

function rowsForGamul(rows, gamul) {
  return rows.filter(r => !!r.gamul_a === !!gamul.a && !!r.gamul_b === !!gamul.b);
}

function getNextRank(stage2Rank) {
  const rankOrder = [
    'רס"ל 0',
    'רס"ל 2',
    'רס"ר 0',
    'רס"ר 2',
    'רס"ר 4',
    'רס"ר 6',
    'רס"ר 8',
    'רס"מ 0',
    'רס"מ 3',
    'רס"מ 5',
    'רס"ב 0',
    'רס"ב 3',
    'רס"ב 5'
  ];

  // דרגות שבהן אין קידום אוטומטי
  if (
    stage2Rank === 'רס"מ 5' ||
    stage2Rank === 'רס"ב 5'
  ) {
    return stage2Rank;
  }

  const index = rankOrder.indexOf(stage2Rank);

  if (index === -1) return "";

  return rankOrder[index + 1] || stage2Rank;
}

function optionExists(selectEl, value){
  return !!selectEl && [...selectEl.options].some(o => o.value === String(value));
}

function enforceGamulRules() {

  // שלב 4 - גמול א' תמיד מסומן ולא ניתן לבטל
  if (els.s4_gamulA) {
    els.s4_gamulA.checked = true;
    els.s4_gamulA.disabled = true;
  }

  // גם בשלב 4, אם יש גמול ב' - גמול א' נשאר מסומן
  if (els.s4_gamulB?.checked) {
    els.s4_gamulA.checked = true;
  }
}

function fillProfile() {
  const p = currentNcoProfile();
  setSingleDisabled(els.incentiveGroup, p?.group || "");
  els.activity.disabled = !p;
  if (!p) els.activity.value = "";
  document.getElementById("profileStatus").textContent = p && !["5","6","7","8"].includes(p.group) ? "אין טבלת שכר נגדים לקבוצת התמריץ הזו." : (!p && els.profession.value ? "יש לבחור מקצוע מהרשימה או להזין מספר מקצוע תקין." : "");
  const rows = p?.rows || [];
    els.s1_rank.value = "";
  els.s1_rating.value = "";
  els.s1_seniority.value = "";

  refreshStage1();
  setOptions(els.s2_rank, uniq(rowsForGamul(rows, stage2Gamul()).map(r => r.rank)), "בחרי דרגה");
  setOptions(els.s2_rating, [], "בחרי דירוג");
  setOptions(els.s2_seniority, [], "בחרי ותק");

  setOptions(els.s3_rank, uniq(rowsForGamul(rows, stage2Gamul()).map(r => r.rank)), "בחרי דרגה");
  setOptions(els.s3_rating, [], "בחרי דירוג");
  setOptions(els.s3_seniority, [], "בחרי ותק");

  els.s4_role.value = "";
  setOptions(els.s4_rating, [], "בחרי דירוג");
  setOptions(els.s4_seniority, [], "בחרי ותק");
  els.s4_rating.disabled = true;
  els.s4_seniority.disabled = true;
}
function refreshStage1() {

  const rows = rowsForGamul(
    ncoRows(),
    stage1Gamul()
  );

  // דרגה
  setOptions(
    els.s1_rank,
    uniq(rows.map(r => r.rank)),
    "בחרי דרגה"
  );

  // דירוג
  const byRank = rows.filter(r =>
    same(r.rank, els.s1_rank.value)
  );

  setOptions(
    els.s1_rating,
    uniq(byRank.map(r => r.rating)),
    "בחרי דירוג"
  );

  // ותק
  const byRating = byRank.filter(r =>
    same(r.rating, els.s1_rating.value)
  );

  const sens = uniq(
    byRating.map(r => r.seniority)
  ).sort((a, b) => Number(a) - Number(b));

  setOptions(
    els.s1_seniority,
    sens,
    "בחרי ותק"
  );
}

function refreshStage2(preserve=true) {
  const rows = rowsForGamul(ncoRows(), stage2Gamul());
  const oldRank = els.s2_rank.value, oldRating = els.s2_rating.value, oldSen = els.s2_seniority.value;

  setOptions(els.s2_rank, uniq(rows.map(r => r.rank)), "בחרי דרגה");
  if (preserve && optionExists(els.s2_rank, oldRank)) els.s2_rank.value = oldRank;

  const byRank = rows.filter(r => same(r.rank, els.s2_rank.value));
  setOptions(els.s2_rating, uniq(byRank.map(r => r.rating)), "בחרי דירוג");
  if (preserve && optionExists(els.s2_rating, oldRating)) els.s2_rating.value = oldRating;

  const byRating = byRank.filter(r => same(r.rating, els.s2_rating.value));
  const sens = uniq(byRating.map(r => r.seniority)).sort((a,b)=>Number(a)-Number(b));
  setOptions(els.s2_seniority, sens, "בחרי ותק");
  if (preserve && optionExists(els.s2_seniority, oldSen)) els.s2_seniority.value = oldSen;
}

function refreshStage3(preserve = true) {
  const rows = rowsForGamul(ncoRows(), stage3Gamul());

  const oldRank = els.s3_rank.value;
  const oldRating = els.s3_rating.value;
  const oldSen = els.s3_seniority.value;

  // דרגה
  setOptions(
    els.s3_rank,
    uniq(rows.map(r => r.rank)),
    "בחרי דרגה"
  );

  if (preserve && optionExists(els.s3_rank, oldRank)) {
    els.s3_rank.value = oldRank;
  }

  // דירוג
  const byRank = rows.filter(r =>
    same(r.rank, els.s3_rank.value)
  );

  setOptions(
    els.s3_rating,
    uniq(byRank.map(r => r.rating)),
    "בחרי דירוג"
  );

  if (preserve && optionExists(els.s3_rating, oldRating)) {
    els.s3_rating.value = oldRating;
  }

  // ותק
  const byRating = byRank.filter(r =>
    same(r.rating, els.s3_rating.value)
  );

  const sens = uniq(
    byRating.map(r => r.seniority)
  ).sort((a, b) => Number(a) - Number(b));

  setOptions(
    els.s3_seniority,
    sens,
    "בחרי ותק"
  );

  if (preserve && optionExists(els.s3_seniority, oldSen)) {
    els.s3_seniority.value = oldSen;
  }
}

function syncStage2FromStage1(field) {

  // העתקת תוספת תחנות
  if (field === "stations") {
    els.s2_stations.checked =
      els.s1_stations.checked;

    syncStage3FromStage2("stations");
    return;
  }

  // העתקת גמול א'
  if (field === "gamulA") {
    els.s2_gamulA.checked =
      els.s1_gamulA.checked;
  }

  refreshStage2(true);

  // מילוי אוטומטי של הדרגה העוקבת
  if (field === "rank") {

    const nextRank = getNextRank(els.s1_rank.value);

    els.s2_rank.value =
      optionExists(els.s2_rank, nextRank)
        ? nextRank
        : "";

    refreshStage2(true);
  }

  // העתקת דירוג
  if (
    field === "rank" ||
    field === "rating"
  ) {

    els.s2_rating.value =
      optionExists(
        els.s2_rating,
        els.s1_rating.value
      )
        ? els.s1_rating.value
        : "";

    refreshStage2(true);
  }

  // העתקת ותק
  if (
    field === "rank" ||
    field === "rating" ||
    field === "seniority"
  ) {

    els.s2_seniority.value =
      optionExists(
        els.s2_seniority,
        els.s1_seniority.value
      )
        ? els.s1_seniority.value
        : "";
  }

  // המשך המילוי האוטומטי לשלב 3
  syncStage3FromStage2(field);

  // עדכון שלב הקצונה
  refreshStage4(true);

  if (
    field === "rank" ||
    field === "rating"
  ) {
    syncStage4RatingFromStage3();
  }
}

function syncStage3FromStage2(field) {

  // העתקת גמול א'
  if (field === "gamulA") {
    els.s3_gamulA.checked = els.s2_gamulA.checked;
  }

  // העתקת תוספת תחנות
  if (field === "stations") {
    els.s3_stations.checked = els.s2_stations.checked;
    return;
  }

  refreshStage3(true);

  // מילוי הדרגה הבאה
  if (field === "rank") {
    const nextRank = getNextRank(els.s2_rank.value);

    if (optionExists(els.s3_rank, nextRank)) {
      els.s3_rank.value = nextRank;
    } else {
      els.s3_rank.value = "";
    }

    refreshStage3(true);
  }

  // העתקת דירוג
  if (field === "rank" || field === "rating") {
    if (
      optionExists(
        els.s3_rating,
        els.s2_rating.value
      )
    ) {
      els.s3_rating.value = els.s2_rating.value;
    }

    refreshStage3(true);
  }

  // העתקת ותק
  if (
    field === "rank" ||
    field === "rating" ||
    field === "seniority"
  ) {
    if (
      optionExists(
        els.s3_seniority,
        els.s2_seniority.value
      )
    ) {
      els.s3_seniority.value = els.s2_seniority.value;
    }
  }
}

function officerRowsForStage4() {
  if (!currentNcoProfile() || !ncoRows().length) return [];
  return OFFICER_DATA[els.activity.value]?.[els.s4_role.value] || [];
}

function refreshStage4(preserve = true) {
  const role = els.s4_role.value;

  // שמירת הבחירות הקיימות
  const oldRating = els.s4_rating.value;
  const oldSen = els.s4_seniority.value;

  if (!role) {
    setOptions(els.s4_rating, [], "בחרי דירוג");
    setOptions(els.s4_seniority, [], "בחרי ותק");

    els.s4_rating.disabled = true;
    els.s4_seniority.disabled = true;

    return;
  }

  const rows = rowsForGamul(
    officerRowsForStage4(),
    stage4Gamul()
  );

  // עדכון רשימת הדירוגים
  setOptions(
    els.s4_rating,
    uniq(rows.map(r => r.rating)),
    "בחרי דירוג"
  );

  els.s4_rating.disabled = false;

  // שמירת הדירוג שנבחר
  if (preserve && optionExists(els.s4_rating, oldRating)) {
    els.s4_rating.value = oldRating;
  }

  // עדכון רשימת הוותק בהתאם לדירוג
  const byRating = rows.filter(r =>
    same(r.rating, els.s4_rating.value)
  );

  const sens = uniq(
    byRating.map(r => r.seniority)
  ).sort((a, b) => Number(a) - Number(b));

  setOptions(
    els.s4_seniority,
    sens,
    "בחרי ותק"
  );

  els.s4_seniority.disabled = false;

  // עדיפות לוותק שנבחר ידנית בשלב 4
  if (
    preserve &&
    oldSen &&
    optionExists(els.s4_seniority, oldSen)
  ) {
    els.s4_seniority.value = oldSen;

  } else if (
    els.s2_seniority.value &&
    optionExists(
      els.s4_seniority,
      els.s2_seniority.value
    )
  ) {
    els.s4_seniority.value = els.s2_seniority.value;
  }
}

function findStage1() {

  const g = stage1Gamul();

  return ncoRows().find(r =>

    same(r.rank, els.s1_rank.value) &&

    same(r.rating, els.s1_rating.value) &&

    same(r.seniority, els.s1_seniority.value) &&

    !!r.gamul_a === g.a &&

    !!r.gamul_b === false

  ) || null;
}

function findStage2() {
  const g = stage2Gamul();
  return ncoRows().find(r =>
    same(r.rank, els.s2_rank.value) &&
    same(r.rating, els.s2_rating.value) &&
    same(r.seniority, els.s2_seniority.value) &&
    !!r.gamul_a === g.a &&
    !!r.gamul_b === false
  ) || null;
}

function findStage3() {
  const g = stage3Gamul();
  return ncoRows().find(r =>
    same(r.rank, els.s3_rank.value) &&
    same(r.rating, els.s3_rating.value) &&
    same(r.seniority, els.s3_seniority.value) &&
    !!r.gamul_a === g.a &&
    !!r.gamul_b === g.b
  ) || null;
}

function findStage4() {
  const g = stage4Gamul();
  return officerRowsForStage4().find(r =>
    same(r.rating, els.s4_rating.value) &&
    same(r.seniority, els.s4_seniority.value) &&
    !!r.gamul_a === g.a &&
    !!r.gamul_b === g.b
  ) || null;
}

function syncCalcEnabled() {

  const stage1Ok = !!(
    ncoRows().length &&
    els.s1_rank.value &&
    els.s1_rating.value &&
    els.s1_seniority.value
  );

  const stage2Ok = !!(
    ncoRows().length &&
    els.s2_rank.value &&
    els.s2_rating.value &&
    els.s2_seniority.value
  );

  const stage3Ok = !!(
    els.s3_rank.value &&
    els.s3_rating.value &&
    els.s3_seniority.value
  );

  const stage4Ok = !!(
    els.s4_role.value &&
    els.s4_rating.value &&
    els.s4_seniority.value
  );

  const canCalculate =
    stage1Ok &&
    stage2Ok &&
    stage3Ok &&
    stage4Ok;

  els.calcBtn.disabled = !canCalculate;

  // חישוב אוטומטי
  if (canCalculate) {
    calc();
  } else {
    clearResults();
  }
}


function stepRow(label, value, extraClass = "", stageTitle = "") {
  return `
    <div class="result-stage">
      ${stageTitle ? `
        <div class="result-stage-title">
          ${stageTitle}
        </div>
      ` : ""}

      <div class="line ${extraClass}">
        <div class="label">${label}</div>
        <div class="val">₪ ${money(value)}</div>
      </div>
    </div>
  `;
}

function diffHtml(delta) {
  if (delta >= 0) {
    return `<div class="diff positive">
      במהלך הקורס תתקבל תוספת על סך
      <span class="amount">₪ ${money(delta)}</span>
      עקב העלייה בדרגה ובדירוג
    </div>`;
  }

  return "";
}

function gamulText(g) {
  const parts = [];
  if (g.a) parts.push("גמול א׳");
  if (g.b) parts.push("גמול ב׳");
  return parts.length ? parts.join(" + ") : "ללא גמול";
}
// מקצועות הזכאים לתוספת שכר
const BONUS_PROFESSIONS = new Set([
  "10145",
  "10893",
  "10895",
  "20242",
  "20213",
  "20253",
  "10185"
]);

const STATIONS_BONUS = 710;
const NEW_AGREEMENT_PROFESSIONS = new Set([
  "20107",
  "20147"
]);

const NEW_AGREEMENT_BONUS = 2000;

function newAgreementBonus() {
  const profile = currentNcoProfile();

  if (!profile) return 0;

  const professionCode = String(profile.code).trim();

  return NEW_AGREEMENT_PROFESSIONS.has(professionCode)
    ? NEW_AGREEMENT_BONUS
    : 0;
}

// חישוב תוספת לפי מקצוע ודרגה
function professionBonus(rank, isOfficer = false) {
  const profile = currentNcoProfile();

  if (!profile) return 0;

  const professionCode = String(profile.code).trim();

  if (!BONUS_PROFESSIONS.has(professionCode)) {
    return 0;
  }

  // קצינים
  if (isOfficer) {
    return 345;
  }

  const rankName = String(rank || "")
    .replace(/[״׳"']/g, "")
    .trim();

  // רס"ל
  if (rankName.startsWith("רסל")) {
    return 345;
  }

  // רס"ר 0 ומעלה
  if (
    rankName.startsWith("רסר") ||
    rankName.startsWith("רסמ") ||
    rankName.startsWith("רסב") ||
    rankName.startsWith("רנג")
  ) {
    return 465;
  }

  return 0;
}

// חישוב תוספת תחנות
function stationsBonus(stage) {
  return els[`s${stage}_stations`]?.checked
    ? STATIONS_BONUS
    : 0;
}

// הצגת תוספת תחנות בתיאור השכר
function stationsText(stage) {
  return stationsBonus(stage) > 0
    ? ", כולל תוספת תחנות"
    : "";
}
function combatCommanderBonus() {
  if (!els.s4_combatCommander.checked) {
    return 0;
  }

  const role = els.s4_role.value;

  if (role === "mifkach") {
    return 2373;
  }

  if (role === "pakad") {
    return 2913;
  }

  return 0;
}

function calc() {
  clearResults();
    const stage1 = findStage1();

  if (!stage1) {
    warn("לא נמצאה התאמה בשלב 1 לפי דרגה, דירוג, ותק וגמול א׳.");
    return;
  }
  const stage2 = findStage2();

  if (!stage2) {
    warn("לא נמצאה התאמה בשלב 2 לפי דרגה, דירוג, ותק וגמול א׳.");
    return;
  }

  const stage3 = findStage3();

  if (!stage3) {
    warn("לא נמצאה התאמה בשלב 3 לפי דרגה, דירוג, ותק וגמולים.");
    return;
  }

  const role = els.s4_role.value;
  let stage4 = null;

  if (role) {
    stage4 = findStage4();

    if (!stage4) {
      warn("לא נמצאה התאמה בשלב 4 לפי סוג המינוי, דירוג, ותק וגמולים.");
      return;
    }
  }

  // =====================================
  // תוספות לפי מקצוע ודרגה
  // =====================================
  const s1ProfessionBonus = professionBonus(
    els.s1_rank.value
  );

  const s2ProfessionBonus = professionBonus(
    els.s2_rank.value
  );

  const s3ProfessionBonus = professionBonus(
    els.s3_rank.value
  );

  const s4ProfessionBonus = stage4
    ? professionBonus("", true)
    : 0;

  // =====================================
  // תוספות תחנות בכל שלב
  // =====================================
  const s1Stations = stationsBonus(1);
  const s2Stations = stationsBonus(2);
  const s3Stations = stationsBonus(3);
  const s4Stations = stationsBonus(4);

  // =====================================
  // שכר ללא תחנות, כולל תוספת מקצוע
  // =====================================
  const s1BaseSalary =
    Number(stage1.salary) + s1ProfessionBonus;

  const s2BaseSalary =
    Number(stage2.salary) + s2ProfessionBonus;

  const s3BaseSalary =
    Number(stage3.salary) + s3ProfessionBonus;

  const s4BaseSalary = stage4
    ? Number(stage4.salary) + s4ProfessionBonus
    : null;

  // =====================================
  // השכר המוצג בכל שלב כולל תחנות
  // =====================================
  const s1Salary = s1BaseSalary + s1Stations;

  const s2Salary = s2BaseSalary + s2Stations;

  const s3Salary = s3BaseSalary + s3Stations;

  const s4Salary = stage4
    ? s4BaseSalary + s4Stations
    : null;

  // =====================================
  // הפרשי שכר בין השלבים
  // =====================================

  const delta23 = s3Salary - s2Salary;

  const delta34 = s4Salary === null
    ? null
    : s4Salary - s3Salary;

  // =====================================
  // חישוב השכר המוגן ללא תחנות
  // =====================================

  const referenceSalary = Math.max(
    s1BaseSalary,
    s2BaseSalary,
    s3BaseSalary
  );

  // =====================================
  // חישוב ההקפאה ללא תחנות
  // =====================================

  const frozen =
    s4BaseSalary !== null &&
    s4BaseSalary < referenceSalary;

  const freezeAmount = frozen
    ? referenceSalary - s4BaseSalary
    : 0;

  const appointmentIsLower = frozen;

  // =====================================
  // חישוב שכר סופי
  // תוספת תחנות לפי הבחירה בשלב הקצין
  // =====================================

  // תוספת מפקד לוחם
  const commanderBonus = stage4
    ? combatCommanderBonus()
    : 0;
  const agreementBonus = stage4
    ? newAgreementBonus()
    : 0;
  // שכר סופי כולל הקפאה, תחנות ומפקד לוחם
  const finalPaid = s4BaseSalary === null
  ? s3Salary
  : Math.max(
      referenceSalary,
      s4BaseSalary
    ) + s4Stations + commanderBonus + agreementBonus;
  // =====================================
  // תיאור הנתונים שנבחרו
  // =====================================
  const stage1Text =
    `${els.s1_rank.value}, ` +
    `דירוג ${els.s1_rating.value}, ` +
    `${els.s1_seniority.value} שנות ותק, ` +
    `${gamulText(stage1Gamul())}` +
    `${stationsText(1)}`;

  const stage2Text =
    `${els.s2_rank.value}, ` +
    `דירוג ${els.s2_rating.value}, ` +
    `${els.s2_seniority.value} שנות ותק, ` +
    `${gamulText(stage2Gamul())}` +
    `${stationsText(2)}`;

  const stage3Text =
    `${els.s3_rank.value}, ` +
    `דירוג ${els.s3_rating.value}, ` +
    `${els.s3_seniority.value} שנות ותק, ` +
    `${gamulText(stage3Gamul())}` +
    `${stationsText(3)}`;

  // =====================================
  // הצגת התוצאות בעיצוב המקורי
  // =====================================

  let html = `<div class="calc">

    ${stepRow(
      `שכר ברוטו <b>בתפקיד הנוכחי</b> (${stage1Text})`,
      s1Salary,
      "",
      "שלב 1 – לפני קורס קצינים"
    )}

    ${stepRow(
      `שכר ברוטו <b>בתחילת</b> קורס קצינים (${stage2Text})`,
      s2Salary,
      "",
      "שלב 2 – תחילת קורס קצינים"
    )}

    <div class="line diff-line">
      ${diffHtml(delta23)}
    </div>

    ${stepRow(
      `שכר ברוטו <b>בסיום</b> קורס קצינים (${stage3Text})`,
      s3Salary,
      "",
      "שלב 3 – סיום קורס קצינים"
    )}

`;

  if (role) {

    const roleLabel = role === "mifkach"
      ? "מפקח"
      : "פקד";

    const stage4Text =
      `${roleLabel}, ` +
      `דירוג ${els.s4_rating.value}, ` +
      `${els.s4_seniority.value} שנות ותק, ` +
      `${gamulText(stage4Gamul())}` +
      `${stationsText(4)}`;

    html += `

      ${delta34 !== null && delta34 > 0 ? `
        <div class="line diff-line">
          ${diffHtml(delta34)}
        </div>
      ` : ""}

      ${stepRow(
        `שכר ברוטו לאחר מינוי (${stage4Text})`,
        s4Salary,
        appointmentIsLower
          ? "cancelled-salary"
          : "",
        "שלב 4 – לאחר מינוי"
      )}

      <div class="pay-box">

        <div class="label">
          שכר ברוטו כקצין

          ${commanderBonus > 0
            ? "<br>כולל תוספת מפקד לוחם"
            : ""}

          ${agreementBonus > 0
            ? "<br>כולל תוספת בסך 2,000 ₪ בגין הסכמי השכר החדשים שנחתמו ב־1.10"
            : ""}
        </div>

        <div class="val">
          <span class="money-value">
            <span class="shekel-sign">₪</span>
            <span class="money-number">
              ${money(finalPaid)}
            </span>
          </span>
        </div>

      </div>
    `;

    if (frozen) {
      html += `
        <div class="freeze-box">
          השכר יכלול הקפאה על סך
          <b>${money(freezeAmount)} ₪ ברוטו</b>
        </div>
      `;
    }

  } else {

    html += `
      <div class="pay-box">

        <div class="label">
          שכר בסיום הקורס
        </div>

        <div class="val">
          <span class="money-value">
            <span class="shekel-sign">₪</span>
            <span class="money-number">
              ${money(finalPaid)}
            </span>
          </span>
        </div>

      </div>
    `;
  }

  html += `</div>`;

  els.results.innerHTML = html;
}

function resetAll() {
  if (!NCO_DATA) return;

  els.profession.value = "";
  filterProfessions();
  setOptions(els.activity, ["פעילות ג'", "שיטור חדש", "רמה ב'", "רמה א'", "רמה א'+"], "בחרי רמת פעילות");
  els.activity.value = "";
  els.activity.disabled = true;
  document.getElementById("profileStatus").textContent = "";
  els.incentiveGroup.innerHTML = "";

  [els.s2_rank, els.s2_rating, els.s2_seniority, els.s3_rank, els.s3_rating, els.s3_seniority]
    .forEach(s => setOptions(s, [], "בחרי"));

  els.s4_role.value = "";
  setOptions(els.s4_rating, [], "בחרי דירוג");
  setOptions(els.s4_seniority, [], "בחרי ותק");
  els.s4_rating.disabled = true;
  els.s4_seniority.disabled = true;

  els.s2_gamulA.checked = false;

  els.s3_gamulA.checked = false;
  els.s3_gamulA.disabled = false;

  els.s4_gamulA.checked = true;
  els.s4_gamulA.disabled = true;
  els.s4_gamulB.checked = false;
  els.s2_stations.checked = false;
  els.s3_stations.checked = false;
  els.s4_stations.checked = false;
  els.s4_combatCommander.checked = false;
  clearResults();
    setOptions(els.s1_rank, [], "בחרי דרגה");
  setOptions(els.s1_rating, [], "בחרי דירוג");
  setOptions(els.s1_seniority, [], "בחרי ותק");

  els.s1_gamulA.checked = false;
  els.s1_stations.checked = false;
  syncCalcEnabled();
}

function initDisclaimer() {
  const modal = document.getElementById("disclaimerModal");
  const accept = document.getElementById("disclaimerAccept");
  if (!modal || !accept) return;

  modal.style.display = "grid";
  document.body.classList.add("modal-open");
  accept.addEventListener("click", () => {
    modal.style.display = "none";
    document.body.classList.remove("modal-open");
  });
}

function exportToPDF() {
  if (!els.results || els.results.querySelector(".empty-state")) {
    warn("יש לבצע חישוב לפני יצוא ל‑PDF.");
    return;
  }
  window.print();
}
function syncStage4RatingFromStage3() {

  // אם טרם נבחר מפקח או פקד
  if (!els.s4_role.value) return;

  const normalize = value =>
    String(value || "")
      .replace(/[״׳"']/g, "")
      .trim();

  const ratingMap = {
    "אקדמאי ישים": "דממ",
    "אחיד": "אחיד"
  };

  const stage3Rating = normalize(
    els.s3_rating.value
  );

  const targetRating = ratingMap[stage3Rating];

  if (!targetRating) return;

  const matchingOption = [
    ...els.s4_rating.options
  ].find(option =>
    normalize(option.value) === targetRating
  );

  if (matchingOption) {
    els.s4_rating.value = matchingOption.value;

    refreshStage4(true);
  }
}

function filterProfessions(query = "") {

  const list = document.getElementById("professionList");

  const normalize = value =>
    String(value ?? "")
      .replace(/[״׳"'–-]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();

  const search = normalize(query);

  const filtered = window.SALARY_DATA.professions.filter(p => {

    const code = normalize(p.code);
    const name = normalize(p.name);
    const fullText = `${code} ${name}`;

    return fullText.includes(search);
  });

  list.innerHTML = "";

  filtered.forEach(p => {

    const option = document.createElement("option");

    option.value = `${p.code} – ${p.name}`;
    option.label = `${p.code} – ${p.name}`;

    list.appendChild(option);
  });
}
function wireEvents() {
  const profileChanged = () => {
    clearResults();
    els.s1_gamulA.checked = false;
    els.s1_stations.checked = false;
    els.s2_stations.checked = false;
    els.s3_stations.checked = false;
    els.s4_stations.checked = false;
    els.s2_gamulA.checked = false;
    els.s3_gamulA.checked = false;

    els.s4_gamulA.checked = false;
    els.s4_gamulB.checked = false;
    els.s4_combatCommander.checked = false;

    enforceGamulRules();
    [els.s2_rank,els.s2_rating,els.s2_seniority,els.s3_rank,els.s3_rating,els.s3_seniority].forEach(s => s.value = "");
    fillProfile();
    syncCalcEnabled();
  };
  let professionSearchTimer;

  els.profession.addEventListener("input", () => {

    clearTimeout(professionSearchTimer);

    professionSearchTimer = setTimeout(() => {

      filterProfessions(els.profession.value);
      els.activity.value = "";
      profileChanged();

    }, 250);

  });
  els.activity.addEventListener("change", profileChanged);

  els.s1_rank.addEventListener("change", () => {
    clearResults();

    refreshStage1();
    syncStage2FromStage1("rank");

    syncCalcEnabled();
  });

  els.s1_rating.addEventListener("change", () => {
    clearResults();

    refreshStage1();
    syncStage2FromStage1("rating");

    syncCalcEnabled();
  });

  els.s1_seniority.addEventListener("change", () => {
    clearResults();

    syncStage2FromStage1("seniority");

    syncCalcEnabled();
  });

  els.s1_gamulA.addEventListener("change", () => {
    clearResults();

    refreshStage1();
    syncStage2FromStage1("gamulA");

    syncCalcEnabled();
  });

  els.s1_stations.addEventListener("change", () => {
    clearResults();

    syncStage2FromStage1("stations");

    syncCalcEnabled();
  });
  els.s2_rank.addEventListener("change", () => {
    clearResults();

    refreshStage2(true);

    syncStage3FromStage2("rank");

    refreshStage4(true);
    syncStage4RatingFromStage3();

    syncCalcEnabled();
  });

  els.s2_rating.addEventListener("change", () => {
    clearResults();

    refreshStage2(true);

    syncStage3FromStage2("rating");

    syncStage4RatingFromStage3();

    syncCalcEnabled();
  });

  els.s2_seniority.addEventListener("change", () => {
    clearResults();

    syncStage3FromStage2("seniority");

    refreshStage4(true);

    syncCalcEnabled();
  });
  
  els.s2_gamulA.addEventListener("change", () => {
    clearResults();

    enforceGamulRules();

    refreshStage2(true);

    syncStage3FromStage2("gamulA");

    refreshStage4(true);

    syncCalcEnabled();
  });
  els.s3_gamulA.addEventListener("change", () => {
    clearResults();

    refreshStage3(true);

    syncCalcEnabled();
  });

  els.s3_seniority.addEventListener("change", () => {
    clearResults();

    syncCalcEnabled();
  });
  els.s3_rank.addEventListener("change", () => {
    clearResults();

    refreshStage3(true);

    syncStage4RatingFromStage3();

    syncCalcEnabled();
  });

  els.s3_rating.addEventListener("change", () => {
    clearResults();

    refreshStage3(true);

    syncStage4RatingFromStage3();

    syncCalcEnabled();
  });

  els.s4_role.addEventListener("change", () => {
    clearResults();

    enforceGamulRules();

    refreshStage4(false);

    syncStage4RatingFromStage3();

    syncCalcEnabled();
  });

 

  [els.s4_gamulA, els.s4_gamulB].forEach(el => el.addEventListener("change", () => {
    clearResults();
    enforceGamulRules("s4");
    refreshStage4(true);
    syncCalcEnabled();
  }));

  els.s4_rating.addEventListener("change", () => {
    clearResults();
    refreshStage4(true);
    syncCalcEnabled();
  });

  els.s4_seniority.addEventListener("change", () => {
    clearResults();
    syncCalcEnabled();
  });
  els.s2_stations.addEventListener("change", () => {
      clearResults();

      syncStage3FromStage2("stations");

      syncCalcEnabled();
    });

    [
      els.s3_stations,
      els.s4_stations
    ].forEach(el => {
      el.addEventListener("change", () => {
        clearResults();
        syncCalcEnabled();
      });
    });
  els.s4_combatCommander.addEventListener("change", () => {
    clearResults();
    syncCalcEnabled();
  });
  els.calcBtn.addEventListener("click", calc);
  els.resetBtn.addEventListener("click", resetAll);
  els.pdfBtn.addEventListener("click", exportToPDF);
}

async function init() {
  initDisclaimer();

  try {
    NCO_DATA = window.SALARY_DATA.nco;
    OFFICER_DATA = window.SALARY_DATA.officer;
    filterProfessions();
    wireEvents();
    resetAll();
  } catch (err) { console.error(err); warn("שגיאה בטעינת נתוני השכר."); }
}
init();
