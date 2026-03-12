const defaultAppointments = [
  {
    userName: "User",
    date: "2026-03-05",
    providerType: "NGO",
    providerName: "Aasara Foundation",
    purpose: "Volunteering discussion",
    status: "Confirmed"
  },
  {
    userName: "User",
    date: "2026-03-10",
    providerType: "LAWYER",
    providerName: "Rebecca John",
    purpose: "Personal Meeting",
    status: "Pending"
  },
  {
    userName: "User",
    date: "2026-03-12",
    providerType: "NGO",
    providerName: "DHRDNet",
    purpose: "Awareness Program",
    status: "Confirmed"
  },
  {
    userName: "User",
    date: "2026-03-08",
    providerType: "LAWYER",
    providerName: "Anand Grover",
    purpose: "Legal consultation on property rights",
    status: "Pending"
  },
  {
    userName: "User",
    date: "2026-03-12",
    providerType: "NGO",
    providerName: "Dhanak",
    purpose: "Support for inter-faith marriage",
    status: "Confirmed"
  },
  {
    userName: "User",
    date: "2026-03-15",
    providerType: "LAWYER",
    providerName: "Vrinda Grover",
    purpose: "Human rights violation case",
    status: "Cancelled"
  }
];

document.addEventListener("DOMContentLoaded", () => {
  // Check if user is logged in
  const loggedInUser = localStorage.getItem('currentUser');
  if (!loggedInUser) {
    window.location.href = './login.html';
    return;
  }

  const user = JSON.parse(loggedInUser);
  // If provider tries to access user dashboard, redirect to provider dashboard
  if (user.type !== 'USER') {
    window.location.href = './provider-dashboard.html';
    return;
  }

  loadUsername(user.name);
  loadAppointments(user.name);
});

function loadUsername(name) {
  document.getElementById("username").innerText = name || "User";
}

async function loadAppointments(currentUserName) {
  const tableBody = document.getElementById("appointment-list");
  const noAppointments = document.getElementById("no-appointments");
  const loggedInUser = JSON.parse(localStorage.getItem('currentUser'));

  try {
    const response = await fetch(`http://localhost:8000/api/appointments/all?email=${loggedInUser.email}`);
    if (!response.ok) throw new Error("Failed to fetch appointments");
    
    const appointments = await response.json();

    tableBody.innerHTML = "";

    if (appointments.length === 0) {
      noAppointments.style.display = "block";
      return;
    }

    noAppointments.style.display = "none";

    appointments.forEach(app => {
      const row = document.createElement("tr");

      row.innerHTML = `
        <td>${app.appointment_date}</td>
        <td>
          <span class="badge ${app.appointment_type.toLowerCase()}">
            ${app.appointment_type}
          </span>
        </td>
        <td>${app.provider_name}</td>
        <td>${app.purpose}</td>
        <td>
          <span class="status ${app.status.toLowerCase()}">
            ${app.status}
          </span>
        </td>
      `;

      tableBody.appendChild(row);
    });
  } catch (error) {
    console.error("Error loading appointments:", error);
    noAppointments.innerText = "Error loading appointments. Please try again later.";
    noAppointments.style.display = "block";
  }
}

// Logout functionality
const logoutBtn = document.querySelector(".logout-link");
if (logoutBtn) {
  logoutBtn.addEventListener("click", (e) => {
    localStorage.removeItem('currentUser');
  });
}
