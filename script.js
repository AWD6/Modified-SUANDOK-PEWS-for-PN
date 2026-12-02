// --- 1. ข้อมูลกลุ่มอายุ ---
const ageGroups = [
    { id: 'newborn',    name: 'Newborn',    ageRange: 'แรกเกิด-1 เดือน',        heartRate: { min: 120, max: 160 }, respiratoryRate: { min: 30, max: 60 } },
    { id: 'infant',     name: 'Infant',     ageRange: '1-12 เดือน',             heartRate: { min: 80,  max: 140 }, respiratoryRate: { min: 35, max: 50 } },
    { id: 'toddler',    name: 'Toddler',    ageRange: '13 เดือน - 3 ปี',        heartRate: { min: 70,  max: 130 }, respiratoryRate: { min: 25, max: 40 } },
    { id: 'preschool',  name: 'Preschool',  ageRange: '4-6 ปี',                 heartRate: { min: 70,  max: 120 }, respiratoryRate: { min: 20, max: 30 } },
    { id: 'schoolage',  name: 'School age', ageRange: '7-12 ปี',                heartRate: { min: 70,  max: 110 }, respiratoryRate: { min: 20, max: 30 } },
    { id: 'adolescent', name: 'Adolescent', ageRange: '13-15 ปี',               heartRate: { min: 60,  max: 100 }, respiratoryRate: { min: 20, max: 30 } }
];

// --- 2. ตัวเลือกพฤติกรรม ---
const behaviorOptions = [
    { score: 0, label: "Alert, Reactive to Stimuli" },
    { score: 1, label: "หลับ (ปลุกตื่น)" },
    { score: 2, label: "ร้องไห้งอแง พักไม่ได้" },
    { score: 3, label: "ซึม/สับสน หรือ ตอบสนองต่อการกระตุ้นความปวดลดลง" }
];

// --- 3. Google Form Config ---
const GOOGLE_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScyj9izfifLzdbCFd9TmaisQFGADhHIuRjaeqeIbopi5CgLOQ/formResponse';

// --- 4. State Management ---
let state = {
    ageGroup: null,
    temperatureValue: '',
    temperatureScore: 0,
    behaviorScore: null,
    cardiovascularScore: 0,
    respiratoryScore: 0,
    additionalRisk: false,
    hn: '',
    location: '',
    locationOther: '',
    nursingNotes: '',
    symptomsChanged: 'no',
    transferDestination: '',
    transferDestinationOther: '',
    prValue: '',
    rrValue: '',
    sbpValue: '',
    dbpValue: '',
    skinColor: '',
    crt: '',
    retraction: '',
    fio2: '',
    o2: '',
    spo2: '',
    chdType: '',
    chdAlertScore: 0,
    chdAlertMessage: '',
    palsEnabled: false,
    records: [],
    parentRecordId: null,
    isReassessment: false,
    termCondition: null,
    details: { temp: '', cardio: '', resp: '' }
};

let isSavingRecord = false;
const submittedRecordIds = new Set();
const ROOM_PREFERENCES_KEY = 'pewsPnRoomPreferences';

const LOCATION_UNITS = [
    { unit: 'หน่วยที่ 1', color: '#4f46e5', rooms: ['OPD 1', 'OPD 10', 'Telemedicine'] },
    { unit: 'หน่วยที่ 2', color: '#2563eb', rooms: ['OPD 3', 'OPD 4', 'ODS'] },
    { unit: 'หน่วยที่ 3', color: '#0284c7', rooms: ['OPD 6', 'OPD 7', 'Retina'] },
    { unit: 'หน่วยที่ 4', color: '#0d9488', rooms: ['OPD 9', 'OPD 21', 'PCU', 'OPD เฉพาะทางนอกเวลา', 'NCDs'] },
    { unit: 'หน่วยที่ 5', color: '#16a34a', rooms: ['OPD 22', 'OPD 23', 'OPD 26'] },
    { unit: 'หน่วยที่ 6', color: '#65a30d', rooms: ['OPD 101', 'รังสีรักษา', 'Ostomy'] },
    { unit: 'หน่วยที่ 7', color: '#ca8a04', rooms: ['EID complex'] },
    { unit: 'หน่วยที่ 8', color: '#d97706', rooms: ['OPD 27', 'OPD 28', 'OPD 29'] },
    { unit: 'หน่วยผ่าตัดเล็ก', color: '#ea580c', rooms: ['OR Minor ชั้น 3', 'OR Minor ชั้น 10', 'OPD 2'] },
    { unit: 'ฉุกเฉิน', color: '#dc2626', rooms: ['ER', 'OPD นอกเวลา'] },
    { unit: 'สังเกตอาการ', color: '#e11d48', rooms: ['หอผู้ป่วยสังเกตอาการ'] },
    { unit: 'เคมีบำบัด', color: '#7c3aed', rooms: ['ห้องให้ยาเคมีบำบัด', 'OPD 24', 'OPD 110', 'EKG'] },
    { unit: 'บริการแพทย์ฉุกเฉิน', color: '#c026d3', rooms: ['EMS', 'Refer', 'Injection Room', 'Dressing Room', 'CSC', 'จุด Triage'] },
    { unit: 'อื่นๆ', color: '#64748b', rooms: ['อื่นๆ'] }
];

let activePickerMode = 'location';

function findUnitByRoom(roomName) {
    if (!roomName) return null;
    return LOCATION_UNITS.find(group => group.rooms.includes(roomName)) || null;
}

function updateLocationTrigger(mode) {
    const isTransfer = mode === 'transfer';
    const value = isTransfer ? state.transferDestination : state.location;
    const btn = document.getElementById(isTransfer ? 'transfer-picker-trigger' : 'location-picker-trigger');
    const unitEl = document.getElementById(isTransfer ? 'transfer-trigger-unit' : 'location-trigger-unit');
    const textEl = document.getElementById(isTransfer ? 'transfer-trigger-text' : 'location-trigger-text');
    const actionEl = document.getElementById(isTransfer ? 'transfer-trigger-action' : 'location-trigger-action');
    if (!btn || !unitEl || !textEl || !actionEl) return;

    if (value) {
        const group = findUnitByRoom(value);
        btn.classList.add('has-value');
        textEl.textContent = value === 'อื่นๆ' && isTransfer ? 'อื่นๆ (ระบุ)' : value;
        textEl.classList.remove('is-placeholder');
        actionEl.textContent = 'เปลี่ยน';
        if (group) {
            unitEl.textContent = group.unit;
            unitEl.hidden = false;
        } else {
            unitEl.hidden = true;
        }
    } else {
        btn.classList.remove('has-value');
        textEl.textContent = isTransfer ? 'แตะเพื่อเลือกสถานที่ส่งต่อ' : 'แตะเพื่อเลือกห้องตรวจ / หน่วยตรวจ';
        textEl.classList.add('is-placeholder');
        actionEl.textContent = 'เลือก';
        unitEl.hidden = true;
    }
}

