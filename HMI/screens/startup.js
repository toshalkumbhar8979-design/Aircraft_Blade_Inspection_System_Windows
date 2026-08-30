window.Screens['startup'] = `
<div class="screen-container" style="background-color: var(--title-blue); color: white; justify-content: center; align-items: center;" onclick="startBootSequence()">
    <div style="text-align: center;">
        <h1 id="hmi-header-title" style="font-size: 64px; margin-bottom: 20px; cursor: default;">BLADE INSPECTION STATION</h1>
        <h2 style="color: #aaccff; font-size: 32px; margin-bottom: 60px;">DELTA DOP-107 DIGITAL TWIN V5</h2>
        <div class="btn primary" style="font-size: 28px; padding: 20px 40px; border-color: white; animation: pulse 2s infinite;">TOUCH SCREEN TO START</div>
    </div>
</div>
<style>
@keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
}
</style>
`;

function startBootSequence() {
    window.HMI.UI.App.navigateTo('boot');
}
