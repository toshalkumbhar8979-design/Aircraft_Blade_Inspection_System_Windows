window.Screens['result'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>INSPECTION RESULT</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 1.5; display: flex; flex-direction: column; gap: 10px;">
            <div class="panel" style="flex: 1; padding: 10px; display: flex; justify-content: center; align-items: center; background: #000; border: 2px solid #555;">
                <svg viewBox="0 0 400 200" style="width: 100%; height: 100%;">
                    <!-- Simulated Blade Image -->
                    <rect x="50" y="80" width="300" height="40" fill="#a0a0a0" />
                    <path d="M350 80 L380 100 L350 120 Z" fill="#a0a0a0" />
                    <!-- Defect overlays injected here -->
                    <g id="res-defect-boxes"></g>
                </svg>
            </div>
            <div class="grid-2col" style="text-align: center; font-size: 20px;">
                <div class="panel">Images: <br><span id="res-images" class="value">0</span></div>
                <div class="panel">Time: <br><span id="res-time" class="value">12.4s</span></div>
            </div>
        </div>

        <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
            <div id="res-status-banner" style="font-size: 64px; font-weight: bold; text-align: center; padding: 20px 10px; margin-bottom: 10px; border: 4px solid black;">
                PASS
            </div>
            <div style="font-size: 24px; text-align: center; margin-bottom: 20px;">
                Defects Found: <span id="res-defects" class="value" style="color: var(--status-red);">0</span>
            </div>
            
            <button class="btn primary" style="height: 80px;" onclick="window.HMI.State.transition('READY'); window.HMI.UI.App.navigateTo('dashboard');">RETURN HOME</button>
            <button class="btn success" style="height: 80px;" onclick="window.HMI.State.transition('WAITING_FOR_BLADE')">START NEXT</button>
        </div>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'result') {
        const banner = document.getElementById('res-status-banner');
        const defects = document.getElementById('res-defects');
        const imgs = document.getElementById('res-images');
        const boxes = document.getElementById('res-defect-boxes');
        
        const state = window.HMI.Context.state;

        if (banner) {
            const res = state.InspectionResult;
            banner.innerText = res;
            if (res === 'PASS') {
                banner.style.backgroundColor = 'var(--status-green)';
                banner.style.color = 'black';
                banner.style.borderColor = 'black';
            } else {
                banner.style.backgroundColor = 'var(--status-red)';
                banner.style.color = 'white';
                banner.style.borderColor = 'darkred';
            }
        }
        
        if (defects) defects.innerText = state.DefectCount;
        if (imgs) imgs.innerText = state.ImagesCaptured;
        
        const timeEl = document.getElementById('res-time');
        if (timeEl) {
            timeEl.innerText = (state.InspectionTime || 0) + 's';
        }
        
        if (boxes) {
            boxes.innerHTML = '';
            for(let i=0; i<state.DefectCount; i++) {
                const x = 60 + Math.random() * 280;
                const y = 85 + Math.random() * 20;
                boxes.innerHTML += `<rect x="${x}" y="${y}" width="15" height="15" fill="none" stroke="red" stroke-width="2" />`;
                boxes.innerHTML += `<text x="${x}" y="${y-5}" fill="red" font-size="10">DEFECT</text>`;
            }
        }
    }
});
