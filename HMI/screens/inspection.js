window.Screens['inspection'] = `
<div class="screen-container">
    <div class="top-bar">
        <span id="insp-title">INSPECTION RUNNING</span>
        <span style="color: var(--status-green);">AUTO</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; gap: 20px;">
        <div class="panel">
            <div class="panel-title">CURRENT STATUS</div>
            <div style="font-size: 24px; font-weight: bold; margin-bottom: 20px;">
                Recipe: <span id="insp-recipe" style="color: var(--title-blue);"></span>
            </div>
            
            <div class="progress-container" style="height: 60px; margin-bottom: 20px;">
                <div class="progress-bar" id="insp-progress-bar"></div>
                <div class="progress-text" id="insp-progress-text">0%</div>
            </div>
            
            <div class="grid-2col" style="font-size: 20px;">
                <div>Point: <span id="insp-point" class="value">0 / 0</span></div>
                <div style="text-align: right;">Camera: <span style="color: var(--status-green); font-weight: bold;" id="insp-cam-status">READY</span></div>
            </div>
        </div>

        <div class="panel" style="flex: 1;">
            <div class="panel-title">LIVE AXIS DATA</div>
            <div class="grid-2col">
                <div class="data-row">
                    <span class="label">Z:</span>
                    <div class="data-box" id="insp-z">0.00</div>
                </div>
                <div class="data-row">
                    <span class="label">Rotary:</span>
                    <div class="data-box" id="insp-r">0.00</div>
                </div>
                <div class="data-row">
                    <span class="label">Tilt:</span>
                    <div class="data-box" id="insp-t">0.00</div>
                </div>
            </div>
        </div>
        
        <div style="display: flex; gap: 20px; justify-content: center;">
            <button class="btn danger" style="padding: 20px 50px; font-size: 28px;" onclick="window.HMI.Sim.PLC.triggerEstop()">EMERGENCY STOP</button>
        </div>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'inspection') {
        let lastCap = 0;
        
        window.HMI.Context.subscribe((state) => {
            const titleEl = document.getElementById('insp-title');
            if(titleEl) {
                if (state.MachineStatus === 'INSPECTION_SIDE_A') titleEl.innerText = "INSPECTION RUNNING - SIDE A";
                if (state.MachineStatus === 'INSPECTION_SIDE_B') titleEl.innerText = "INSPECTION RUNNING - SIDE B";
            }
            
            const rec = document.getElementById('insp-recipe');
            if (rec) rec.innerText = state.CurrentRecipe;

            const bar = document.getElementById('insp-progress-bar');
            const txt = document.getElementById('insp-progress-text');
            if (bar) bar.style.width = state.InspectionProgress + '%';
            if (txt) txt.innerText = state.InspectionProgress + '%';

            const el = document.getElementById('insp-point');
            if (el) el.innerText = state.CurrentPoint + ' / ' + state.TotalPoints;

            const zEl = document.getElementById('insp-z');
            const rEl = document.getElementById('insp-r');
            const tEl = document.getElementById('insp-t');
            
            if(zEl) zEl.innerText = state.Z_Position.toFixed(2);
            if(rEl) rEl.innerText = state.Rotary_Position.toFixed(2);
            if(tEl) tEl.innerText = state.Tilt_Position.toFixed(2);
            
            // Brief camera flashing effect simulated
            const camEl = document.getElementById('insp-cam-status');
            if (camEl && state.ImagesCaptured > lastCap) {
                lastCap = state.ImagesCaptured;
                camEl.innerText = "CAPTURING";
                camEl.style.color = "var(--status-yellow)";
                setTimeout(() => {
                    if (camEl) {
                        camEl.innerText = "READY";
                        camEl.style.color = "var(--status-green)";
                    }
                }, 100);
            }
        });
    }
});
