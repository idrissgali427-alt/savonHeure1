// script heure.js

// --- Global Variables and Initial Load ---
let employees = JSON.parse(localStorage.getItem('employees')) || [];
let extraHours = JSON.parse(localStorage.getItem('extraHours')) || [];
let absences = JSON.parse(localStorage.getItem('absences')) || [];
let gains = JSON.parse(localStorage.getItem('gains')) || [];

const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
let hoursChart;
let gainChart;

document.addEventListener('DOMContentLoaded', () => {
    // Initialisation et événements de la page
    init();
});

function init() {
    updateDateTime();
    setInterval(updateDateTime, 1000);

    // Initialisation des tableaux
    loadEmployeesToTable();
    loadExtraHoursToTable();
    loadAbsencesToTable();
    loadGainsToTable();

    // Remplissage des select
    populateMonthsSelects();
    populateEmployeeSelects();

    // Remplissage par défaut des champs de date et d'année
    const today = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();
    document.getElementById('date-hs').value = today;
    document.getElementById('date-abs').value = today;
    document.getElementById('annee-ghs').value = currentYear;
    document.getElementById('annee-bilan').value = currentYear;
    document.getElementById('rapport-annee').value = currentYear;
    document.getElementById('print-annee').value = currentYear; // Nouvelle année pour la section Imprimer

    // Gestionnaires d'événements pour les formulaires
    document.getElementById('form-employes').addEventListener('submit', handleAddOrUpdateEmployee);
    document.getElementById('form-heures-supp').addEventListener('submit', addExtraHour);
    document.getElementById('form-absences').addEventListener('submit', addAbsence);
    document.getElementById('form-gains-heures-supp').addEventListener('submit', addGain);
    document.getElementById('form-bilan').addEventListener('submit', generateBilan);
    document.getElementById('form-rapport-gain-hs').addEventListener('submit', generateReport);
    document.getElementById('search-employe-btn').addEventListener('click', searchEmployees);

    // Nouvelle gestion des boutons d'impression
    document.getElementById('print-gains-list-btn').addEventListener('click', printGainsList);
    document.getElementById('print-gains-search-btn').addEventListener('click', printGainsSearch); // Mis à jour
    document.getElementById('search-print-btn').addEventListener('click', printGainsSearch); // Nouveau gestionnaire pour le bouton de recherche

    // Gestionnaires d'événements pour les changements de sélection
    document.getElementById('code-service-hs').addEventListener('change', updateEmployeeInfoHS);
    document.getElementById('code-service-abs').addEventListener('change', updateEmployeeInfoAbs);
    document.getElementById('code-service-ghs').addEventListener('change', updateEmployeeInfoGains);
    document.getElementById('mois-ghs').addEventListener('change', updateEmployeeInfoGains);
    document.getElementById('annee-ghs').addEventListener('change', updateEmployeeInfoGains);
    document.getElementById('nombre-jours-abs').addEventListener('input', calculateAbsenceGain);

    // Gestionnaires d'événements pour la navigation
    document.querySelectorAll('nav.sidebar a').forEach(link => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            const sectionId = link.getAttribute('href').substring(1);
            showSection(sectionId);
        });
    });

    // Afficher la section par défaut
    showSection('employes');
}

// --- General UI Functions ---