function applyLocationSelection(mode, value) {
    const isTransfer = mode === 'transfer';
    const selectId = isTransfer ? 'transfer-destination-select' : 'location-select';
    const otherId = isTransfer ? 'transfer-destination-other' : 'location-other';
    const selectEl = document.getElementById(selectId);
    const otherEl = document.getElementById(otherId);

    if (isTransfer) {
        state.transferDestination = value;
        if (value !== 'อื่นๆ') {
            state.transferDestinationOther = '';
            if (otherEl) otherEl.value = '';
        }
    } else {
        state.location = value;
        if (value !== 'อื่นๆ') {
            state.locationOther = '';
            if (otherEl) otherEl.value = '';
        }
    }

    if (selectEl) selectEl.value = value;
    if (otherEl) {
        otherEl.style.display = value === 'อื่นๆ' ? 'block' : 'none';
        if (value === 'อื่นๆ') setTimeout(() => otherEl.focus(), 60);
    }

    updateLocationTrigger(mode);
    saveRoomPreferences();
}

function renderLocationPicker(query = '') {
    const list = document.getElementById('location-picker-list');
    if (!list) return;
    const normalized = query.trim().toLowerCase();
    const currentValue = activePickerMode === 'transfer' ? state.transferDestination : state.location;

    const filteredGroups = LOCATION_UNITS.map(group => {
        const unitMatch = group.unit.toLowerCase().includes(normalized);
        const rooms = normalized && !unitMatch
            ? group.rooms.filter(room => room.toLowerCase().includes(normalized))
            : group.rooms;
        return { ...group, rooms };
    }).filter(group => group.rooms.length > 0);

    if (filteredGroups.length === 0) {
        list.innerHTML = '<div class="picker-empty">ไม่พบห้องตรวจที่ค้นหา</div>';
        return;
    }

    list.innerHTML = filteredGroups.map(group => `
        <div class="picker-unit-group">
            <div class="picker-unit-header">
                <span class="picker-unit-dot" style="background: ${group.color};"></span>
                <span class="picker-unit-title">${group.unit}</span>
            </div>
            <div class="picker-room-grid">
                ${group.rooms.map(room => {
                    const isSelected = room === currentValue;
                    const displayLabel = (room === 'อื่นๆ' && activePickerMode === 'transfer') ? 'อื่นๆ (ระบุ)' : room;
                    return `<button type="button" class="picker-room-btn${isSelected ? ' is-selected' : ''}" data-room="${room.replace(/"/g, '&quot;')}">${isSelected ? '<span class="picker-check">✓</span>' : ''}${displayLabel}</button>`;
                }).join('')}
            </div>
        </div>
    `).join('');

    list.querySelectorAll('.picker-room-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            applyLocationSelection(activePickerMode, btn.dataset.room);
            closeLocationPicker();
        });
    });
}

function openLocationPicker(mode) {
    activePickerMode = mode;
    const modal = document.getElementById('location-picker-modal');
    const title = document.getElementById('location-picker-title');
    const searchInput = document.getElementById('location-search-input');
    if (!modal) return;

    modal.classList.toggle('is-transfer-mode', mode === 'transfer');
    if (title) title.textContent = mode === 'transfer' ? 'เลือกสถานที่ส่งต่อ' : 'เลือกสถานที่การประเมิน';
    if (searchInput) searchInput.value = '';

    renderLocationPicker('');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
}

function closeLocationPicker() {
    const modal = document.getElementById('location-picker-modal');
    if (!modal) return;
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    const transferModal = document.getElementById('transfer-modal');
    if (!transferModal || transferModal.style.display !== 'flex') {
        document.body.classList.remove('modal-open');
    }
}

function restoreRoomPreferences() {
    try {
        const savedPreferences = JSON.parse(localStorage.getItem(ROOM_PREFERENCES_KEY) || '{}');
        state.location = savedPreferences.location || '';
        state.locationOther = savedPreferences.locationOther || '';
        state.transferDestination = savedPreferences.transferDestination || '';
        state.transferDestinationOther = savedPreferences.transferDestinationOther || '';
    } catch (error) {
        console.warn('Unable to restore room preferences:', error);
    }

    document.getElementById('location-select').value = state.location;
    document.getElementById('location-other').value = state.locationOther;
    document.getElementById('location-other').style.display = state.location === 'อื่นๆ' ? 'block' : 'none';
    document.getElementById('transfer-destination-select').value = state.transferDestination;
    document.getElementById('transfer-destination-other').value = state.transferDestinationOther;
    document.getElementById('transfer-destination-other').style.display = state.transferDestination === 'อื่นๆ' ? 'block' : 'none';
    updateLocationTrigger('location');
    updateLocationTrigger('transfer');
}

function saveRoomPreferences() {
    try {
        localStorage.setItem(ROOM_PREFERENCES_KEY, JSON.stringify({
            location: state.location,
            locationOther: state.locationOther,
            transferDestination: state.transferDestination,
            transferDestinationOther: state.transferDestinationOther
        }));
    } catch (error) {
        console.warn('Unable to save room preferences:', error);
    }
}

function openTransferModal() {
    const modal = document.getElementById('transfer-modal');
    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('transfer-launcher').setAttribute('aria-expanded', 'true');
    document.body.classList.add('modal-open');
}

function closeTransferModal() {
    const modal = document.getElementById('transfer-modal');
    if (!modal) return;
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    document.getElementById('transfer-launcher').setAttribute('aria-expanded', 'false');
    document.body.classList.remove('modal-open');
}

document.addEventListener('DOMContentLoaded', function() {
    loadRecords();
    restoreRoomPreferences();
    renderAgeGrid();
    renderBehaviorGrid();
    renderRecords();
    updateTotalScore();

    const transferSection = document.getElementById('transfer-section');
    document.getElementById('transfer-modal-body').prepend(transferSection);
    transferSection.hidden = false;

    document.getElementById('transfer-launcher').addEventListener('click', openTransferModal);
    document.getElementById('transfer-modal-close').addEventListener('click', closeTransferModal);
    document.getElementById('transfer-modal').addEventListener('click', (e) => {
        if (e.target.id === 'transfer-modal') closeTransferModal();
    });

    document.getElementById('location-picker-trigger').addEventListener('click', () => openLocationPicker('location'));
    document.getElementById('transfer-picker-trigger').addEventListener('click', () => openLocationPicker('transfer'));
    document.getElementById('location-picker-close').addEventListener('click', closeLocationPicker);
    document.getElementById('location-picker-modal').addEventListener('click', (e) => {
        if (e.target.id === 'location-picker-modal') closeLocationPicker();
    });
    document.getElementById('location-search-input').addEventListener('input', (e) => {
        renderLocationPicker(e.target.value);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (document.getElementById('location-picker-modal').style.display === 'flex') {
                closeLocationPicker();
            } else if (document.getElementById('transfer-modal').style.display === 'flex') {
                closeTransferModal();
            }
        }
    });

    // Event Listeners
    document.getElementById('hn-input-top').addEventListener('input', (e) => state.hn = e.target.value);
    
    document.getElementById('location-select').addEventListener('change', (e) => {
        applyLocationSelection('location', e.target.value);
    });
    document.getElementById('location-other').addEventListener('input', (e) => {
        state.locationOther = e.target.value;
        saveRoomPreferences();
    });

    // Temperature
    document.getElementById('temp-input').addEventListener('input', (e) => {
        state.temperatureValue = e.target.value;
        calculateTemperatureScore();
    });

    // Cardiovascular
    document.getElementById('pr-input').addEventListener('input', (e) => {
        state.prValue = e.target.value;
        calculateCardiovascularScore();
    });
    document.getElementById('sbp-input').addEventListener('input', (e) => state.sbpValue = e.target.value);
    document.getElementById('dbp-input').addEventListener('input', (e) => state.dbpValue = e.target.value);

    setupOptionButtons('skin-color-options', (val) => { state.skinColor = val; calculateCardiovascularScore(); });
    setupOptionButtons('crt-options', (val) => { state.crt = val; calculateCardiovascularScore(); });

    // Respiratory
    document.getElementById('rr-input').addEventListener('input', (e) => {
        state.rrValue = e.target.value;
        calculateRespiratoryScore();
    });
    document.getElementById('spo2-input').addEventListener('input', (e) => {
        state.spo2 = e.target.value;
        calculateRespiratoryScore();
        checkCyanoticCHDCondition();
    });

    setupOptionButtons('retraction-options', (val) => { state.retraction = val; calculateRespiratoryScore(); });
    setupOptionButtons('fio2-options', (val) => { state.fio2 = val; calculateRespiratoryScore(); });
    setupOptionButtons('o2-options', (val) => { state.o2 = val; calculateRespiratoryScore(); });

    // Term / Preterm
    setupOptionButtons('term-options', (val) => {
        state.termCondition = val;
        calculateRespiratoryScore();
    });

    // Risk & Buttons
    document.getElementById('additional-risk').addEventListener('change', (e) => {
        state.additionalRisk = e.target.checked;
        updateTotalScore();
    });

    document.getElementById('pals-button').addEventListener('click', (e) => {
        state.palsEnabled = !state.palsEnabled;
        e.target.classList.toggle('active', state.palsEnabled);
    });

    // CHD
    document.getElementById('chd-btn').addEventListener('click', () => { document.getElementById('chd-modal').style.display = 'flex'; });
    document.getElementById('modal-close').addEventListener('click', () => { document.getElementById('chd-modal').style.display = 'none'; });
    
    document.querySelectorAll('.chd-option-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const type = this.dataset.chd;
            state.chdType = type;
            const display = document.getElementById('chd-selected');
            display.style.display = 'block';
            display.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; background:#f5f3ff; padding:0.75rem; border-radius:0.5rem; border:1px solid #8b5cf6;">
                    <span style="color:#7c3aed; font-weight:bold;">${type === 'acyanotic' ? '○ Acyanotic CHD' : '● Cyanotic CHD'}</span> 
                    <button class="chd-cancel-btn" onclick="clearCHD()">ยกเลิก</button>
                </div>`;
            document.getElementById('chd-modal').style.display = 'none';
            checkCyanoticCHDCondition();
        });
    });

    document.getElementById('nursing-notes').addEventListener('input', (e) => state.nursingNotes = e.target.value);

    // Transfer
    document.getElementById('transfer-destination-select').addEventListener('change', (e) => {
        applyLocationSelection('transfer', e.target.value);
    });
    document.getElementById('transfer-destination-other').addEventListener('input', (e) => {
        state.transferDestinationOther = e.target.value;
        saveRoomPreferences();
    });

    document.querySelector('.btn-transfer').addEventListener('click', () => {
        if (!state.transferDestination) { alert('กรุณาเลือกสถานที่ส่งต่อ'); return; }
        saveRecord('Transfer');
    });

    // CHANGE: reset now calls resetForm() + scrolls to top instead of reloading
    document.querySelector('.btn-reset').addEventListener('click', () => {
        resetForm();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.querySelectorAll('.symptom-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.symptom-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            state.symptomsChanged = this.dataset.value;
            updateTotalScore(); 
        });
    });
});

