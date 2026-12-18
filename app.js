// =====================================
// 優待マネージャー
// Part3 Core Logic
// =====================================

const STORAGE_KEY = "yutai_benefits";
const ARCHIVE_KEY = "yutai_archive";

let benefits = [];
let archive = [];
let currentBenefitId = null;

// =====================================
// 起動
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    loadData();

    processPendingUsage();

    removeExpiredBenefits();

    moveCompletedBenefits();

    renderHome();

    registerEvents();

    checkExpiryNotifications();

    initAppLock();

});

// =====================================
// LocalStorage
// =====================================

function loadData(){

    benefits =
        JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        ) || [];

    archive =
        JSON.parse(
            localStorage.getItem(ARCHIVE_KEY)
        ) || [];

}

function saveData(){

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(benefits)
    );

    localStorage.setItem(
        ARCHIVE_KEY,
        JSON.stringify(archive)
    );

}

// =====================================
// 共通
// =====================================

function todayString(){

    return new Date()
        .toISOString()
        .split("T")[0];

}

function daysBetween(date){
    const parts = String(date).split("-").map(Number);

    if(
        parts.length !== 3 ||
        parts.some(n => !Number.isInteger(n))
    ){
        return 0;
    }

    const [year, month, day] = parts;
    const target = Date.UTC(year, month - 1, day);
    const now = new Date();

    const today = Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    return Math.round(
        (target - today) / 86400000
    );
}

// =====================================
// 期限切れ削除
// =====================================

function removeExpiredBenefits(){

    const today =
        new Date(todayString());

    benefits = benefits.filter(item => {

        const expiry =
            new Date(item.expiry);

        return expiry >= today;

    });

    saveData();

}

// =====================================
// 翌日自動消込
// =====================================

function processPendingUsage(){

    const today = todayString();

    let changed = false;

    benefits.forEach(item => {

        if(!item.history){
            item.history = [];
        }

        if(
            item.pendingUse &&
            item.pendingDate &&
            item.pendingDate < today
        ){

            item.balance -= item.pendingUse;

            item.history.push({

                date:item.pendingDate,

                type:"利用反映",

                value:item.pendingUse

            });

            item.pendingUse = 0;
            item.pendingDate = null;

            changed = true;
        }

    });

    if(changed){

        saveData();

    }

}

// =====================================
// アーカイブ
// =====================================

function moveCompletedBenefits(){

    const active = [];

    benefits.forEach(item => {

        if(item.balance <= 0){

            item.archivedDate =
                todayString();

            archive.push(item);

        }else{

            active.push(item);

        }

    });

    benefits = active;

    saveData();

}

// =====================================
// 総額表示
// =====================================

function calculateTotal(){

    let total = 0;

    benefits.forEach(item => {

        if(
            item.type === "amount"
        ){

            total += Number(
                item.balance || 0
            );

        }

    });

    return total;

}

// =====================================
// 期限による色分け
// =====================================
function expiryColorClass(expiry){

    if(!expiry) return "";

    const parts = String(expiry).split("-").map(Number);

    if(
        parts.length !== 3 ||
        parts.some(n => !Number.isInteger(n))
    ){
        return "";
    }

    const [year, month, day] = parts;

    const end = Date.UTC(year, month - 1, day);
    const date = new Date(end);

    if(
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ){
        return "";
    }

    const now = new Date();

    const today = Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const remain = Math.round(
        (end - today) / 86400000
    );

    if(remain < 0){
        return "";
    }

    if(remain <= 7){
        return "expiryRed";
    }

    if(remain <= 14){
        return "expiryOrange";
    }

    if(remain <= 30){
        return "expiryYellow";
    }

    return "";
}

// =====================================
// ホーム
// =====================================

