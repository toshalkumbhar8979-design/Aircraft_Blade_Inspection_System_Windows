window.Screens['fault'] = `
<div class="screen-container">
    <div class="top-bar" style="background-color: var(--status-red);">
        <span>MACHINE FAULT</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
        <h1 style="font-size: 64px; color: var(--status-red); margin-bottom: 20px;">SYSTEM FAULT</h1>
        <div style="font-size: 28px; font-weight: bold; margin-bottom: 40px;" id="fault-msg">
            Unknown Error Occurred
        </div>
        <div style="display: flex; gap: 20px;">
            <button class="btn primary" style="padding: 20px 40px; font-size: 24px;" onclick="navigateTo('alarms')">VIEW ALARMS</button>
            <button class="btn" style="padding: 20px 40px; font-size: 24px;" onclick="window.HMI.UI.App.navigateTo('dashboard')">DASHBOARD</button>
        </div>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'fault') {
        const msg = document.getElementById('fault-msg');
        if (msg && PLCTags.ActiveAlarmMessage) {
            msg.innerText = PLCTags.ActiveAlarmMessage;
        }
    }
});