function showMessage(message, type = 'success') {
    const messageArea = document.createElement('div');
    messageArea.textContent = message;
    messageArea.classList.add('message', type);
    
    const existingMessage = document.querySelector('.message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    document.body.appendChild(messageArea);
    setTimeout(() => {
        messageArea.remove();
    }, 3000);
}

function updateDateTime() {
    const now = new Date();
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const timeOptions = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
    document.getElementById('current-date').textContent = now.toLocaleDateString('fr-FR', dateOptions);
    document.getElementById('current-time').textContent = now.toLocaleTimeString('fr-FR', timeOptions);
}

function showSection(sectionId) {
    document.querySelectorAll('.content section').forEach(section => {
        section.classList.remove('active-section');
        section.classList.add('hidden-section');
    });
    document.getElementById(sectionId).classList.add('active-section');
    document.getElementById(sectionId).classList.remove('hidden-section');

    if (sectionId === 'bilan-diagrammes') {
        generateBilan(new Event('submit'));
    }
}

function populateMonthsSelects() {
    const selects = document.querySelectorAll('#mois-ghs, #mois-bilan, #rapport-mois, #print-mois');
    selects.forEach(select => {
        const selectedValue = select.value;
        select.innerHTML = '<option value="">Sélectionner un mois</option>';
        months.forEach(month => {
            const option = document.createElement('option');
            option.value = month;
            option.textContent = month;
            select.appendChild(option);
        });
        select.value = selectedValue;
    });
}

function getMonthNumber(monthName) {
    return months.indexOf(monthName);
}

function getMonthName(monthIndex) {
    return months[monthIndex];
}

// --- Employee Management ---

function handleAddOrUpdateEmployee(event) {
    event.preventDefault();

    const form = event.target;
    const codeService = document.getElementById('code-service-employe').value.trim();
    const nomPrenom = document.getElementById('nom-prenom-employe').value.trim();
    const tel = document.getElementById('tel-employe').value.trim();
    const typeEntreprise = document.getElementById('type-entreprise-employe').value.trim();
    const responsable = document.getElementById('responsable-employe').value.trim();
    const photoInput = document.getElementById('photo-employe');
    const existingIndex = parseInt(form.dataset.editingIndex, 10);

    let photo = employees[existingIndex]?.photo || '';

    if (photoInput.files.length > 0) {
        const reader = new FileReader();
        reader.onload = function(e) {
            photo = e.target.result;
            saveEmployee(codeService, nomPrenom, tel, typeEntreprise, responsable, photo, existingIndex);
        };
        reader.readAsDataURL(photoInput.files[0]);
    } else {
        saveEmployee(codeService, nomPrenom, tel, typeEntreprise, responsable, photo, existingIndex);
    }
}

function saveEmployee(codeService, nomPrenom, tel, typeEntreprise, responsable, photo, index) {
    const isEditing = !isNaN(index);
    const codeServiceExists = employees.some((emp, i) => emp.codeService === codeService && i !== index);

    if (codeServiceExists) {
        showMessage('Un employé avec ce Code Service existe déjà.', 'error');
        return;
    }

    const newEmployee = { codeService, nomPrenom, tel, typeEntreprise, responsable, photo };

    if (isEditing) {
        employees[index] = newEmployee;
        showMessage('Employé mis à jour avec succès !', 'success');
    } else {
        employees.push(newEmployee);
        showMessage('Employé enregistré avec succès !', 'success');
    }

    localStorage.setItem('employees', JSON.stringify(employees));
    resetEmployeeForm();
    loadEmployeesToTable();
    populateEmployeeSelects();
}

function loadEmployeesToTable(filteredEmployees = employees) {
    const tableBody = document.querySelector('#table-employes tbody');
    tableBody.innerHTML = '';

    filteredEmployees.forEach((emp, index) => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = emp.codeService;
        row.insertCell(1).textContent = emp.nomPrenom;
        row.insertCell(2).textContent = emp.tel;
        row.insertCell(3).textContent = emp.typeEntreprise;
        row.insertCell(4).textContent = emp.responsable;

        const photoCell = row.insertCell(5);
        if (emp.photo) {
            const img = document.createElement('img');
            img.src = emp.photo;
            img.alt = 'Photo de ' + emp.nomPrenom;
            img.style.width = '50px';
            img.style.height = '50px';
            img.style.objectFit = 'cover';
            photoCell.appendChild(img);
        } else {
            photoCell.textContent = 'N/A';
        }

        const actionCell = row.insertCell(6);
        const editButton = document.createElement('button');
        editButton.textContent = 'Modifier';
        editButton.onclick = () => editEmployee(index);
        actionCell.appendChild(editButton);

        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Supprimer';
        deleteButton.classList.add('delete-btn');
        deleteButton.onclick = () => deleteEmployee(index);
        actionCell.appendChild(deleteButton);
    });
}

