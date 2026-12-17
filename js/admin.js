
// ============================================================
// 1. ESCAPE HTML (escapeHtml — safety for output)
// ============================================================
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

// ============================================================
// 2. GET ADMIN ROLE (getAdminRole — read from localStorage)
// ============================================================
function getAdminRole() {
  try {
    const user = JSON.parse(localStorage.getItem('mq_user') || 'null');
    return user?.role || '';
  } catch {
    return '';
  }
}

// ============================================================
// 3. APPOINTMENT ACTION BUTTONS (getAppointmentAction — role + status logic)
// ============================================================
function getAppointmentAction(appt, role) {
  const id = Number(appt.id);
  const status = String(appt.status || '');

  if (!Number.isInteger(id) || id < 1) return '—';

  // If the appointment is Cancelled, show nothing.
  if (status === 'Cancelled') return '—';

  // Receptionist can only Check-In a Confirmed appointment.
  if (role === 'receptionist') {
    if (status === 'Confirmed') {
      return `<button class="btn btn-sm" onclick="updateQueue(${id}, 'checkin')">Check-In</button>`;
    }
    return '—';
  }

  // Admin can Call or mark Done (unless already Completed).
  if (role === 'admin') {
    if (status === 'Completed') return '—'; // No buttons if done
    
    return `
      <button class="btn btn-sm" onclick="updateQueue(${id}, 'call')" style="margin-right: 5px;">Call</button>
      <button class="btn btn-sm" onclick="updateQueue(${id}, 'done')" style="background: #10b981; color: white;">Done</button>
    `;
  }

  return '—';
}

// ============================================================
// 4. LOAD DASHBOARD (loadAdminDashboard — fetch + render)
// ============================================================
async function loadAdminDashboard() {
  const tbody = document.getElementById('adminTableBody');
  if (!tbody) return;

  try {
    const res = await fetch('api/get_admin_data.php', { cache: 'no-store' });
    const data = await res.json();

    if (!res.ok || !data.success) throw new Error(data.message);

    // fill in the three stat numbers
    document.getElementById('statTotal').textContent = data.stats.total;
    document.getElementById('statQueue').textContent = data.stats.inQueue;
    document.getElementById('statCompleted').textContent = data.stats.completed;

    // nothing to show today?
    if (!data.appointments.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No appointments today.</td></tr>';
      return;
    }

    const role = getAdminRole();

    // build one <tr> per appointment
    tbody.innerHTML = data.appointments.map((appt) => {
      const status = String(appt.status || 'Unknown');
      let badgeClass = 'waiting';
      if (status === 'Confirmed' || status === 'Ready') badgeClass = 'confirmed';
      if (status === 'Completed') badgeClass = 'completed';
      if (status === 'Serving') badgeClass = 'serving';

      const patientName = `${appt.first_name || ''} ${appt.last_name || ''}`.trim();

      return `<tr>
        <td><strong>${escapeHtml(appt.queue_number || '—')}</strong></td>
        <td>${escapeHtml(patientName)}</td>
        <td>${escapeHtml(appt.doctor || '—')}</td>
        <td>${escapeHtml(appt.appt_time || '—')}</td>
        <td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
        <td>${getAppointmentAction(appt, role)}</td>
      </tr>`;
    }).join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:red;">Error loading data.</td></tr>';
  }
}

// ============================================================
// 5. UPDATE QUEUE (updateQueue — POST an action)
// ============================================================
async function updateQueue(appointmentId, action) {
  try {
    const res = await fetch('api/update_queue.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointment_id: appointmentId, action })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message);
    await loadAdminDashboard(); // refresh the table after the change
  } catch (err) {
    alert(err.message || 'Error updating.');
  }
}

// ============================================================
// 6. AUTO-START + AUTO-REFRESH (run on load + every 5s)
// ============================================================
if (document.getElementById('adminTableBody')) {
  loadAdminDashboard();
  setInterval(loadAdminDashboard, 5000);
}