function renderHome(){

    const list =
        document.getElementById(
            "benefitList"
        );

    list.innerHTML = "";

    benefits.sort((a,b)=>{

        return (
            new Date(a.expiry) -
            new Date(b.expiry)
        );

    });

benefits.forEach(item => {
    const card =
    document.createElement("div");

    card.className =
        "benefitCard " + expiryColorClass(item.expiry);

    card.onclick = () =>
        openDetail(item.id);

        const remain =
            daysBetween(
                item.expiry
            );

        card.innerHTML = `

            <div class="company">
                ${item.company}
            </div>

            <div class="benefitName">
                ${item.name}
            </div>

            <div class="balance">

                ${
                    item.type === "amount"
                    ? "¥" +
                    Number(
                        item.balance
                    ).toLocaleString()

                    : item.balance + "枚"
                }

            </div>

            <div class="expiry">
                残り ${remain} 日
            </div>

        `;

        list.appendChild(
            card
        );

    });

}

// =====================================
// 優待追加
// =====================================

function addBenefit(){

    const item = {

        id:Date.now(),

        company:
        document.getElementById(
        "company"
        ).value,

        name:
        document.getElementById(
        "benefitName"
        ).value,

        type:
        document.getElementById(
        "type"
        ).value,

        initialValue:Number(
        document.getElementById(
        "initialValue"
        ).value
        ),

        balance:Number(
        document.getElementById(
        "initialValue"
        ).value
        ),

        expiry:
        document.getElementById(
        "expiry"
        ).value,

        url:
        document.getElementById(
        "url"
        ).value,

        memo:
        document.getElementById(
        "memo"
        ).value,

        pendingUse:0,

        pendingDate:null,

        history:[]

    };

    if(
       !item.company ||
       !item.name ||
       !item.expiry
    ){
       alert("必須項目を入力してください");
       return;
    }

    benefits.push(item);

    saveData();

    renderHome();

    showPage("homePage");

    document.getElementById("company").value = "";

    document.getElementById("benefitName").value = "";

    document.getElementById("initialValue").value = "";

    document.getElementById("expiry").value = "";

    document.getElementById("url").value = "";

    document.getElementById("memo").value = "";

    document.getElementById("type").value = "amount";

}

// =====================================
// 詳細
// =====================================

function openDetail(id){

    currentBenefitId = id;

    const item =
        benefits.find(
            x => x.id === id
        );

    if(!item) return;

    const el =
        document.getElementById(
            "detailContent"
        );

    el.innerHTML = `

        <div class="detailTitle">
            ${item.company}
        </div>

        <div class="benefitName">
            ${item.name}
        </div>

        <div class="detailBalance">

            ${
                item.type==="amount"
                ? "¥" +
                Number(
                    item.balance
                ).toLocaleString()

                : item.balance + "枚"
            }

        </div>

        <br>

        <div>

            利用期限:
            ${item.expiry}

        </div>

        <br>

        <div>

            本日利用予定:

            ${
                item.pendingUse || 0
            }

        </div>

        <br>

        <div>

            ${item.memo || ""}

        </div>

        <br>

        ${
            item.url

            ?

            `<a class="linkButton"
             href="${item.url}"
             target="_blank">

             公式サイト

             </a>`

            :

            ""

        }

        <hr>

        <h3>利用履歴</h3>

        <div id="historyArea">

        ${
            renderHistory(
                item.history
            )
        }

        </div>

<hr>

<h3>利用登録</h3>

<p>
※再登録すると利用数を変更できます
</p>

<input
    id="usageInput"
    type="number"
    placeholder="今回利用">

<button
    class="primaryBtn"
    onclick="registerUsage()">

    利用登録

</button>

<br><br>

<button
    class="primaryBtn"
    onclick="openEditPage()">

    編集

</button>


    `;

    showPage("detailPage");

}

// =====================================
// 履歴
// =====================================

function renderHistory(history){

    if(
        !history ||
        history.length === 0
    ){

        return "履歴なし";

    }

    return history
        .slice()
        .reverse()
        .map(h => `

        <div class="historyItem">

            ${h.date}

            -

            ${h.value}

        </div>

        `)
        .join("");

}