function editEmployee(index) {
    const emp = employees[index];
    document.getElementById('code-service-employe').value = emp.codeService;
    document.getElementById('nom-prenom-employe').value = emp.nomPrenom;
    document.getElementById('tel-employe').value = emp.tel;
    document.getElementById('type-entreprise-employe').value = emp.typeEntreprise;
    document.getElementById('responsable-employe').value = emp.responsable;

    const form = document.getElementById('form-employes');
    form.dataset.editingIndex = index;
    form.querySelector('button[type="submit"]').textContent = 'Mettre à jour Employé';
}

function deleteEmployee(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet employé ? Cette action est irréversible.')) {
        const codeServiceToDelete = employees[index].codeService;
        employees.splice(index, 1);
        localStorage.setItem('employees', JSON.stringify(employees));
        
        extraHours = extraHours.filter(eh => eh.codeService !== codeServiceToDelete);
        localStorage.setItem('extraHours', JSON.stringify(extraHours));
        
        absences = absences.filter(abs => abs.codeService !== codeServiceToDelete);
        localStorage.setItem('absences', JSON.stringify(absences));
        
        gains = gains.filter(gain => gain.codeService !== codeServiceToDelete);
        localStorage.setItem('gains', JSON.stringify(gains));

        showMessage('Employé et données associées supprimés avec succès.', 'success');
        
        loadEmployeesToTable();
        loadExtraHoursToTable();
        loadAbsencesToTable();
        loadGainsToTable();
        populateEmployeeSelects();
    }
}

function resetEmployeeForm() {
    document.getElementById('form-employes').reset();
    const form = document.getElementById('form-employes');
    delete form.dataset.editingIndex;
    form.querySelector('button[type="submit"]').textContent = 'Enregistrer Employé';
}

function searchEmployees() {
    const searchTerm = document.getElementById('search-employe-input').value.toLowerCase();
    
    let filteredList = employees;
    if (searchTerm) {
        filteredList = filteredList.filter(emp => 
            emp.nomPrenom.toLowerCase().includes(searchTerm) ||
            emp.codeService.toLowerCase().includes(searchTerm)
        );
    }
    loadEmployeesToTable(filteredList);
}

// --- Populate Employee Selects (Dropdowns) ---

function populateEmployeeSelects() {
    const selects = document.querySelectorAll('#code-service-hs, #code-service-abs, #code-service-ghs, #bilan-code-service, #rapport-code-service');
    selects.forEach(select => {
        const selectedValue = select.value;
        select.innerHTML = '<option value="">Sélectionner un code de service</option>';
        employees.forEach(emp => {
            const option = document.createElement('option');
            option.value = emp.codeService;
            option.textContent = `${emp.codeService} - ${emp.nomPrenom}`;
            select.appendChild(option);
        });
        if ([...select.options].some(option => option.value === selectedValue)) {
            select.value = selectedValue;
        } else {
            select.value = "";
        }
        select.dispatchEvent(new Event('change'));
    });
}

function updateEmployeeInfoHS() {
    const codeService = document.getElementById('code-service-hs').value;
    const employee = employees.find(emp => emp.codeService === codeService);
    document.getElementById('nom-prenom-hs').value = employee ? employee.nomPrenom : '';
}

function updateEmployeeInfoAbs() {
    const codeService = document.getElementById('code-service-abs').value;
    const employee = employees.find(emp => emp.codeService === codeService);
    document.getElementById('nom-prenom-abs').value = employee ? employee.nomPrenom : '';
    calculateAbsenceGain();
}

