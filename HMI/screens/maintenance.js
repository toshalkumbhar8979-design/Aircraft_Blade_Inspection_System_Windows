window.Screens['maintenance'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>MAINTENANCE</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 1;" class="panel">
            <div class="panel-title">PREVENTATIVE MAINTENANCE</div>
            <ul style="font-size: 20px; line-height: 2; padding-left: 20px;">
                <li>Clean camera lens (Weekly) - <span style="color: var(--status-yellow);">Due in 2 days</span></li>
                <li>Lubricate Z-Axis ballscrew (Monthly) - <span style="color: var(--status-green);">OK</span></li>
                <li>Inspect safety door interlock (Monthly) - <span style="color: var(--status-green);">OK</span></li>
                <li>Verify E-Stop functionality (Weekly) - <span style="color: var(--status-green);">OK</span></li>
            </ul>
            <br>
            <button class="btn" style="padding: 10px 20px;">LOG MAINTENANCE</button>
        </div>
        
        <div style="flex: 1;" class="panel">
            <div class="panel-title">COMPONENT LIFETIME</div>
            <div class="data-row">
                <span class="label">Servo Power-on Hours:</span>
                <span class="value">4,120 h</span>
            </div>
            <div class="data-row">
                <span class="label">Total Cycles:</span>
                <span class="value">14,250</span>
            </div>
            <div class="data-row">
                <span class="label">Camera Trigger Count:</span>
                <span class="value">285,000</span>
            </div>
            <br>
            <button class="btn" style="padding: 10px 20px;">RESET LIFETIME COUNTERS</button>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('settings')">BACK TO SETTINGS</button>
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">DASHBOARD</button>
    </div>
</div>
`;
