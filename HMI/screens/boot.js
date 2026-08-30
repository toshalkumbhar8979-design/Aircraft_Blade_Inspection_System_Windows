window.Screens['boot'] = `
<div class="screen-container" style="background-color: black; color: #00ff00; padding: 40px; font-family: 'Courier New', Courier, monospace; font-size: 24px;">
    <div id="boot-text"></div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'boot') {
        const bootText = document.getElementById('boot-text');
        
        const lines = [
            "Delta Electronics DOP-107 Initializing...",
            "Loading OS... OK",
            "Power Applied to Vision PC... OK",
            "Windows Boot... OK",
            "Auto Login... OK",
            "Vision Service Starts... OK",
            "Docker Starts... OK",
            "AI Model Loads... OK",
            "Camera Connects... OK",
            "PLC Communication Established... OK",
            "Vision Ready... OK",
            "System Ready. Entering Homing Sequence."
        ];
        
        let i = 0;
        bootText.innerHTML = "";
        
        const interval = setInterval(() => {
            if (i < lines.length) {
                bootText.innerHTML += lines[i] + "<br>";
                i++;
            } else {
                clearInterval(interval);
                setTimeout(() => window.HMI.State.transition('AUTO_HOMING'), 1000);
            }
        }, 300); // 300ms delay between lines
    }
});