function updateEmployeeInfoGains() {
    const codeService = document.getElementById('code-service-ghs').value;
    const mois = document.getElementById('mois-ghs').value;
    const annee = parseInt(document.getElementById('annee-ghs').value, 10);
    const employee = employees.find(emp => emp.codeService === codeService);

    document.getElementById('nom-prenom-ghs').value = employee ? employee.nomPrenom : '';

    if (employee && mois && annee) {
        const filteredHours = extraHours.filter(eh =>
            eh.codeService === codeService &&
            new Date(eh.date).getMonth() === getMonthNumber(mois) &&
            new Date(eh.date).getFullYear() === annee
        );

        let totalExtraHours = 0;
        filteredHours.forEach(eh => {
            totalExtraHours += parseFloat(eh.totalHeuresSupp);
        });

        const ratePerHour = 2000;
        const gainExtraHours = totalExtraHours * ratePerHour;

        const filteredAbsences = absences.filter(abs =>
            abs.codeService === codeService &&
            new Date(abs.dateAbsence).getMonth() === getMonthNumber(mois) &&
            new Date(abs.dateAbsence).getFullYear() === annee
        );

        let totalAbsenceGain = 0;
        filteredAbsences.forEach(abs => {
            totalAbsenceGain += parseFloat(abs.gainAbsence);
        });

        const netGain = gainExtraHours - totalAbsenceGain;

        document.getElementById('total-heures-supp-ghs').value = totalExtraHours.toFixed(2);
        document.getElementById('gain-heures-supp-ghs').value = gainExtraHours.toFixed(2);
        document.getElementById('gain-absence-ghs').value = totalAbsenceGain.toFixed(2);
        document.getElementById('heure-supp-net-ghs').value = netGain.toFixed(2);

    } else {
        document.getElementById('total-heures-supp-ghs').value = '';
        document.getElementById('gain-heures-supp-ghs').value = '';
        document.getElementById('gain-absence-ghs').value = '';
        document.getElementById('heure-supp-net-ghs').value = '';
    }
}

// --- Extra Hours Management ---

function addExtraHour(event) {
    event.preventDefault();

    const codeService = document.getElementById('code-service-hs').value;
    const nomPrenom = document.getElementById('nom-prenom-hs').value;
    const heureArrivee = document.getElementById('heure-arrivee-hs').value;
    const heureDepart = document.getElementById('heure-depart-hs').value;
    const date = document.getElementById('date-hs').value;

    if (!codeService || !heureArrivee || !heureDepart || !date) {
        showMessage("Veuillez remplir tous les champs obligatoires.", 'error');
        return;
    }

    const [h1, m1] = heureArrivee.split(':').map(Number);
    const [h2, m2] = heureDepart.split(':').map(Number);
    const startTime = new Date(1970, 0, 1, h1, m1);
    let endTime = new Date(1970, 0, 1, h2, m2);

    if (endTime < startTime) {
        endTime.setDate(endTime.getDate() + 1);
    }

    const totalHeuresSupp = (endTime - startTime) / (1000 * 60 * 60);

    if (totalHeuresSupp <= 0) {
        showMessage("L'heure de départ doit être après l'heure d'arrivée.", 'error');
        return;
    }

    const newExtraHour = {
        codeService, nomPrenom, heureArrivee, heureDepart, date,
        totalHeuresSupp: totalHeuresSupp.toFixed(2)
    };

    extraHours.push(newExtraHour);
    localStorage.setItem('extraHours', JSON.stringify(extraHours));
    showMessage('Heure supplémentaire enregistrée avec succès !', 'success');
    
    document.getElementById('form-heures-supp').reset();
    document.getElementById('date-hs').value = new Date().toISOString().split('T')[0];
    updateEmployeeInfoHS();
    loadExtraHoursToTable();
}

