window.Screens['processing'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>IMAGE PROCESSING</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
        <h1 style="font-size: 48px; color: var(--title-blue); margin-bottom: 30px;">PROCESSING IMAGES...</h1>
        <div class="progress-container" style="width: 600px; height: 50px;">
            <div class="progress-bar" style="width: 100%; background-color: var(--title-blue); animation: scan 1s infinite alternate;"></div>
            <div class="progress-text">ANALYZING AI INFERENCE</div>
        </div>
        <p style="margin-top: 30px; font-size: 24px; color: var(--dark-gray);">Please wait while the Docker vision container analyzes the dataset.</p>
    </div>
</div>
<style>
@keyframes scan {
    0% { background-color: var(--title-blue); }
    100% { background-color: #00ccff; }
}
</style>
`;