// =====================================
// 画面切替
// =====================================

function showPage(pageId){

    document
        .querySelectorAll("section")
        .forEach(sec=>{

            sec.classList.add(
                "hidden"
            );

        });

    document
        .getElementById(pageId)
        .classList.remove(
            "hidden"
        );

}

// =====================================
// イベント
// =====================================

function registerEvents(){

    const saveBtn =
        document.getElementById(
            "saveBenefit"
        );

document
.getElementById("updateBtn")
?.addEventListener(
    "click",
    updateBenefit
);

document
.getElementById("deleteBtn")
?.addEventListener(
    "click",
    openDeleteDialog
);

document
.getElementById("cancelDelete")
?.addEventListener(
    "click",
    closeDeleteDialog
);

document
.getElementById("confirmDelete")
?.addEventListener(
    "click",
    deleteBenefit
);

document
.getElementById("type")
?.addEventListener("change", () => {

    const type =
    document.getElementById("type").value;

    document.getElementById(
        "initialValueLabel"
    ).childNodes[0].textContent =
    type === "amount"
    ? "金額"
    : "枚数";
});

    if(saveBtn){

        saveBtn.addEventListener(
            "click",
            addBenefit
        );

    }

}

function registerUsage(){

    const item =
        benefits.find(
            x => x.id === currentBenefitId
        );

    if(!item) return;

    const value =
        Number(
            document.getElementById(
                "usageInput"
            ).value
        );

    if(value <= 0){

        alert("利用数を入力してください");

        return;

    }

    item.pendingUse = value;

    item.pendingDate = todayString();

    saveData();

    openDetail(item.id);

}

function openEditPage(){

    const item =
        benefits.find(
            x => x.id === currentBenefitId
        );

    if(!item) return;

    document.getElementById(
        "editCompany"
    ).value = item.company;

    document.getElementById(
        "editBenefit"
    ).value = item.name;

    document.getElementById(
        "editType"
    ).value = item.type;

    document.getElementById(
        "editBalance"
    ).value = item.balance;

    document.getElementById(
        "editExpiry"
    ).value = item.expiry;

    document.getElementById(
        "editUrl"
    ).value = item.url;

    document.getElementById(
        "editMemo"
    ).value = item.memo;

    showPage("editPage");

}

function updateBenefit(){

    const item =
        benefits.find(
            x => x.id === currentBenefitId
        );

    if(!item) return;

    item.company =
        document.getElementById(
            "editCompany"
        ).value;

    item.name =
        document.getElementById(
            "editBenefit"
        ).value;

    item.type =
        document.getElementById(
            "editType"
        ).value;

    item.balance =
        Number(
            document.getElementById(
                "editBalance"
            ).value
        );

    item.expiry =
        document.getElementById(
            "editExpiry"
        ).value;

    item.url =
        document.getElementById(
            "editUrl"
        ).value;

    item.memo =
        document.getElementById(
            "editMemo"
        ).value;

    saveData();

    renderHome();

    openDetail(item.id);

}

function openDeleteDialog(){

    document.getElementById(
        "confirmModal"
    ).classList.remove(
        "hidden"
    );

}

function closeDeleteDialog(){

    document.getElementById(
        "confirmModal"
    ).classList.add(
        "hidden"
    );

}

function deleteBenefit(){

    benefits =
        benefits.filter(
            x => x.id !== currentBenefitId
        );

    saveData();

    closeDeleteDialog();

    renderHome();

    showPage("homePage");

}

function renderArchive(){

    const list =
        document.getElementById(
            "archiveList"
        );

    if(!list) return;

    list.innerHTML = "";

    archive
    .slice()
    .reverse()
    .forEach(item=>{

        list.innerHTML += `

        <div class="archiveCard">

            <div class="company">

                ${item.company}

            </div>

            <div>

                ${item.name}

            </div>

            <div>

                完了日

                ${item.archivedDate || ""}

            </div>

        </div>

        `;

    });

}