function loadExtraHoursToTable() {
    const tableBody = document.querySelector('#table-heures-supp tbody');
    tableBody.innerHTML = '';

    extraHours.forEach((eh, index) => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = eh.codeService;
        row.insertCell(1).textContent = eh.nomPrenom;
        row.insertCell(2).textContent = eh.heureArrivee;
        row.insertCell(3).textContent = eh.heureDepart;
        row.insertCell(4).textContent = eh.date;
        row.insertCell(5).textContent = eh.totalHeuresSupp;

        const actionCell = row.insertCell(6);
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Supprimer';
        deleteButton.classList.add('delete-btn');
        deleteButton.onclick = () => deleteExtraHour(index);
        actionCell.appendChild(deleteButton);
    });
}

function deleteExtraHour(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette heure supplémentaire ?')) {
        extraHours.splice(index, 1);
        localStorage.setItem('extraHours', JSON.stringify(extraHours));
        showMessage('Heure supplémentaire supprimée.', 'success');
        loadExtraHoursToTable();
    }
}

// --- Absence Management ---

function calculateAbsenceGain() {
    const nombreJoursAbs = parseFloat(document.getElementById('nombre-jours-abs').value);
    const codeService = document.getElementById('code-service-abs').value;
    const dailyRate = 1000;

    if (isNaN(nombreJoursAbs) || nombreJoursAbs <= 0 || !codeService) {
        document.getElementById('gain-absence-abs').value = '';
        return;
    }

    const gainAbsence = nombreJoursAbs * dailyRate;
    document.getElementById('gain-absence-abs').value = gainAbsence.toFixed(2);
}

function addAbsence(event) {
    event.preventDefault();

    const codeService = document.getElementById('code-service-abs').value;
    const nomPrenom = document.getElementById('nom-prenom-abs').value;
    const nombreJours = parseFloat(document.getElementById('nombre-jours-abs').value);
    const dateAbsence = document.getElementById('date-abs').value;
    const gainAbsence = parseFloat(document.getElementById('gain-absence-abs').value);

    if (!codeService || !nomPrenom || isNaN(nombreJours) || nombreJours <= 0 || !dateAbsence || isNaN(gainAbsence)) {
        showMessage("Veuillez remplir tous les champs d'absence correctement.", 'error');
        return;
    }

    const newAbsence = {
        codeService, nomPrenom, nombreJours, dateAbsence,
        gainAbsence: gainAbsence.toFixed(2)
    };
    
    absences.push(newAbsence);
    localStorage.setItem('absences', JSON.stringify(absences));
    showMessage('Absence enregistrée avec succès !', 'success');
    
    document.getElementById('form-absences').reset();
    document.getElementById('date-abs').value = new Date().toISOString().split('T')[0];
    updateEmployeeInfoAbs();
    loadAbsencesToTable();
}

function loadAbsencesToTable() {
    const tableBody = document.querySelector('#table-absences tbody');
    tableBody.innerHTML = '';

    absences.forEach((abs, index) => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = abs.codeService;
        row.insertCell(1).textContent = abs.nomPrenom;
        row.insertCell(2).textContent = abs.nombreJours;
        row.insertCell(3).textContent = abs.dateAbsence;
        row.insertCell(4).textContent = abs.gainAbsence;

        const actionCell = row.insertCell(5);
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Supprimer';
        deleteButton.classList.add('delete-btn');
        deleteButton.onclick = () => deleteAbsence(index);
        actionCell.appendChild(deleteButton);
    });
}

function deleteAbsence(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette absence ?')) {
        absences.splice(index, 1);
        localStorage.setItem('absences', JSON.stringify(absences));
        showMessage('Absence supprimée.', 'success');
        loadAbsencesToTable();
    }
}

// --- Gain Management ---