function setupOptionButtons(containerId, callback) {
    document.querySelectorAll(`#${containerId} .option-btn`).forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll(`#${containerId} .option-btn`).forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            callback(this.dataset.value);
        });
    });
}

function clearCHD() {
    state.chdType = '';
    document.getElementById('chd-selected').style.display = 'none';
    checkCyanoticCHDCondition();
}

function getDetailClass(currentScore, targetScore) {
    return (currentScore === targetScore) ? `highlight-score-${targetScore}` : 'highlight-normal';
}

window.showDetail = function(type) {
    const modal = document.getElementById('detail-modal');
    const content = document.getElementById('detail-content');
    const title = document.getElementById('detail-title');
    let headerText = "รายละเอียดคะแนน";
    if (type === 'temp')  headerText = "เกณฑ์คะแนน: อุณหภูมิร่างกาย";
    if (type === 'cardio') headerText = "เกณฑ์คะแนน: ระบบไหลเวียนโลหิต";
    if (type === 'resp')  headerText = "เกณฑ์คะแนน: ระบบทางเดินหายใจ";
    title.innerText = headerText;
    content.innerHTML = state.details[type] || "กรุณากรอกข้อมูลเพื่อดูรายละเอียด";
    modal.style.display = 'flex';
};

window.closeDetailModal = function() {
    document.getElementById('detail-modal').style.display = 'none';
};

// --- Scoring Logic ---

function calculateTemperatureScore() {
    const temp = parseFloat(state.temperatureValue);
    let score = 0;
    if (!isNaN(temp)) {
        if (temp >= 39.0)                         { score = 2; }
        else if (temp >= 37.6 && temp <= 38.9)   { score = 1; }
        else if (temp >= 36.5 && temp <= 37.5)   { score = 0; }
        else if (temp < 36.0)                     { score = 1; }
        else                                       { score = 0; } // 36.0 - 36.4
    }
    state.details.temp = `
        <p><strong>ค่าที่ระบุ:</strong> ${state.temperatureValue || '-'} °C</p>
        <hr style="margin:0.5rem 0;">
        <p><strong>เกณฑ์การให้คะแนน:</strong></p>
        <ul style="list-style:none; padding:0;">
            <li class="${getDetailClass(score, 1)}">1 คะแนน: &lt; 36.0 °C</li>
            <li class="${getDetailClass(score, 0)}">0 คะแนน: 36.5 - 37.5 °C</li>
            <li class="${getDetailClass(score, 1)}">1 คะแนน: 37.6 - 38.9 °C</li>
            <li class="${getDetailClass(score, 2)}">2 คะแนน: ≥ 39.0 °C</li>
        </ul>
        <p style="margin-top:0.5rem; font-size:1.2rem; font-weight:bold;">คะแนนที่ได้: ${score}</p>
    `;
    state.temperatureScore = score;
    document.getElementById('temp-score-val').innerText = score;
    updateTotalScore();
}