document
.querySelectorAll(".backBtn")
.forEach(btn=>{

    btn.addEventListener(
        "click",
        ()=>{

            renderHome();

            showPage(
                "homePage"
            );

        }
    );

});

document
.getElementById("addBtn")
?.addEventListener(
    "click",
    ()=>{

        showPage(
            "addPage"
        );

    }
);

document
.querySelectorAll(
".tabBar button"
)
.forEach(btn=>{

    btn.addEventListener(
        "click",
        ()=>{

            const page =
                btn.dataset.page;

            document
            .querySelectorAll(
                ".tabBar button"
            )
            .forEach(
                x=>x.classList.remove(
                    "active"
                )
            );

            btn.classList.add(
                "active"
            );

            if(
                page ===
                "archivePage"
            ){

                renderArchive();

            }

            showPage(page);

        }
    );

});

// =====================================
// Part5 Backup / Restore
// CSV + JSON
// =====================================

// ---------- CSV ----------

function csvEscape(value) {

    if (value == null) return "";

    const text = String(value);

    if (
        text.includes(",") ||
        text.includes('"') ||
        text.includes("\n")
    ) {

        return '"' +
            text.replace(/"/g, '""') +
            '"';
    }

    return text;
}

// ---------- CSV Export ----------

function exportCSV() {

    const rows = [];

    rows.push([
        "id",
        "company",
        "name",
        "type",
        "balance",
        "expiry",
        "url",
        "memo",
        "pendingUse",
        "pendingDate",
        "history"
    ]);

    benefits.forEach(item => {

        rows.push([

            item.id,

            csvEscape(item.company),

            csvEscape(item.name),

            item.type,

            item.balance,

            item.expiry,

            csvEscape(item.url || ""),

            csvEscape(item.memo || ""),

            item.pendingUse || 0,

            item.pendingDate || "",

            csvEscape(
                JSON.stringify(
                    item.history || []
                )
            )

        ]);

    });

    const csv = rows
        .map(row => row.join(","))
        .join("\n");

    const blob = new Blob(

        ["\uFEFF" + csv],

        {
            type:
            "text/csv;charset=utf-8;"
        }

    );

    const link =
        document.createElement("a");

    const date =
        new Date()
        .toISOString()
        .split("T")[0];

    link.href =
        URL.createObjectURL(blob);

    link.download =
        `yutai_backup_${date}.csv`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

}

// ---------- CSV Import ----------

function importCSV(file) {

    const reader =
        new FileReader();

    reader.onload =
    function(event) {

        try {

            const text =
                event.target.result
                .replace(/^\uFEFF/, "");

            const lines =
                text
                .split(/\r?\n/)
                .filter(
                    line =>
                    line.trim() !== ""
                );

            if (lines.length <= 1) {

                alert(
                "CSVにデータがありません"
                );

                return;

            }

            const imported = [];

            for (
                let i = 1;
                i < lines.length;
                i++
            ) {

                const cols =
                    parseCSVLine(
                        lines[i]
                    );

                imported.push({

                    id:
                    Number(cols[0]),

                    company:
                    cols[1],

                    name:
                    cols[2],

                    type:
                    cols[3],

                    balance:
                    Number(cols[4]),

                    expiry:
                    cols[5],

                    url:
                    cols[6],

                    memo:
                    cols[7],

                    pendingUse:
                    Number(cols[8] || 0),

                    pendingDate:
                    cols[9] || null,

                    history:
                    cols[10]
                    ?
                    JSON.parse(cols[10])
                    :
                    []

                });

            }

            if (
                !confirm(
                `${imported.length}件の優待を復元しますか？`
                )
            ) {

                return;

            }

            benefits =
                imported;

            saveData();

            renderHome();

            showPage(
                "homePage"
            );

            alert("CSV復元完了");

        }

        catch(error) {

            console.error(error);

            alert(
            "CSV読込エラー"
            );

        }

    };

    reader.readAsText(
        file,
        "UTF-8"
    );

}

// ---------- CSV Parser ----------

function parseCSVLine(line) {

    const result = [];

    let current = "";

    let inQuotes = false;

    for (
        let i = 0;
        i < line.length;
        i++
    ) {

        const char =
            line[i];

        if (char === '"') {

            if (
                inQuotes &&
                line[i + 1] === '"'
            ) {

                current += '"';

                i++;

            } else {

                inQuotes =
                    !inQuotes;

            }

        }

        else if (
            char === "," &&
            !inQuotes
        ) {

            result.push(current);

            current = "";

        }

        else {

            current += char;

        }

    }

    result.push(current);

    return result;

}

// ---------- JSON Export ----------

function exportJSON() {

    const backup = {

        version: "1.0",

        exportedAt:
        new Date()
        .toISOString(),

        benefits,

        archive

    };

    const json =
        JSON.stringify(
            backup,
            null,
            2
        );

    const blob =
        new Blob(

            [json],

            {
                type:
                "application/json"
            }

        );

    const link =
        document.createElement("a");

    const date =
        new Date()
        .toISOString()
        .split("T")[0];

    link.href =
        URL.createObjectURL(blob);

    link.download =
        `yutai_backup_${date}.json`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

}

// ---------- JSON Import ----------

function importJSON(file) {

    const reader =
        new FileReader();

    reader.onload =
    function(event) {

        try {

            const data =
                JSON.parse(
                    event.target.result
                );

            if (
                !data.benefits
            ) {

                alert(
                "不正なJSONです"
                );

                return;

            }

            const count =
                data.benefits.length;

            if (
                !confirm(
                `${count}件の優待を復元しますか？`
                )
            ) {

                return;

            }

            benefits =
                data.benefits || [];

            archive =
                data.archive || [];

            saveData();

            renderHome();

            showPage(
                "homePage"
            );

            alert(
            "JSON復元完了"
            );

        }

        catch(error) {

            console.error(error);

            alert(
            "JSON読込エラー"
            );

        }

    };

    reader.readAsText(
        file,
        "UTF-8"
    );

}

// ---------- Event ----------

document
.getElementById("exportBtn")
?.addEventListener(
    "click",
    exportCSV
);

document
.getElementById("importFile")
?.addEventListener(
    "change",
    (event) => {

        const file =
            event.target.files[0];

        if (!file) return;

        importCSV(file);

        event.target.value = "";

    }
);

document
.getElementById("jsonExportBtn")
?.addEventListener(
    "click",
    exportJSON
);

document
.getElementById("jsonImportFile")
?.addEventListener(
    "change",
    (event) => {

        const file =
            event.target.files[0];

        if (!file) return;

        importJSON(file);

        event.target.value = "";

    }
);

if ("serviceWorker" in navigator) {

    window.addEventListener("load", () => {

        navigator.serviceWorker.register(
            "./service-worker.js"
        );

    });

}

async function enableNotification(){

    const permission =
        await Notification.requestPermission();

    if(permission === "granted"){

        alert("通知が有効になりました");

    }else{

        alert("通知が許可されませんでした");

    }

}

function notify(item, remain){

    if(
        Notification.permission !==
        "granted"
    ){
        return;
    }

    new Notification(
        item.company,
        {
            body:
            `${item.name}の期限まで${remain}日です`
        }
    );

}

function checkExpiryNotifications(){

    benefits.forEach(item => {

        const remain =
            daysBetween(item.expiry);

        if(
            remain === 30 ||
            remain === 7 ||
            remain === 1 ||
            remain === 0
        ){

            notify(
                item,
                remain
            );

        }

    });

}

document
.getElementById("enableNotification")
?.addEventListener(
    "click",
    enableNotification
);

// =====================================
// 簡易画面ロック: アプリ専用PIN、無操作10分
// 注意: localStorageの優待データは暗号化されません。
// =====================================
const APP_LOCK_KEY = "yutai_app_pin_v1";
const APP_IDLE_MS = 10 * 60 * 1000;
let appUnlocked = false;
let appLastActivity = Date.now();
let appLockBusy = false;

function lockApp() {
    appUnlocked = false;
    document.body.classList.add("app-locked");
    document.getElementById("appLock").classList.remove("hidden");
    document.getElementById("lockPin").value = "";
    document.getElementById("lockConfirm").value = "";
    document.getElementById("lockError").textContent = "";
    const firstSetup = !localStorage.getItem(APP_LOCK_KEY);
    document.getElementById("lockTitle").textContent = firstSetup ? "パスコードの初期登録" : "アプリのロック解除";
    document.getElementById("lockHelp").textContent = firstSetup
        ? "iPhoneのロック番号ではなく、このアプリ専用の数字6〜8桁を登録してください。忘れると解除できません。"
        : "アプリ専用パスコードを入力してください。";
    document.getElementById("lockConfirmLabel").classList.toggle("hidden", !firstSetup);
    document.getElementById("lockSubmit").textContent = firstSetup ? "登録する" : "ロック解除";
}

function unlockApp() {
    appUnlocked = true;
    appLastActivity = Date.now();
    document.getElementById("appLock").classList.add("hidden");
    document.body.classList.remove("app-locked");
}

function pinToBytes(pin, salt) {
    return new TextEncoder().encode(pin + ":" + salt);
}

async function derivePin(pin, salt) {
    const keyMaterial = await crypto.subtle.importKey("raw", pinToBytes(pin, ""), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({
        name: "PBKDF2", salt: Uint8Array.from(salt.match(/.{2}/g).map(x => parseInt(x, 16))),
        iterations: 200000, hash: "SHA-256"
    }, keyMaterial, 256);
    return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, "0")).join("");
}