function addGain(event) {
    event.preventDefault();

    const codeService = document.getElementById('code-service-ghs').value;
    const nomPrenom = document.getElementById('nom-prenom-ghs').value;
    const mois = document.getElementById('mois-ghs').value;
    const annee = parseInt(document.getElementById('annee-ghs').value, 10);
    const totalHeuresSupp = parseFloat(document.getElementById('total-heures-supp-ghs').value);
    const gainHeuresSupp = parseFloat(document.getElementById('gain-heures-supp-ghs').value);
    const gainAbsence = parseFloat(document.getElementById('gain-absence-ghs').value);
    const heureSuppNet = parseFloat(document.getElementById('heure-supp-net-ghs').value);

    if (!codeService || !mois || isNaN(annee) || isNaN(totalHeuresSupp) || isNaN(gainHeuresSupp) || isNaN(gainAbsence) || isNaN(heureSuppNet)) {
        showMessage("Veuillez remplir tous les champs du gain correctement.", 'error');
        return;
    }

    const existingGainIndex = gains.findIndex(g => g.codeService === codeService && g.mois === mois && g.annee === annee);

    const newGain = {
        codeService, nomPrenom, mois, annee,
        totalHeuresSupp: totalHeuresSupp.toFixed(2),
        gainHeuresSupp: gainHeuresSupp.toFixed(2),
        gainAbsence: gainAbsence.toFixed(2),
        heureSuppNet: heureSuppNet.toFixed(2)
    };

    if (existingGainIndex !== -1) {
        if (confirm('Un gain existe déjà pour cet employé. Voulez-vous le mettre à jour ?')) {
            gains[existingGainIndex] = newGain;
            showMessage('Gain mis à jour avec succès !', 'success');
        } else {
            return;
        }
    } else {
        gains.push(newGain);
        showMessage('Gain enregistré avec succès !', 'success');
    }

    localStorage.setItem('gains', JSON.stringify(gains));
    loadGainsToTable();
    document.getElementById('form-gains-heures-supp').reset();
    document.getElementById('annee-ghs').value = new Date().getFullYear();
    updateEmployeeInfoGains();
}

function loadGainsToTable() {
    const tableBody = document.querySelector('#table-gains tbody');
    tableBody.innerHTML = '';

    gains.forEach((gain, index) => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = gain.codeService;
        row.insertCell(1).textContent = gain.nomPrenom;
        row.insertCell(2).textContent = gain.mois;
        row.insertCell(3).textContent = gain.annee;
        row.insertCell(4).textContent = gain.totalHeuresSupp;
        row.insertCell(5).textContent = gain.gainHeuresSupp;
        row.insertCell(6).textContent = gain.gainAbsence;
        row.insertCell(7).textContent = gain.heureSuppNet;

        const actionCell = row.insertCell(8);
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Supprimer';
        deleteButton.classList.add('delete-btn');
        deleteButton.onclick = () => deleteGain(index);
        actionCell.appendChild(deleteButton);
    });
}

function deleteGain(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce gain ?')) {
        gains.splice(index, 1);
        localStorage.setItem('gains', JSON.stringify(gains));
        showMessage('Gain supprimé.', 'success');
        loadGainsToTable();
    }
}

// --- Bilan and Charts ---

function generateBilan(event) {
    event.preventDefault();

    const codeServiceBilan = document.getElementById('bilan-code-service').value;
    const moisBilan = document.getElementById('mois-bilan').value;
    const anneeBilan = parseInt(document.getElementById('annee-bilan').value, 10);

    let filteredGains = gains;

    if (codeServiceBilan) {
        filteredGains = filteredGains.filter(gain => gain.codeService === codeServiceBilan);
    }
    if (moisBilan) {
        filteredGains = filteredGains.filter(gain => gain.mois === moisBilan);
    }
    if (anneeBilan) {
        filteredGains = filteredGains.filter(gain => gain.annee === anneeBilan);
    }

    const totalHoursSum = filteredGains.reduce((sum, gain) => sum + parseFloat(gain.totalHeuresSupp), 0);
    const totalGainsSum = filteredGains.reduce((sum, gain) => sum + parseFloat(gain.heureSuppNet), 0);

    document.getElementById('total-heures-supp-bilan').textContent = totalHoursSum.toFixed(2);
    document.getElementById('total-gains-bilan').textContent = totalGainsSum.toFixed(2) + ' FCFA';

    const chartLabels = filteredGains.map(gain => `${gain.nomPrenom} (${gain.mois} ${gain.annee})`);
    const chartHoursData = filteredGains.map(gain => parseFloat(gain.totalHeuresSupp));
    const chartGainData = filteredGains.map(gain => parseFloat(gain.heureSuppNet));

    renderCharts(chartLabels, chartHoursData, chartGainData);
}