function calculateCardiovascularScore() {
    if (!state.ageGroup) return;
    const pr = parseInt(state.prValue);
    const skinColor = state.skinColor;
    const crt = state.crt;
    let prScore = 0, skinCrtScore = 0;

    const id = state.ageGroup;
    let criteria = { s0: '', s1: '', s2: '', s3: '' };

    if (id === 'newborn') {
        if (pr >= 120 && pr <= 160)       prScore = 0;
        else if (pr >= 161 && pr <= 169)  prScore = 1;
        else if (pr >= 170 && pr <= 179)  prScore = 2;
        else if (pr >= 180 || pr < 120)   prScore = 3;
        criteria = { s0:'PR 120-160', s1:'PR 161-169', s2:'PR 170-179', s3:'PR ≥ 180 หรือ < 120' };
    } else if (id === 'infant') {
        if (pr >= 80 && pr <= 140)        prScore = 0;
        else if (pr >= 141 && pr <= 149)  prScore = 1;
        else if (pr >= 150 && pr <= 159)  prScore = 2;
        else if (pr >= 160 || pr <= 79)   prScore = 3;
        criteria = { s0:'PR 80-140', s1:'PR 141-149', s2:'PR 150-159', s3:'PR ≥ 160 หรือ ≤ 79' };
    } else if (id === 'toddler') {
        if (pr >= 70 && pr <= 130)        prScore = 0;
        else if (pr >= 131 && pr <= 139)  prScore = 1;
        else if (pr >= 140 && pr <= 149)  prScore = 2;
        else if (pr >= 150 || pr <= 69)   prScore = 3;
        criteria = { s0:'PR 70-130', s1:'PR 131-139', s2:'PR 140-149', s3:'PR ≥ 150 หรือ ≤ 69' };
    } else if (id === 'preschool') {
        if (pr >= 70 && pr <= 120)        prScore = 0;
        else if (pr >= 121 && pr <= 129)  prScore = 1;
        else if (pr >= 130 && pr <= 139)  prScore = 2;
        else if (pr >= 140 || pr <= 69)   prScore = 3;
        criteria = { s0:'PR 70-120', s1:'PR 121-129', s2:'PR 130-139', s3:'PR ≥ 140 หรือ ≤ 69' };
    } else if (id === 'schoolage') {
        if (pr >= 70 && pr <= 110)        prScore = 0;
        else if (pr >= 111 && pr <= 119)  prScore = 1;
        else if (pr >= 120 && pr <= 129)  prScore = 2;
        else if (pr >= 130 || pr <= 69)   prScore = 3;
        criteria = { s0:'PR 70-110', s1:'PR 111-119', s2:'PR 120-129', s3:'PR ≥ 130 หรือ ≤ 69' };
    } else if (id === 'adolescent') {
        if (pr >= 60 && pr <= 100)        prScore = 0;
        else if (pr >= 111 && pr <= 119)  prScore = 1;
        else if (pr >= 120 && pr <= 129)  prScore = 2;
        else if (pr >= 130 || pr <= 59)   prScore = 3;
        criteria = { s0:'PR 60-100', s1:'PR 111-119', s2:'PR 120-129', s3:'PR ≥ 130 หรือ ≤ 59' };
    }

    let skinCrtCriteria = { s0: 'ผิวสีชมพูดี, CRT ≤ 2 วินาที', s1: 'ผิวสีซีด, CRT 3 วินาที', s2: 'ผิวสีเทา, CRT ≥ 4 วินาที', s3: 'ตัวลาย' };
    
    if (skinColor === 'pink' && crt === '1-2') { skinCrtScore = 0; }
    else if (skinColor === 'pale' || crt === '3')  { skinCrtScore = 1; }
    else if (skinColor === 'gray' || crt === '4+') { skinCrtScore = 2; }
    else if (skinColor === 'mottled')              { skinCrtScore = 3; }
    
    if (skinColor === 'pink')    skinCrtScore = Math.max(skinCrtScore, 0);
    if (skinColor === 'pale')    skinCrtScore = Math.max(skinCrtScore, 1);
    if (skinColor === 'gray')    skinCrtScore = Math.max(skinCrtScore, 2);
    if (skinColor === 'mottled') skinCrtScore = Math.max(skinCrtScore, 3);
    if (crt === '1-2') skinCrtScore = Math.max(skinCrtScore, 0);
    if (crt === '3')   skinCrtScore = Math.max(skinCrtScore, 1);
    if (crt === '4+')  skinCrtScore = Math.max(skinCrtScore, 2);

    const finalScore = Math.max(prScore, skinCrtScore);
    state.cardiovascularScore = finalScore;
    document.getElementById('cardio-score-val').innerText = finalScore;

    state.details.cardio = `
        <p><strong>ข้อมูลที่ระบุ:</strong> PR: ${pr||'-'}, Skin: ${skinColor||'-'}, CRT: ${crt||'-'}</p>
        <hr style="margin:0.5rem 0;">
        <p><strong>เกณฑ์การประเมินคะแนน (${ageGroups.find(g=>g.id===state.ageGroup).ageRange}):</strong></p>
        <ul style="list-style:none; padding:0;">
            <li class="${getDetailClass(finalScore, 0)}">0 คะแนน: ${criteria.s0} / ${skinCrtCriteria.s0}</li>
            <li class="${getDetailClass(finalScore, 1)}">1 คะแนน: ${criteria.s1} / ${skinCrtCriteria.s1}</li>
            <li class="${getDetailClass(finalScore, 2)}">2 คะแนน: ${criteria.s2} / ${skinCrtCriteria.s2}</li>
            <li class="${getDetailClass(finalScore, 3)}">3 คะแนน: ${criteria.s3} / ${skinCrtCriteria.s3}</li>
        </ul>
        <p style="margin-top:0.5rem; font-size:1.2rem; font-weight:bold;">คะแนนที่ได้: ${finalScore}</p>
    `;
    updateTotalScore();
}