function initAppLock() {
    lockApp();
    const form = document.getElementById("lockForm");
    form.addEventListener("submit", async event => {
        event.preventDefault();
        if (appLockBusy) return;
        const pin = document.getElementById("lockPin").value;
        const error = document.getElementById("lockError");
        if (!/^[0-9]{6,8}$/.test(pin)) {
            error.textContent = "数字6〜8桁で入力してください。";
            return;
        }
        if (!crypto.subtle) {
            error.textContent = "この接続環境では利用できません。HTTPSで開いてください。";
            return;
        }
        appLockBusy = true;
        try {
            const stored = localStorage.getItem(APP_LOCK_KEY);
            if (!stored) {
                if (pin !== document.getElementById("lockConfirm").value) {
                    error.textContent = "確認用パスコードが一致しません。";
                    return;
                }
                const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
                const hash = await derivePin(pin, salt);
                localStorage.setItem(APP_LOCK_KEY, JSON.stringify({salt, hash}));
                unlockApp();
            } else {
                const saved = JSON.parse(stored);
                const hash = await derivePin(pin, saved.salt);
                if (hash === saved.hash) unlockApp();
                else {
                    error.textContent = "パスコードが違います。";
                    document.getElementById("lockPin").value = "";
                }
            }
        } catch (err) {
            console.error("ロック処理エラー", err);
            error.textContent = "認証処理ができませんでした。";
        } finally {
            appLockBusy = false;
        }
    });
    for (const name of ["pointerdown", "keydown", "touchstart", "scroll", "input"]) {
        document.addEventListener(name, () => {
            if (!appUnlocked) return;
            if (Date.now() - appLastActivity >= APP_IDLE_MS) lockApp();
            else appLastActivity = Date.now();
        }, {passive: true, capture: true});
    }
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && appUnlocked && Date.now() - appLastActivity >= APP_IDLE_MS) lockApp();
    });
    window.addEventListener("pageshow", () => {
        if (appUnlocked && Date.now() - appLastActivity >= APP_IDLE_MS) lockApp();
    });
    window.setInterval(() => {
        if (appUnlocked && Date.now() - appLastActivity >= APP_IDLE_MS) lockApp();
    }, 10000);
}
