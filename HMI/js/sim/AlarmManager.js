/**
 * AlarmManager.js
 */

window.HMI = window.HMI || {};
window.HMI.Sim = window.HMI.Sim || {};

class AlarmManager {
    constructor() {
        this.activeAlarms = [];
        this.eventLog = [];
        this.listeners = [];
    }

    subscribe(callback) {
        this.listeners.push(callback);
        callback(this.activeAlarms, this.eventLog);
    }

    notify() {
        this.listeners.forEach(cb => cb(this.activeAlarms, this.eventLog));
    }

    addAlarm(msg) {
        if (!this.activeAlarms.includes(msg)) {
            this.activeAlarms.push(msg);
            this.logEvent(`ALARM ACTIVE: ${msg}`);
            window.HMI.UI.PopupManager.showAlarmPopup(msg);
            this.notify();
        }
    }

    clearAlarm(msg) {
        const idx = this.activeAlarms.indexOf(msg);
        if (idx !== -1) {
            this.activeAlarms.splice(idx, 1);
            this.logEvent(`ALARM CLEARED: ${msg}`);
            this.notify();
        }
    }
    
    clearAll() {
        this.activeAlarms = [];
        this.logEvent("ALL ALARMS CLEARED BY OPERATOR");
        this.notify();
    }

    logEvent(msg) {
        const time = new Date().toLocaleTimeString();
        this.eventLog.unshift({ time, msg });
        if (this.eventLog.length > 200) this.eventLog.pop();
        this.notify();
    }
}

window.HMI.Sim.AlarmManager = new AlarmManager();
