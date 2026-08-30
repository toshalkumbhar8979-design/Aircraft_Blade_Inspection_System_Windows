window.Screens['dashboard'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>MAIN DASHBOARD</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <!-- Left: Mimic & Kinematics -->
        <div style="flex: 1.5; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel" style="flex: 1; padding: 0;">
                <div class="mimic-container"></div>
            </div>
            <div class="panel">
                <div class="grid-3col" style="text-align: center;">
                    <div><span class="label">Z Axis</span><div class="data-box" id="dash-z">0.00</div></div>
                    <div><span class="label">Rotary</span><div class="data-box" id="dash-r">0.00</div></div>
                    <div><span class="label">Tilt</span><div class="data-box" id="dash-t">0.00</div></div>
                </div>
            </div>
        </div>

        <!-- Center: Status & Controls -->
        <div style="flex: 1.5; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel">
                <div class="panel-title">MACHINE STATUS</div>
                <div class="grid-2col">
                    <div>
                        <span class="label">State:</span><br>
                        <span class="value" id="dash-state">Ready</span>
                    </div>
                    <div>
                        <span class="label">Current Recipe:</span><br>
                        <span class="value" id="dash-recipe" style="color: var(--title-blue);">None</span>
                    </div>
                    <div>
                        <span class="label">Inspection Progress:</span><br>
                        <span class="value" id="dash-progress">0%</span>
                    </div>
                    <div>
                        <span class="label">Current Point:</span><br>
                        <span class="value" id="dash-point">0 / 0</span>
                    </div>
                </div>
            </div>
            
            <div class="panel" style="display: flex; gap: 10px; padding: 10px; background: #ddd; flex: 1;">
                <button class="btn primary" style="flex: 1; height: 100%;" onclick="window.HMI.UI.App.navigateTo('homing')">HOME MACHINE</button>
                <button class="btn success" style="flex: 1; height: 100%;" onclick="startMainInspection()">START</button>
                <button class="btn danger" style="flex: 1; height: 100%;" onclick="stopMainInspection()">STOP</button>
            </div>
        </div>

        <!-- Right Column: Navigation -->
        <div style="flex: 1; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel" style="flex: 1; display: flex; flex-direction: column; gap: 12px; padding-bottom: 15px;">
                <div class="panel-title" style="text-align: center; margin-bottom: 5px;">NAVIGATION</div>
                <button class="btn" style="flex: 1; padding: 5px; font-size: 18px;" onclick="window.HMI.UI.App.navigateTo('recipe')">RECIPE<br>MANAGEMENT</button>
                <button class="btn" style="flex: 1; padding: 5px; font-size: 18px;" onclick="window.HMI.State.transition('MANUAL_MODE')">MANUAL<br>MODE</button>
                <button class="btn" style="flex: 1; padding: 5px; font-size: 18px;" onclick="window.HMI.UI.App.navigateTo('vision')">VISION<br>STATUS</button>
                <button class="btn warning" style="flex: 1; padding: 5px; font-size: 18px;" onclick="window.HMI.UI.App.navigateTo('alarms')">ALARM<br>SCREEN</button>
                <button class="btn" style="flex: 1; padding: 5px; font-size: 18px;" onclick="window.HMI.UI.App.navigateTo('settings')">SETTINGS</button>
            </div>
        </div>
    </div>
</div>
`;

function startMainInspection() {
    if (window.HMI.Context.get('CurrentRecipe') === "None") {
        window.HMI.UI.PopupManager.showInfo("ERROR", "No recipe selected.", 3000);
        return;
    }
    window.HMI.State.transition('WAITING_FOR_BLADE');
}

function stopMainInspection() {
    window.HMI.Sim.Recipe.stopInspection();
    window.HMI.State.transition('READY');
}

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'dashboard') {
        window.HMI.Context.subscribe((state) => {
            const stateEl = document.getElementById('dash-state');
            const recipeEl = document.getElementById('dash-recipe');
            const progEl = document.getElementById('dash-progress');
            const ptEl = document.getElementById('dash-point');
            const zEl = document.getElementById('dash-z');
            const rEl = document.getElementById('dash-r');
            const tEl = document.getElementById('dash-t');
            
            if(stateEl) stateEl.innerText = state.MachineStatus.replace(/_/g, ' ');
            if(recipeEl) recipeEl.innerText = state.CurrentRecipe;
            if(progEl) progEl.innerText = state.InspectionProgress + '%';
            if(ptEl) ptEl.innerText = state.CurrentPoint + ' / ' + state.TotalPoints;
            if(zEl) zEl.innerText = state.Z_Position.toFixed(2);
            if(rEl) rEl.innerText = state.Rotary_Position.toFixed(2);
            if(tEl) tEl.innerText = state.Tilt_Position.toFixed(2);
        });
    }
});
