const API_URL = "http://localhost:8000/api";

document.addEventListener("DOMContentLoaded", () => {
    // Check if user is logged in
    const loggedInUser = localStorage.getItem('currentUser');
    if (!loggedInUser) {
        window.location.href = './login.html';
        return;
    }

    const provider = JSON.parse(loggedInUser);
    if (provider.type === 'USER') {
        window.location.href = './userdashboard.html';
        return;
    }

    renderDashboard(provider);
});

async function renderDashboard(provider) {
    const providerNameEl = document.getElementById("provider-name");
    const providerBadgeEl = document.getElementById("provider-badge");

    if (providerNameEl) providerNameEl.innerText = provider.name;

    if (providerBadgeEl) {
        providerBadgeEl.innerText = provider.type;
        providerBadgeEl.className = `badge ${provider.type.toLowerCase()}`;
    }

    try {
        // Fetch appointments for this provider from the API
        const response = await fetch(`${API_URL}/appointments/all?provider_name=${encodeURIComponent(provider.name)}&appointment_type=${provider.type}`);
        if (!response.ok) throw new Error("Failed to fetch appointments");
        
        const appointments = await response.json();

        // SEPARATE LISTS
        const newAppointments = appointments.filter(app => app.status === 'Pending');
        const historyAppointments = appointments.filter(app => app.status !== 'Pending');

        // RENDER NEW APPOINTMENTS
        renderTable("new-appointment-list", "no-new-appointments", "new-appointment-table", newAppointments);

        // RENDER HISTORY
        renderTable("history-appointment-list", "no-history-appointments", "history-appointment-table", historyAppointments);
    } catch (error) {
        console.error("Error loading dashboard:", error);
    }
}

function renderTable(listId, noDataId, tableId, data) {
    const tableBody = document.getElementById(listId);
    const noDataDiv = document.getElementById(noDataId);
    const tableDiv = document.getElementById(tableId);

    tableBody.innerHTML = "";

    if (data.length === 0) {
        noDataDiv.style.display = "block";
        tableDiv.style.display = "none";
        return;
    }

    noDataDiv.style.display = "none";
    tableDiv.style.display = "table";

    data.forEach(app => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${app.appointment_date}</td>
            <td>${app.full_name}</td>
            <td>${app.email}</td>
            <td>${app.purpose}</td>
            <td>
                <span class="status ${app.status.toLowerCase()}">${app.status}</span>
            </td>
            <td>
                <div class="card-actions" style="display:flex; gap:10px;">
                    ${app.status === 'Pending' ? `
                        <button class="action-btn btn-approve" onclick="updateStatus(${app.id}, 'Approved')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                    ` : ''}
                    ${app.status !== 'Deleted' && app.status !== 'Rejected' ? `
                        <button class="action-btn btn-delete" onclick="deleteAppointment(${app.id})">
                            <i class="fas fa-trash-alt"></i> ${app.status === 'Pending' ? 'Reject' : 'Delete'}
                        </button>
                    ` : ''}
                </div>
            </td>
        `;

        tableBody.appendChild(row);
    });
}


// Global functions for actions
window.updateStatus = async (id, newStatus) => {
    try {
        const response = await fetch(`${API_URL}/appointments/${id}?status=${newStatus}`, {
            method: 'PUT'
        });
        
        if (response.ok) {
            alert(`Appointment ${newStatus} Successfully!`);
            // Re-render
            const provider = JSON.parse(localStorage.getItem('currentUser'));
            renderDashboard(provider);
        } else {
            alert("Failed to update status");
        }
    } catch (error) {
        console.error("Error updating status:", error);
    }
};

window.deleteAppointment = async (id) => {
    if (confirm("Are you sure you want to delete this appointment?")) {
        try {
            const response = await fetch(`${API_URL}/appointments/${id}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                // Re-render
                const provider = JSON.parse(localStorage.getItem('currentUser'));
                renderDashboard(provider);
            } else {
                alert("Failed to delete appointment");
            }
        } catch (error) {
            console.error("Error deleting appointment:", error);
        }
    }
};

// Logout functionality
document.addEventListener("DOMContentLoaded", () => {
    const logoutBtn = document.querySelector(".logout-link");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            localStorage.removeItem('currentUser');
        });
    }
});
