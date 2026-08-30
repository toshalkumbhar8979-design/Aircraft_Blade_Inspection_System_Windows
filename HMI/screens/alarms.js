window.Screens['alarms'] = `
<div class="screen-container">
    <div class="top-bar" style="background-color: var(--status-red);">
        <span>ALARM MANAGEMENT</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; gap: 20px;">
        <div class="panel" style="border-color: var(--status-red);">
            <div class="panel-title" style="background-color: var(--status-red);">CURRENT ALARMS</div>
            <div id="active-alarm-list" style="font-size: 24px; font-weight: bold; color: var(--status-red); text-align: center; padding: 20px;">
                NO ACTIVE ALARMS
            </div>
            <div style="text-align: center;">
                <button class="btn" style="padding: 15px 40px;" onclick="window.HMI.Sim.AlarmManager.clearAll()">ACKNOWLEDGE ALL</button>
            </div>
        </div>
        
        <div class="panel" style="flex: 1; display: flex; flex-direction: column;">
            <div class="panel-title">EVENT LOG</div>
            <div style="flex: 1; overflow-y: auto; background: white; border: 1px solid #999;">
                <table style="width: 100%; border-collapse: collapse; font-size: 18px;">
                    <thead style="background: var(--button-gray); border-bottom: 2px solid #555;">
                        <tr>
                            <th style="padding: 10px; text-align: left; width: 150px;">Time</th>
                            <th style="padding: 10px; text-align: left;">Description</th>
                        </tr>
                    </thead>
                    <tbody id="alarm-history-list">
                        <!-- Populated dynamically -->
                    </tbody>
                </table>
            </div>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">BACK TO DASHBOARD</button>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'alarms') {
        window.HMI.Sim.AlarmManager.subscribe((active, history) => {
            const listEl = document.getElementById('active-alarm-list');
            if (listEl) {
                if (active.length > 0) {
                    listEl.innerHTML = active.join('<br>');
                    listEl.style.color = 'var(--status-red)';
                } else {
                    listEl.innerHTML = "NO ACTIVE ALARMS";
                    listEl.style.color = 'var(--status-green)';
                }
            }
            
            const historyList = document.getElementById('alarm-history-list');
            if (historyList) {
                historyList.innerHTML = "";
                history.forEach(evt => {
                    historyList.innerHTML += `
                        <tr style="border-bottom: 1px solid #ddd;">
                            <td style="padding: 10px;">${evt.time}</td>
                            <td style="padding: 10px; color: ${evt.msg.includes('ALARM ACTIVE') ? 'red' : 'black'};">${evt.msg}</td>
                        </tr>
                    `;
                });
            }
        });
    }
});