function renderCharts(labels, hoursData, gainData) {
    const hoursCtx = document.getElementById('hoursChart').getContext('2d');
    const gainCtx = document.getElementById('gainChart').getContext('2d');

    if (hoursChart) hoursChart.destroy();
    if (gainChart) gainChart.destroy();

    hoursChart = new Chart(hoursCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Total Heures Supplémentaires (h)',
                data: hoursData,
                backgroundColor: 'rgba(54, 162, 235, 0.6)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true } }
        }
    });

    gainChart = new Chart(gainCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Gain Net Heure Supp (FCFA)',
                data: gainData,
                backgroundColor: 'rgba(75, 192, 192, 0.6)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1,
                fill: false
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true } }
        }
    });
}

// --- Report Generation ---

function generateReport(event) {
    event.preventDefault();

    const codeService = document.getElementById('rapport-code-service').value;
    const mois = document.getElementById('rapport-mois').value;
    const annee = parseInt(document.getElementById('rapport-annee').value, 10);
    const responsableName = document.getElementById('responsable-name-input').value || 'Non spécifié';
    
    if (!codeService || !mois || isNaN(annee)) {
        showMessage('Veuillez sélectionner un employé, un mois et une année pour générer le rapport.', 'error');
        return;
    }

    const employee = employees.find(emp => emp.codeService === codeService);
    if (!employee) {
        showMessage('Employé non trouvé.', 'error');
        return;
    }

    const gain = gains.find(g => g.codeService === codeService && g.mois === mois && g.annee === annee);
    if (!gain) {
        showMessage('Aucun gain n\'est enregistré pour cet employé pour ce mois et cette année.', 'error');
        return;
    }

    const totalHeuresSupp = gain.totalHeuresSupp;
    const gainHeuresSupp = gain.gainHeuresSupp;
    const gainAbsence = gain.gainAbsence;
    const heureSuppNet = gain.heureSuppNet;
    const currentDate = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

    const rapportContent = document.getElementById('rapport-content');
    rapportContent.innerHTML = `
        <div class="report-header">
            <h3>Rapport d'Heures Supplémentaires</h3>
            <p><strong>Responsable:</strong> ${responsableName}</p>
            <p><strong>Date du rapport:</strong> ${currentDate}</p>
        </div>
        <div class="report-body">
            <h4>Informations sur l'employé:</h4>
            <p><strong>Code Service:</strong> ${employee.codeService}</p>
            <p><strong>Nom & Prénom:</strong> ${employee.nomPrenom}</p>
            <p><strong>Type d'entreprise:</strong> ${employee.typeEntreprise}</p>
            <h4>Résumé pour ${mois} ${annee}:</h4>
            <ul>
                <li>Total des heures supplémentaires: <strong>${totalHeuresSupp} h</strong></li>
                <li>Gain des heures supplémentaires: <strong>${gainHeuresSupp} FCFA</strong></li>
                <li>Gain (déduction) pour absence: <strong>${gainAbsence} FCFA</strong></li>
                <li>Salaire supplémentaire net: <strong>${heureSuppNet} FCFA</strong></li>
            </ul>
        </div>
        <div class="signature">
            <p>Fait à Brazzaville, le ${currentDate}</p>
            <p>Signature du Responsable:</p>
            <div class="signature-line"></div>
        </div>
    `;
    
    window.print();
}


