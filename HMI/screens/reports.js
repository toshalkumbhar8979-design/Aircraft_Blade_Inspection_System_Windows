window.Screens['reports'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>INSPECTION REPORTS</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; gap: 20px;">
        <div class="panel" style="flex: 1; overflow-y: auto;">
            <table style="width: 100%; text-align: left; font-size: 20px; border-collapse: collapse;">
                <thead>
                    <tr style="border-bottom: 2px solid #555; color: var(--title-blue);">
                        <th style="padding: 10px;">Date/Time</th>
                        <th>Recipe</th>
                        <th>Result</th>
                        <th>Defects</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody id="reports-table-body">
                    <!-- Populated dynamically -->
                </tbody>
            </table>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('vision')">BACK TO VISION</button>
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">MAIN DASHBOARD</button>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'reports') {
        const tbody = document.getElementById('reports-table-body');
        if (!tbody) return;
        tbody.innerHTML = '';
        
        window.HMI.Sim.ReportDB = window.HMI.Sim.ReportDB || [];
        
        if (window.HMI.Sim.ReportDB.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="padding: 20px; text-align: center;">No inspection reports found. Run an inspection first.</td></tr>';
            return;
        }

        window.HMI.Sim.ReportDB.forEach(r => {
            const tr = document.createElement('tr');
            tr.style.borderBottom = "1px solid #333";
            const color = r.result === 'PASS' ? 'var(--status-green)' : 'var(--status-red)';
            
            tr.innerHTML = `
                <td style="padding: 15px;">${r.time}</td>
                <td>${r.recipe}</td>
                <td style="color: ${color}; font-weight: bold;">${r.result}</td>
                <td>${r.defects}</td>
                <td><button class="btn primary" onclick="window.HMI.UI.App.viewHistoricalReport('${r.id}')">REPORT</button></td>
            `;
            tbody.appendChild(tr);
        });
    }
});

window.HMI.UI = window.HMI.UI || {};
window.HMI.UI.App = window.HMI.UI.App || {};
window.HMI.UI.App.viewHistoricalReport = function(reportId) {
    const db = window.HMI.Sim.ReportDB || [];
    const report = db.find(r => r.id === reportId);
    
    if (report) {
        window.HMI.Context.update({
            InspectionResult: report.result,
            DefectCount: report.defects,
            ImagesCaptured: report.points,
            InspectionTime: report.inspectionTime || 0
        });
        window.HMI.UI.App.navigateTo('result');
    }
};