function calculateRespiratoryScore() {
    if (!state.ageGroup) return;
    const rr = parseInt(state.rrValue);
    const spo2 = parseFloat(state.spo2);
    let rrScore = 0, oxygenScore = 0, spo2Score = 0;

    const id = state.ageGroup;
    let criteria = { s0:'', s1:'', s2:'', s3:'' };

    if (id === 'newborn') {
        if (rr >= 30 && rr <= 60)       rrScore = 0;
        else if (rr >= 61 && rr <= 69)  rrScore = 1;
        else if (rr >= 70 && rr <= 79)  rrScore = 2;
        else if (rr <= 20 || rr >= 80)  rrScore = 3;
        criteria = { s0:'RR 30-60 tpm', s1:'RR 61-69 tpm', s2:'RR 70-79 tpm', s3:'RR ≤ 20 หรือ ≥ 80 tpm' };
    } else if (id === 'infant') {
        if (rr >= 35 && rr <= 50)       rrScore = 0;
        else if (rr >= 51 && rr <= 59)  rrScore = 1;
        else if (rr >= 60 && rr <= 69)  rrScore = 2;
        else if (rr <= 20 || rr >= 70)  rrScore = 3;
        criteria = { s0:'RR 35-50 tpm', s1:'RR 51-59 tpm', s2:'RR 60-69 tpm', s3:'RR ≤ 20 หรือ ≥ 70 tpm' };
    } else if (id === 'toddler') {
        if (rr >= 25 && rr <= 40)       rrScore = 0;
        else if (rr >= 41 && rr <= 49)  rrScore = 1;
        else if (rr >= 50 && rr <= 59)  rrScore = 2;
        else if (rr <= 20 || rr >= 60)  rrScore = 3;
        criteria = { s0:'RR 25-40 tpm', s1:'RR 41-49 tpm', s2:'RR 50-59 tpm', s3:'RR ≤ 20 หรือ ≥ 60 tpm' };
    } else if (['preschool', 'schoolage', 'adolescent'].includes(id)) {
        if (rr >= 20 && rr <= 30)       rrScore = 0;
        else if (rr >= 31 && rr <= 39)  rrScore = 1;
        else if (rr >= 40 && rr <= 49)  rrScore = 2;
        else if (rr <= 16 || rr >= 50)  rrScore = 3;
        criteria = { s0:'RR 20-30 tpm', s1:'RR 31-39 tpm', s2:'RR 40-49 tpm', s3:'RR ≤ 16 หรือ ≥ 50 tpm' };
    }

    if (state.retraction === 'yes' && rrScore < 3) rrScore = Math.max(rrScore, 1);
    if (state.fio2 === '30' || state.o2 === '4') oxygenScore = Math.max(oxygenScore, 1);
    if (state.fio2 === '40' || state.o2 === '6') oxygenScore = Math.max(oxygenScore, 2);
    if (state.fio2 === '50' || state.o2 === '8') oxygenScore = Math.max(oxygenScore, 3);

    if (!isNaN(spo2)) {
        if (state.chdType === 'cyanotic') {
            if (spo2 < 75) spo2Score = 3; else spo2Score = 0;
        } else {
            let threshold = 95;
            if (state.termCondition === 'preterm') threshold = 90;
            spo2Score = spo2 < threshold ? 3 : 0;
        }
    }

    const finalScore = Math.max(rrScore, oxygenScore, spo2Score);
    state.respiratoryScore = finalScore;
    document.getElementById('resp-score-val').innerText = finalScore;

    const isCyanoticSevere = (state.chdType === 'cyanotic' && !isNaN(spo2) && spo2 < 75);
    let spo2CriteriaText = 'SpO₂ < 95%';
    if (state.chdType === 'cyanotic')          spo2CriteriaText = 'SpO₂ < 75% (Cyanotic)';
    else if (state.termCondition === 'preterm') spo2CriteriaText = 'SpO₂ < 90% (Preterm)';
    else if (state.termCondition === 'term')    spo2CriteriaText = 'SpO₂ < 95% (Term)';

    const cyanoticNote  = isCyanoticSevere ? ' <span style="color:#d97706; font-weight:bold;">(Critical)</span>' : '';
    const conditionText = state.chdType ? state.chdType : (state.termCondition || 'Normal');

    state.details.resp = `
        <p><strong>ข้อมูลที่ระบุ:</strong> RR: ${rr||'-'}, SpO2: ${spo2||'-'}%, Condition: ${conditionText}</p>
        <hr style="margin:0.5rem 0;">
        <p><strong>เกณฑ์คะแนนระบบหายใจ:</strong></p>
        <ul style="list-style:none; padding:0;">
            <li class="${getDetailClass(finalScore, 0)}">0 คะแนน: ${criteria.s0}, Room air</li>
            <li class="${getDetailClass(finalScore, 1)}">1 คะแนน: ${criteria.s1} หรือ มี Retraction หรือ FiO₂ ≥ 30% หรือ O₂ ≥ 4 LPM</li>
            <li class="${getDetailClass(finalScore, 2)}">2 คะแนน: ${criteria.s2} หรือ FiO₂ ≥ 40% หรือ O₂ ≥ 6 LPM</li>
            <li class="${getDetailClass(finalScore, 3)}">3 คะแนน: ${criteria.s3} หรือ FiO₂ ≥ 50% หรือ O₂ ≥ 8 LPM หรือ ${spo2CriteriaText}${cyanoticNote}</li>
        </ul>
        <p style="margin-top:0.5rem; font-size:1.2rem; font-weight:bold;">คะแนนที่ได้: ${finalScore}</p>
    `;
    updateTotalScore();
}

function checkCyanoticCHDCondition() {
    const spo2 = parseInt(state.spo2);
    state.chdAlertScore = 0;
    state.chdAlertMessage = '';
    if (state.chdType === 'cyanotic' && !isNaN(spo2) && spo2 < 75) {
        state.chdAlertMessage = 'SpO2 < 75% ใน Cyanotic CHD: พิจารณาส่งต่อ ER ด่วน!';
    }
    calculateRespiratoryScore();
}

// --- Render & UI ---

function renderAgeGrid() {
    const grid = document.getElementById('age-grid');
    grid.innerHTML = '';
    ageGroups.forEach(age => {
        const btn = document.createElement('button');
        btn.className = 'age-button';
        btn.innerHTML = `<div class="age-name">${age.name}</div><div class="age-range">${age.ageRange}</div>`;
        btn.onclick = () => selectAge(age.id);
        grid.appendChild(btn);
    });
}

function selectAge(id) {
    state.ageGroup = (state.ageGroup === id) ? null : id;
    document.querySelectorAll('.age-button').forEach((b, i) => {
        b.classList.toggle('selected', ageGroups[i].id === state.ageGroup);
    });

    const isSelected = state.ageGroup !== null;
    ['temp-input-container','cardiovascular-input-container','respiratory-input-container'].forEach(id=>document.getElementById(id).style.display = isSelected ? 'block' : 'none');
    ['temperature-warning','cardiovascular-warning','respiratory-warning'].forEach(id=>document.getElementById(id).style.display = isSelected ? 'none' : 'block');
    
    if (isSelected) {
        const group = ageGroups.find(g => g.id === state.ageGroup);
        document.getElementById('pr-ref-range').innerText = `(ปกติ: ${group.heartRate.min}-${group.heartRate.max})`;
        document.getElementById('rr-ref-range').innerText = `(ปกติ: ${group.respiratoryRate.min}-${group.respiratoryRate.max})`;
    } else {
        document.getElementById('pr-ref-range').innerText = '';
        document.getElementById('rr-ref-range').innerText = '';
    }
    document.getElementById('age-error').style.display = isSelected ? 'none' : 'block';

    calculateTemperatureScore();
    calculateCardiovascularScore();
    calculateRespiratoryScore();
}

function renderBehaviorGrid() {
    const grid = document.getElementById('behavior-grid');
    grid.innerHTML = '';
    behaviorOptions.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'score-button';
        btn.innerHTML = `<div class="score-label">${opt.label}</div><div class="score-value text-blue">${opt.score}</div>`;
        btn.onclick = () => {
            if (state.behaviorScore === opt.score) {
                state.behaviorScore = null;
                btn.classList.remove('selected');
            } else {
                state.behaviorScore = opt.score;
                document.querySelectorAll('#behavior-grid .score-button').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            }
            document.getElementById('behav-score-val').innerText = state.behaviorScore !== null ? state.behaviorScore : 0;
            updateTotalScore();
        };
        grid.appendChild(btn);
    });
}

