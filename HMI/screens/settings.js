window.Screens['settings'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>MACHINE SETTINGS</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 1;" class="panel">
            <div class="panel-title">HMI CONFIGURATION</div>
            <div style="font-size: 20px; line-height: 2;">
                <label style="display: flex; justify-content: space-between;">
                    <span>Brightness</span>
                    <input type="range" min="0" max="100" value="80" style="width: 200px;">
                </label>
                <label style="display: flex; justify-content: space-between;">
                    <span>Touch Buzzer</span>
                    <input type="checkbox" checked style="width: 25px; height: 25px;">
                </label>
                <label style="display: flex; justify-content: space-between;">
                    <span>Language</span>
                    <select style="font-size: 18px; padding: 5px;">
                        <option>English</option>
                        <option>German</option>
                        <option>Chinese</option>
                    </select>
                </label>
            </div>
            
            <div class="panel-title" style="margin-top: 20px;">SYSTEM INFO</div>
            <div style="font-size: 18px; line-height: 1.5; color: var(--dark-gray);">
                HMI IP: 192.168.1.10<br>
                PLC IP: 192.168.1.5<br>
                Subnet: 255.255.255.0<br>
                Firmware: v1.0.4-beta<br>
            </div>
        </div>
        
        <div style="flex: 1;" class="panel">
            <div class="panel-title">AXIS CALIBRATION (ADMIN ONLY)</div>
            <div class="grid-2col" style="row-gap: 15px; margin-bottom: 20px;">
                <span>Z Axis Offset:</span> <input type="number" value="0.00" style="font-size: 18px; padding: 5px; width: 100px;">
                <span>Rotary Offset:</span> <input type="number" value="0.00" style="font-size: 18px; padding: 5px; width: 100px;">
                <span>Tilt Offset:</span> <input type="number" value="0.00" style="font-size: 18px; padding: 5px; width: 100px;">
            </div>
            <button class="btn" style="width: 100%; padding: 15px;">SAVE CALIBRATION</button>
            
            <div class="panel-title" style="margin-top: 20px;">RECIPE MANAGEMENT (ADMIN ONLY)</div>
            <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                <select id="admin-recipe-select" style="font-size: 18px; padding: 5px; flex: 1;">
                    <!-- Populated dynamically -->
                </select>
                <button class="btn danger" onclick="deleteAdminRecipe()">DELETE</button>
            </div>
            
            <div class="panel-title" style="margin-top: 20px;">MAINTENANCE</div>
            <button class="btn" style="width: 100%; padding: 15px; margin-bottom: 10px;" onclick="window.HMI.UI.App.navigateTo('maintenance')">VIEW MAINTENANCE</button>
            <button class="btn" style="width: 100%; padding: 15px; margin-bottom: 10px;" onclick="window.HMI.UI.App.navigateTo('about')">ABOUT MACHINE</button>

            <div class="panel-title" style="margin-top: 20px;">SYSTEM UPDATE (OTA)</div>
            <button id="ota-update-btn" class="btn warning" style="width: 100%; padding: 15px; margin-bottom: 8px;" onclick="startOtaUpdate()">&#8635;&nbsp; UPDATE SYSTEM</button>
            <div id="ota-status" style="font-size: 14px; color: var(--dark-gray);">
                Delivers code <b>and AI model weights</b> from the update server, restarts containers (&lt;30 s) and reloads any new models. Inspection data in <code>./storage</code> is never touched.
            </div>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">BACK TO DASHBOARD</button>
    </div>
</div>
`;

function deleteAdminRecipe() {
    // Only allow if ENGINEER
    if (window.HMI.Context.get('CurrentUser') !== 'ENGINEER') {
        window.HMI.UI.PopupManager.showInfo("ACCESS DENIED", "You must be logged in as ENGINEER to delete recipes.", 3000);
        return;
    }

    const sel = document.getElementById('admin-recipe-select');
    if (sel && sel.value) {
        const recipeName = sel.value;
        if (window.HMI.Sim.Recipe.deleteRecipe(recipeName)) {
            window.HMI.UI.PopupManager.showInfo("DELETED", `Recipe '${recipeName}' has been deleted.`, 2000);
            refreshAdminRecipeList();
        }
    }
}

function refreshAdminRecipeList() {
    const sel = document.getElementById('admin-recipe-select');
    if (!sel) return;
    sel.innerHTML = '';
    const recipes = window.HMI.Sim.Recipe.getAvailableRecipes();
    recipes.forEach(r => {
        const opt = document.createElement('option');
        opt.value = r;
        opt.innerText = r;
        sel.appendChild(opt);
    });
}

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'settings') {
        refreshAdminRecipeList();
    }
});

// ============================================================
//  OTA SYSTEM UPDATE (Method A: Script-Based GitHub OTA)
//  Triggers ota_update.bat on the station PC via the local
//  backend. Data in ./storage is never touched by the update.
// ============================================================

const OTA_BACKEND_URL = 'http://localhost:8001';
let otaUpdateConfirmed = false;

function startOtaUpdate() {
    const pm = window.HMI.UI.PopupManager;
    if (!pm) return;

    // Engineer-only, same rule as recipe deletion on this screen.
    if (window.HMI.Context.get('CurrentUser') !== 'ENGINEER') {
        pm.showInfo("ACCESS DENIED", "You must be logged in as ENGINEER to perform system updates.", 3000);
        return;
    }

    otaUpdateConfirmed = false;
    pm.show(`
        <h1>SYSTEM UPDATE (OTA)</h1>
        <p style="font-size: 22px; text-align: left; line-height: 1.5;">
            Pulls the newest AI models &amp; system fixes from the update server<br>
            and restarts the inspection containers (<strong>&lt;30 seconds</strong>).<br><br>
            <span style="color: var(--status-green); font-weight: bold;">DATA SAFETY:</span>
            Inspection logs, reports and photos in <code>./storage</code><br>remain completely untouched.
        </p>
        <div style="display: flex; gap: 20px; justify-content: center;">
            <button class="btn danger" onclick="confirmOtaUpdate()">START UPDATE</button>
            <button class="btn" onclick="window.HMI.UI.PopupManager.hide()">CANCEL</button>
        </div>
    `, 'normal');
}

function confirmOtaUpdate() {
    const pm = window.HMI.UI.PopupManager;
    otaUpdateConfirmed = true;

    // Fire-and-forget launch: the backend opens the OTA console window
    // on the station PC with live progress. no-cors keeps this working
    // regardless of which port serves the HMI.
    try {
        fetch(OTA_BACKEND_URL + '/system-update', {
            method: 'POST',
            credentials: 'include',
            mode: 'no-cors'
        }).catch(() => { /* console window feedback instead */ });
    } catch (err) { /* ignore - guidance below covers offline backend */ }

    pm.showInfo(
        "UPDATE STARTED",
        "The OTA console has been launched on the station PC.<br>" +
        "Follow its progress there (~30 seconds).<br><br>" +
        "If no console appeared, double-click <code>ota_update.bat</code><br>in the system folder directly.",
        6000
    );

    const status = document.getElementById('ota-status');
    if (status) {
        status.innerHTML = '<b style="color: var(--status-green);">&#8635;</b> Update triggered at ' +
            new Date().toLocaleTimeString() + ' - see station PC console.';
    }
}
