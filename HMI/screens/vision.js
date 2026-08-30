window.Screens['vision'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>VISION SYSTEM STATUS</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 1;" class="panel">
            <div class="panel-title">SYSTEM HEALTH</div>
            <div class="grid-2col" style="margin-bottom: 20px;">
                <div class="indicator" id="vis-cam"><div class="indicator-light"></div> CAMERA CONN.</div>
                <div class="indicator" id="vis-docker"><div class="indicator-light"></div> DOCKER RUNNING</div>
                <div class="indicator on"><div class="indicator-light"></div> AI MODEL LOADED</div>
                <div class="indicator on"><div class="indicator-light"></div> COMM HEALTHY</div>
            </div>
            
            <div class="panel-title">DIAGNOSTICS</div>
            <div class="data-row">
                <span class="label">Storage Available:</span>
                <span class="value" style="color: var(--status-green);">84% (420 GB)</span>
            </div>
            <div class="data-row">
                <span class="label">Total Images Captured:</span>
                <span class="value" id="vis-tot-imgs">0</span>
            </div>
            <div class="data-row">
                <span class="label">Last Insp. Time:</span>
                <span class="value">4.2s</span>
            </div>
        </div>
        
        <div style="flex: 1; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel" style="flex: 1; display: flex; align-items: center; justify-content: center; background: #000;">
                <div style="color: #00ff00; border: 2px solid #00ff00; padding: 20px; font-family: monospace;">
                    SIMULATED CAMERA FEED<br>
                    READY
                </div>
            </div>
            <div class="grid-2col" style="gap: 10px;">
                <button class="btn primary" style="padding: 10px;" onclick="window.HMI.UI.App.navigateTo('reports')">VIEW REPORTS</button>
                <button class="btn" style="padding: 10px;" onclick="window.HMI.Hardware.triggerCamera()">TRIGGER CAM</button>
                <button class="btn" style="padding: 10px;">CALIBRATE</button>
                <button class="btn" style="padding: 10px;">CLEAR LOGS</button>
            </div>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">BACK</button>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'vision') {
        const setIndicator = (id, status, okValue) => {
            const el = document.getElementById(id);
            if(el) {
                el.className = 'indicator';
                if(status === okValue) {
                    el.classList.add('on');
                } else {
                    el.classList.add('error');
                }
            }
        };

        window.HMI.Context.subscribe((state) => {
            setIndicator('vis-cam', state.CameraStatus, 'Online');
            setIndicator('vis-docker', state.DockerStatus, 'Running');
            
            const imgs = document.getElementById('vis-tot-imgs');
            if(imgs) imgs.innerText = state.ImagesCaptured;
        });
    }
});