function updateTotalScore() {
    const temp  = state.temperatureScore || 0;
    const behav = state.behaviorScore !== null ? state.behaviorScore : 0;
    const cardio = state.cardiovascularScore || 0;
    const resp   = state.respiratoryScore || 0;
    const add    = state.additionalRisk ? 2 : 0;
    
    let total = temp + behav + cardio + resp + add + state.chdAlertScore;

    let riskLevel = 'low';
    let rec = "รับบริการตามปกติ";
    if (total >= 4)      { riskLevel = 'high';   rec = "ส่งต่อ ER"; }
    else if (total === 3) { riskLevel = 'orange'; rec = "พบแพทย์ภายใน 30 นาที"; }
    else if (total === 2) { riskLevel = 'medium'; rec = "ติดตามประเมินอาการทุก 1-2 ชั่วโมง"; }

    const display = document.getElementById('total-score-display');
    display.className = `total-score ${riskLevel}`;
    
    let chdAlertHtml = state.chdAlertMessage ? `<span class="urgent-alert-text">${state.chdAlertMessage}</span>` : '';

    display.innerHTML = `
        <div class="total-score-label">คะแนนรวม Modified SUANDOK PEWS</div>
        <div class="score-main-area">
            <div class="total-score-number">${total}</div>
            <div class="recommendation-box">
                <div class="recommendation-text">
                    ${chdAlertHtml}
                    <p>${rec}</p>
                </div>
            </div>
        </div>
        <div class="total-score-breakdown">
             <div class="breakdown-item"><span class="breakdown-label">Temp</span><span class="breakdown-value">${temp}</span></div>
             <div class="breakdown-item"><span class="breakdown-label">พฤติกรรม</span><span class="breakdown-value">${behav}</span></div>
             <div class="breakdown-item"><span class="breakdown-label">ระบบไหลเวียนโลหิต</span><span class="breakdown-value">${cardio}</span></div>
             <div class="breakdown-item"><span class="breakdown-label">ระบบทางเดินหายใจ</span><span class="breakdown-value">${resp}</span></div>
             ${add ? `<div class="breakdown-item"><span class="breakdown-label">Risk</span><span class="breakdown-value">+2</span></div>` : ''}
        </div>
    `;

    let finalNote = rec;
    if (state.isReassessment && state.parentRecordId) {
        const parent = state.records.find(r => r.id === state.parentRecordId);
        if (parent) {
            const oldScore = parent.totalScore;
            const newScore = total;
            const oldSymText = parent.symptomsChanged === 'yes' ? 'มี' : 'ไม่มี';
            const newSymText = state.symptomsChanged === 'yes' ? 'มี' : 'ไม่มี';
            finalNote = `[ประเมินซ้ำ] คะแนน: ${oldScore} ➜ ${newScore} | อาการเปลี่ยน: ${oldSymText} ➜ ${newSymText} | Note: ${rec}`;
        }
    }

    document.getElementById('nursing-notes').value = finalNote;
    state.nursingNotes = finalNote;
}

// --- Save & History Records ---

function getScoreColorClass(score) {
    if (score <= 1) return 'score-green';
    if (score === 2) return 'score-yellow';
    if (score === 3) return 'score-orange';
    return 'score-red';
}

function getRiskLevel(score) {
    if (score <= 1) return 'low';
    if (score === 2) return 'medium';
    if (score === 3) return 'orange';
    return 'high';
}

function formatDateTime(isoString) {
    const date = new Date(isoString);
    const day     = String(date.getDate()).padStart(2, '0');
    const month   = String(date.getMonth() + 1).padStart(2, '0');
    const year    = date.getFullYear();
    const hours   = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
}