// --- New Print Functions ---
function printGainsList() {
    const mois = document.getElementById('print-mois').value;
    const annee = parseInt(document.getElementById('print-annee').value, 10);
    const responsableName = document.getElementById('responsable-name-input').value || 'Non spécifié';

    let filteredGains = gains;

    if (mois && mois !== '') {
        filteredGains = filteredGains.filter(gain => gain.mois === mois);
    }
    if (annee && !isNaN(annee)) {
        filteredGains = filteredGains.filter(gain => gain.annee === annee);
    }

    createPrintWindow(filteredGains, responsableName);
}

function printGainsSearch() {
    const searchTerm = document.getElementById('search-print-input').value.toLowerCase();
    const responsableName = document.getElementById('responsable-name-input').value || 'Non spécifié';
    
    if (searchTerm.length < 3) {
        showMessage('Veuillez entrer au moins 3 caractères pour la recherche.', 'error');
        return;
    }

    let filteredGains = gains.filter(gain => 
        gain.nomPrenom.toLowerCase().includes(searchTerm) ||
        gain.codeService.toLowerCase().includes(searchTerm)
    );

    createPrintWindow(filteredGains, responsableName);
}


function createPrintWindow(data, responsableName) {
    const now = new Date();
    const dateOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    const currentTime = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

    let printContent = `
        <div style="text-align: center; margin-bottom: 20px;">
            <h2>Liste des Gains des Heures Supplémentaires</h2>
            <p><strong>Responsable:</strong> ${responsableName}</p>
            <p><strong>Date & Heure d'impression:</strong> ${now.toLocaleDateString('fr-FR', dateOptions)} à ${currentTime}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead>
                <tr>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Code Service</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Nom & Prénom</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Mois</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Année</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Total Heures Supp</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Gain Heures Supp (FCFA)</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Gain Absence (FCFA)</th>
                    <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f2f2f2;">Salaire Supp Net (FCFA)</th>
                </tr>
            </thead>
            <tbody>
    `;

    if (data.length === 0) {
        printContent += `<tr><td colspan="8" style="border: 1px solid #ddd; padding: 8px; text-align: center;">Aucun gain trouvé pour l'impression.</td></tr>`;
    } else {
        data.forEach(gain => {
            printContent += `
                <tr>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.codeService}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.nomPrenom}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.mois}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.annee}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.totalHeuresSupp}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.gainHeuresSupp}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.gainAbsence}</td>
                    <td style="border: 1px solid #ddd; padding: 8px;">${gain.heureSuppNet}</td>
                </tr>
            `;
        });
    }

    printContent += `
            </tbody>
        </table>
        <div style="margin-top: 50px;">
            <p style="text-align: right; margin-right: 20px;">Signature:</p>
            <div style="width: 200px; height: 1px; background-color: #000; margin-left: auto; margin-right: 20px;"></div>
        </div>
    `;

    const printWindow = window.open('', '_blank', 'height=600,width=800');
    printWindow.document.write('<html><head><title>Liste des Gains</title>');
    printWindow.document.write('<style>body { font-family: Arial, sans-serif; } table, th, td { border: 1px solid black; border-collapse: collapse; padding: 8px; }</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write(printContent);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
}




//CODE DE PROTECTION



// Définis le mot de passe requis
const motDePasseRequis = '00H1';

// Demande à l'utilisateur d'entrer le mot de passe
let motDePasseSaisi = prompt('Veuillez entrer le mot de passe pour accéder à l\'application.');

// Vérifie si le mot de passe saisi est correct
if (motDePasseSaisi === motDePasseRequis) {
  // Le mot de passe est correct, tu peux continuer
  alert('Accès accordé !');
  // Ici, tu peux mettre tout le code de ton application
  // Par exemple, afficher le contenu de la page
} else {
  // Le mot de passe est incorrect
  alert('Mot de passe incorrect. Accès refusé !');
  // Tu peux rediriger l'utilisateur ou cacher le contenu
  window.location.href = ''; // Exemple de redirection
}
