window.Screens['about'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>ABOUT MACHINE</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
        <h1 style="font-size: 48px; color: var(--title-blue); margin-bottom: 20px;">BLADE INSPECTION STATION</h1>
        <h2 style="font-size: 32px; color: var(--dark-gray); margin-bottom: 40px;">Model: BIS-4000</h2>
        
        <div style="background: white; border: 2px solid #999; padding: 20px; font-size: 20px; text-align: left; line-height: 1.8; width: 600px;">
            <strong>Manufacturer:</strong> Automation Integrators Inc.<br>
            <strong>Serial Number:</strong> 298471-A<br>
            <strong>Date of Manufacture:</strong> July 2026<br>
            <strong>HMI Software Version:</strong> 1.0.4-beta<br>
            <strong>PLC Logic Version:</strong> 2.1.0<br>
            <strong>Support Contact:</strong> +1 (800) 555-0199
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('settings')">BACK TO SETTINGS</button>
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">DASHBOARD</button>
    </div>
</div>
`;