async function submitToGoogleForm(record) {
    if (submittedRecordIds.has(record.id)) return;

    const FORM_FIELD_IDS = {
        hn: 'entry.548024940',
        location: 'entry.1691416727',
        ageGroup: 'entry.1308705625',
        temp: 'entry.54134142',
        totalScore: 'entry.968429810',
        vitalSigns: 'entry.385871425',
        scoreDetails: 'entry.381918120',
        chd: 'entry.2139857838',
        pals: 'entry.1652284044',
        notes: 'entry.1322870299',
        transfer: 'entry.565363340',
        timestamp: 'entry.396417988',
        reassessment: 'entry.913159674'
    };

    const formData = new FormData();
    const safeText = (val) => (val === undefined || val === null || String(val).trim() === '') ? '-' : String(val);

    const ageGroupMapping = {
        'newborn':    'Newborn (แรกเกิด-1 เดือน)',
        'infant':     'Infant (1-12 เดือน)',
        'toddler':    'Toddler (13 เดือน - 3 ปี)',
        'preschool':  'Preschool (4-6 ปี)',
        'schoolage':  'School age (7-12 ปี)',
        'adolescent': 'Adolescent (13-15 ปี)'
    };
    const chdTypeMapping = { 'acyanotic': 'Acyanotic CHD', 'cyanotic': 'Cyanotic CHD', '': 'ไม่มี CHD' };
    const conditionStr = record.chdType
        ? chdTypeMapping[record.chdType]
        : (record.termCondition === 'preterm' ? 'Preterm' : (record.termCondition === 'term' ? 'Term' : 'ไม่ระบุ'));

    const vitalSignsText  = `Temp: ${safeText(record.temperatureValue)} | PR: ${safeText(record.prValue)} | RR: ${safeText(record.rrValue)} | BP: ${safeText(record.bloodPressure)} | SpO₂: ${safeText(record.spo2)}%`;
    const scoreDetailsText = `Temp Score: ${safeText(record.temperatureScore)} | Behav: ${safeText(record.behaviorScore)} | Cardio: ${safeText(record.cardiovascularScore)} | Resp: ${safeText(record.respiratoryScore)}`;
    const reassessmentText = record.isReassessment ? 'ใช่' : 'ไม่ใช่';

    formData.append(FORM_FIELD_IDS.hn, safeText(record.hn));
    formData.append(FORM_FIELD_IDS.location, safeText(record.location));
    formData.append(FORM_FIELD_IDS.ageGroup, ageGroupMapping[record.ageGroup] || safeText(record.ageGroup));
    formData.append(FORM_FIELD_IDS.temp, safeText(record.temperatureValue));
    formData.append(FORM_FIELD_IDS.totalScore, safeText(record.totalScore));
    formData.append(FORM_FIELD_IDS.vitalSigns, vitalSignsText);
    formData.append(FORM_FIELD_IDS.scoreDetails, scoreDetailsText);
    formData.append(FORM_FIELD_IDS.chd, conditionStr);
    formData.append(FORM_FIELD_IDS.pals, record.palsEnabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน');
    formData.append(FORM_FIELD_IDS.notes, safeText(record.nursingNotes));
    formData.append(FORM_FIELD_IDS.transfer, safeText(record.transferDestination));
    formData.append(FORM_FIELD_IDS.timestamp, new Date(record.createdAt).toLocaleString('th-TH'));
    formData.append(FORM_FIELD_IDS.reassessment, reassessmentText);

    submittedRecordIds.add(record.id);
    try {
        await fetch(GOOGLE_FORM_URL, { method: 'POST', mode: 'no-cors', body: formData });
    } catch (error) {
        console.error('Error submitting to Google Form:', error);
        submittedRecordIds.delete(record.id);
    }
}

async function saveRecord(action) {
    if (isSavingRecord) return;
    if (!state.ageGroup) { alert('กรุณาเลือกช่วงอายุ'); return; }

    isSavingRecord = true;
    const btn = document.querySelector('.btn-transfer');
    if (btn) btn.innerText = 'กำลังส่ง...';

    const bpString = (state.sbpValue && state.dbpValue) ? `${state.sbpValue}/${state.dbpValue}` : '';
    const temp  = state.temperatureScore || 0;
    const behav = state.behaviorScore !== null ? state.behaviorScore : 0;
    const cardio = state.cardiovascularScore || 0;
    const resp   = state.respiratoryScore || 0;
    const add    = state.additionalRisk ? 2 : 0;
    const total  = temp + behav + cardio + resp + add + state.chdAlertScore;

    const locationValue = state.location === 'อื่นๆ' ? `อื่นๆ: ${state.locationOther}` : state.location;
    const transferValue = state.transferDestination === 'อื่นๆ' ? `อื่นๆ: ${state.transferDestinationOther}` : state.transferDestination;

    const record = {
        id: Date.now().toString(),
        hn: state.hn,
        location: locationValue || '-',
        ageGroup: state.ageGroup || '-',
        ageGroupName: ageGroups.find(g => g.id === state.ageGroup)?.name || '-',
        temperatureValue: state.temperatureValue,
        totalScore: total,
        bloodPressure: bpString,
        prValue: state.prValue,
        rrValue: state.rrValue,
        spo2: state.spo2,
        chdType: state.chdType,
        termCondition: state.termCondition,
        temperatureScore: temp,
        behaviorScore: behav,
        cardiovascularScore: cardio,
        respiratoryScore: resp,
        additionalRisk: state.additionalRisk,
        chdAlertScore: state.chdAlertScore,
        nursingNotes: state.nursingNotes,
        symptomsChanged: state.symptomsChanged,
        transferDestination: transferValue,
        palsEnabled: state.palsEnabled,
        isReassessment: state.isReassessment,
        parentRecordId: state.parentRecordId,
        skinColor: state.skinColor,
        crt: state.crt,
        retraction: state.retraction,
        fio2: state.fio2,
        o2: state.o2,
        createdAt: new Date().toISOString()
    };

    state.records.unshift(record);
    localStorage.setItem('pewsRecords', JSON.stringify(state.records));
    await submitToGoogleForm(record);
    renderRecords();

    alert('บันทึกสำเร็จ');
    isSavingRecord = false;
    if (btn) btn.innerText = 'บันทึกและส่งต่อ';
    resetForm();
    closeTransferModal();
    document.getElementById('hn-input-top').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetForm() {
    state.ageGroup = null;
    state.temperatureValue = ''; state.temperatureScore = 0;
    state.behaviorScore = null;
    state.cardiovascularScore = 0; state.respiratoryScore = 0;
    state.additionalRisk = false;
    state.hn = '';
    state.nursingNotes = ''; state.symptomsChanged = 'no';
    state.prValue = ''; state.rrValue = ''; state.sbpValue = ''; state.dbpValue = '';
    state.skinColor = ''; state.crt = ''; state.retraction = ''; state.fio2 = ''; state.o2 = ''; state.spo2 = '';
    state.chdType = ''; state.chdAlertScore = 0; state.chdAlertMessage = '';
    state.palsEnabled = false; state.parentRecordId = null; state.isReassessment = false;
    state.termCondition = null;

    document.getElementById('hn-input-top').value = '';
    document.getElementById('location-select').value = state.location;
    document.getElementById('location-other').value = state.locationOther;
    document.getElementById('location-other').style.display = state.location === 'อื่นๆ' ? 'block' : 'none';
    document.getElementById('temp-input').value = '';
    document.getElementById('pr-input').value = '';
    document.getElementById('sbp-input').value = ''; document.getElementById('dbp-input').value = '';
    document.getElementById('rr-input').value = '';
    document.getElementById('spo2-input').value = '';
    document.getElementById('additional-risk').checked = false;
    document.getElementById('pals-button').classList.remove('active');
    document.getElementById('chd-selected').style.display = 'none';
    document.getElementById('nursing-notes').value = '';
    document.getElementById('transfer-destination-select').value = state.transferDestination;
    document.getElementById('transfer-destination-other').value = state.transferDestinationOther;
    document.getElementById('transfer-destination-other').style.display = state.transferDestination === 'อื่นๆ' ? 'block' : 'none';
    updateLocationTrigger('location');
    updateLocationTrigger('transfer');

    document.querySelectorAll('.age-button, .score-button, .option-btn').forEach(btn => btn.classList.remove('selected'));
    document.querySelectorAll('.symptom-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.symptom-btn[data-value="no"]').classList.add('active');

    document.getElementById('temp-score-val').innerText = '0';
    document.getElementById('behav-score-val').innerText = '0';
    document.getElementById('cardio-score-val').innerText = '0';
    document.getElementById('resp-score-val').innerText = '0';

    ['temp-input-container','cardiovascular-input-container','respiratory-input-container'].forEach(id=>document.getElementById(id).style.display = 'none');
    ['temperature-warning','cardiovascular-warning','respiratory-warning'].forEach(id=>document.getElementById(id).style.display = 'block');
    document.getElementById('pr-ref-range').innerText = '';
    document.getElementById('rr-ref-range').innerText = '';
    updateTotalScore();
}

function loadRecords() {
    const saved = localStorage.getItem('pewsRecords');
    if (saved) state.records = JSON.parse(saved);
}

function renderRecords() {
    const container = document.getElementById('records-list');
    if (!state.records || state.records.length === 0) {
        container.innerHTML = `
            <div class="empty-records">
                <div class="empty-icon">📋</div>
                <p class="empty-title">ยังไม่มีประวัติการบันทึก</p>
                <p class="empty-description">เมื่อคุณบันทึกข้อมูลผู้ป่วย ประวัติจะแสดงที่นี่</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.records.map((record) => {
        const ageGroup  = ageGroups.find(a => a.id === record.ageGroup);
        const ageText   = ageGroup ? `${ageGroup.name} (${ageGroup.ageRange})` : 'ไม่ระบุ';
        const isReassessment = record.isReassessment;
        const parentRecord   = isReassessment ? state.records.find(r => r.id === record.parentRecordId) : null;

        let comparisonHTML = '';
        if (isReassessment && parentRecord) {
            const parentScoreClass  = getScoreColorClass(parentRecord.totalScore);
            const currentScoreClass = getScoreColorClass(record.totalScore);
            const scoreChanged = record.totalScore !== parentRecord.totalScore;
            const scoreChangeIndicator = scoreChanged
                ? `<div style="display:flex;align-items:center;justify-content:center;gap:1rem;margin-top:1rem;padding:1rem;background:rgba(255,255,255,0.6);border-radius:0.5rem;">
                    <span class="score-comparison-highlight ${parentScoreClass}" style="font-size:1.5rem;padding:0.5rem 1rem;">${parentRecord.totalScore}</span>
                    <span style="font-size:1.5rem;font-weight:bold;color:#6b7280;">→</span>
                    <span class="score-comparison-highlight ${currentScoreClass}" style="font-size:1.5rem;padding:0.5rem 1rem;">${record.totalScore}</span>
                  </div>`
                : '';

            comparisonHTML = `
                <div class="comparison-container">
                    <h4>📊 เปรียบเทียบผลการประเมิน</h4>
                    ${scoreChangeIndicator}
                    <div class="comparison-grid">
                        <div class="comparison-column">
                            <div class="comparison-header">
                                <span class="comparison-badge">1</span>
                                <div>
                                    <div class="comparison-title">ครั้งที่ 1</div>
                                    <div class="comparison-time">${formatDateTime(parentRecord.createdAt)}</div>
                                </div>
                            </div>
                            <div class="comparison-data">
                                <div class="data-item"><span class="data-label">คะแนนรวม</span><span class="score-comparison-highlight ${parentScoreClass}">${parentRecord.totalScore}</span></div>
                                <div class="data-item"><span class="data-label">Temp</span><span class="data-value">${parentRecord.temperatureValue} °C</span></div>
                                <div class="data-item"><span class="data-label">PR</span><span class="data-value">${parentRecord.prValue} bpm</span></div>
                                <div class="data-item"><span class="data-label">RR</span><span class="data-value">${parentRecord.rrValue} tpm</span></div>
                                <div class="data-item"><span class="data-label">BP</span><span class="data-value">${parentRecord.bloodPressure}</span></div>
                                <div class="data-item"><span class="data-label">SpO₂</span><span class="data-value">${parentRecord.spo2}%</span></div>
                            </div>
                        </div>
                        <div class="comparison-arrow">→</div>
                        <div class="comparison-column highlight">
                            <div class="comparison-header">
                                <span class="comparison-badge">2</span>
                                <div>
                                    <div class="comparison-title">ครั้งที่ 2 (ประเมินซ้ำ)</div>
                                    <div class="comparison-time">${formatDateTime(record.createdAt)}</div>
                                </div>
                            </div>
                            <div class="comparison-data">
                                <div class="data-item ${record.totalScore !== parentRecord.totalScore ? 'changed' : ''}"><span class="data-label">คะแนนรวม</span><span class="score-comparison-highlight ${currentScoreClass}">${record.totalScore}</span></div>
                                <div class="data-item ${record.temperatureValue !== parentRecord.temperatureValue ? 'changed' : ''}"><span class="data-label">Temp</span><span class="data-value">${record.temperatureValue} °C</span></div>
                                <div class="data-item ${record.prValue !== parentRecord.prValue ? 'changed' : ''}"><span class="data-label">PR</span><span class="data-value">${record.prValue} bpm</span></div>
                                <div class="data-item ${record.rrValue !== parentRecord.rrValue ? 'changed' : ''}"><span class="data-label">RR</span><span class="data-value">${record.rrValue} tpm</span></div>
                                <div class="data-item ${record.bloodPressure !== parentRecord.bloodPressure ? 'changed' : ''}"><span class="data-label">BP</span><span class="data-value">${record.bloodPressure}</span></div>
                                <div class="data-item ${record.spo2 !== parentRecord.spo2 ? 'changed' : ''}"><span class="data-label">SpO₂</span><span class="data-value">${record.spo2}%</span></div>
                            </div>
                        </div>
                    </div>
                </div>`;
        }

        const riskLevel      = getRiskLevel(record.totalScore);
        const scoreColorClass = riskLevel === 'low' ? 'score-green' : riskLevel === 'medium' ? 'score-yellow' : riskLevel === 'orange' ? 'score-orange' : 'score-red';
        
        const condBadge = record.chdType
            ? `<span class="chd-badge">${record.chdType === 'acyanotic' ? '○ Acyanotic' : '● Cyanotic'}</span>`
            : (record.termCondition ? `<span class="chd-badge" style="background:linear-gradient(135deg,#f59e0b,#d97706);">${record.termCondition}</span>` : '');

        return `
            <div class="record-card">
                <div class="record-header">
                    <div><strong>HN:</strong> ${record.hn} ${isReassessment ? '<span class="reassessment-badge">ประเมินซ้ำ</span>' : ''}</div>
                    <div class="record-date">${formatDateTime(record.createdAt)}</div>
                </div>
                <div class="record-details">
                    <div class="detail-row"><span class="detail-label">สถานที่:</span><span>${record.location}</span></div>
                    <div class="detail-row"><span class="detail-label">ช่วงอายุ:</span><span>${ageText}</span></div>
                    <div class="detail-row"><span class="detail-label">คะแนนรวม:</span><span class="total-score-badge ${scoreColorClass}">${record.totalScore}</span></div>
                    ${record.nursingNotes ? `<div class="detail-row"><span class="detail-label">การพยาบาล:</span><span>${record.nursingNotes}</span></div>` : ''}
                    ${record.transferDestination ? `<div class="detail-row"><span class="detail-label">ส่งต่อ:</span><span class="transfer-badge">${record.transferDestination}</span></div>` : ''}
                    ${condBadge ? `<div class="detail-row"><span class="detail-label">Cond:</span>${condBadge}</div>` : ''}
                    ${record.palsEnabled ? `<div class="detail-row"><span class="detail-label">CTAS:</span><span class="pals-badge">CTAS</span></div>` : ''}
                </div>
                <div class="vital-signs-summary">
                    <h4>📊 สัญญาณชีพที่ประเมิน</h4>
                    <div class="vital-signs-summary-grid">
                        <div class="vital-summary-item"><span class="vital-summary-label">Temp:</span><span class="vital-summary-value">${record.temperatureValue} °C</span></div>
                        <div class="vital-summary-item"><span class="vital-summary-label">PR:</span><span class="vital-summary-value">${record.prValue} bpm</span></div>
                        <div class="vital-summary-item"><span class="vital-summary-label">RR:</span><span class="vital-summary-value">${record.rrValue} tpm</span></div>
                        <div class="vital-summary-item"><span class="vital-summary-label">BP:</span><span class="vital-summary-value">${record.bloodPressure} mmHg</span></div>
                        <div class="vital-summary-item"><span class="vital-summary-label">SpO₂:</span><span class="vital-summary-value">${record.spo2}%</span></div>
                    </div>
                </div>
                ${comparisonHTML}
                <div style="margin-top:1rem; display:flex; gap:0.5rem;">
                    <button class="reassess-btn" onclick="startReassessment('${record.id}')">🔄 ประเมินซ้ำ</button>
                    <button class="delete-btn" onclick="deleteRecord('${record.id}')">🗑️ ลบ</button>
                </div>
            </div>`;
    }).join('');
}

window.deleteRecord = function(id) {
    if (confirm('ยืนยันการลบประวัติการบันทึกนี้หรือไม่?')) {
        state.records = state.records.filter(r => r.id !== id);
        localStorage.setItem('pewsRecords', JSON.stringify(state.records));
        renderRecords();
    }
};

window.startReassessment = function(recordId) {
    const record = state.records.find(r => r.id === recordId);
    if (!record) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    resetForm();
    state.isReassessment = true;
    state.parentRecordId = recordId;
    state.hn = record.hn;
    document.getElementById('hn-input-top').value = record.hn;
    if (record.ageGroup) selectAge(record.ageGroup);
    alert(`เริ่มการประเมินซ้ำสำหรับ HN: ${record.hn}`);
};
