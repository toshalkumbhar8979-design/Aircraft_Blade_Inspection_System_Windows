window.Screens['homing'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>INITIALIZATION</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
        <h1 style="font-size: 48px; margin-bottom: 20px;">MACHINE NOT HOMED</h1>
        <p style="font-size: 24px; margin-bottom: 40px; color: var(--dark-gray);">Axes must be referenced before operation can begin.</p>
        
        <div style="background: white; padding: 20px; border: 2px solid #555; margin-bottom: 40px; text-align: left; width: 400px; font-size: 20px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Z Axis:</span> <span id="homing-z-val" class="value">0.00</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>Rotary Axis:</span> <span id="homing-r-val" class="value">0.00</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
                <span>Tilt Axis:</span> <span id="homing-t-val" class="value">0.00</span>
            </div>
        </div>

        <div style="display: flex; gap: 20px; justify-content: center;">
            <button class="btn primary" id="btn-start-home" style="font-size: 32px; padding: 30px 60px;" onclick="triggerHome()">
                HOME MACHINE
            </button>
            <button class="btn" id="btn-cancel-home" style="font-size: 32px; padding: 30px 60px;" onclick="window.HMI.State.transition('READY'); window.HMI.UI.App.navigateTo('dashboard');">
                CANCEL
            </button>
        </div>
        <div id="homing-status" style="margin-top: 20px; font-size: 28px; font-weight: bold; color: var(--status-yellow);"></div>
    </div>
</div>
`;

function triggerHome() {
    document.getElementById('btn-start-home').disabled = true;
    const statusEl = document.getElementById('homing-status');
    if (statusEl) {
        statusEl.innerText = "HOMING IN PROGRESS...";
        statusEl.style.color = "var(--title-blue)";
    }
    
    window.HMI.Hardware.homeMachine(() => {
        window.HMI.Sim.AlarmManager.logEvent("Machine Homed");
        window.HMI.State.transition('READY');
        window.HMI.UI.App.navigateTo('dashboard');
    });
}

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'homing') {
        window.HMI.Context.subscribe((state) => {
            const zEl = document.getElementById('homing-z-val');
            const rEl = document.getElementById('homing-r-val');
            const tEl = document.getElementById('homing-t-val');
            
            if (zEl) zEl.innerText = state.Z_Position.toFixed(2);
            if (rEl) rEl.innerText = state.Rotary_Position.toFixed(2);
            if (tEl) tEl.innerText = state.Tilt_Position.toFixed(2);
        });
    }
});
