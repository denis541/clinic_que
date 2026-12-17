/* ============================================================
   NURSE DASHBOARD (JS) — FILE CONTENTS
   ------------------------------------------------------------
   1. ESCAPE HTML               (escapeHtml — safety for output)
   2. ASSIGN ROOM               (assignRoom — prompt + send room)
   3. LOAD NURSE DASHBOARD      (loadNurseDashboard — fetch + render)
   4. UPDATE QUEUE              (updateQueue — POST action + room)
   5. AUTO-START + AUTO-REFRESH (run on load + every 5s)
   ============================================================ */

/* Nurse Dashboard Logic */

// ============================================================
// 1. ESCAPE HTML (escapeHtml — safety for output)
// ============================================================
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

// ============================================================
// 2. ASSIGN ROOM (assignRoom — prompt + send room)
// ============================================================
function assignRoom(id) {
  const room = prompt("Enter Room Number for this patient:", "Room 1");
  if (room && room.trim() !== '') {
    updateQueue(id, 'assign_room', room.trim());
  }
}

// ============================================================
// 3. LOAD NURSE DASHBOARD (loadNurseDashboard — fetch + render)
// ============================================================
async function loadNurseDashboard() {
  const tbody = document.getElementById('nurseTableBody');
  if (!tbody) return;

  try {
    const res = await fetch('api/get_admin_data.php', { cache: 'no-store' });
    const data = await res.json();

    if (!res.ok || !data.success) throw new Error(data.message);

    // fill the two nurse stat numbers
    document.getElementById('statTotal').textContent = data.stats.total;
    document.getElementById('statQueue').textContent = data.stats.inQueue;

    // nothing to show today?
    if (!data.appointments.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No appointments today.</td></tr>';
      return;
    }

    // build one <tr> per appointment
    tbody.innerHTML = data.appointments.map((appt) => {
      const status = String(appt.status || '');
      const room = appt.room_number ? escapeHtml(appt.room_number) : null;
      
      let badgeClass = 'waiting';
      if (status === 'Confirmed') badgeClass = 'confirmed';
      if (status === 'Ready') badgeClass = 'confirmed'; 
      if (status === 'Completed') badgeClass = 'completed';
      if (status === 'Serving') badgeClass = 'serving';

      const patientName = `${appt.first_name || ''} ${appt.last_name || ''}`.trim();

      // Logic ONLY for the Nurse page alone
      let actionBtn = '—';
      if (status === 'Waiting' && !room) {
        // waiting + no room yet -> offer Assign Room button
        actionBtn = `<button class="btn btn-sm" style="background: #3b82f6; color: white;" onclick="assignRoom(${appt.id})">Assign Room</button>`;
      } else if (status === 'Ready' || room) {
        // already assigned -> show the room
        actionBtn = `<span style="color: #10b981; font-weight: bold;">Assigned: ${room || 'Room'}</span>`;
      } else if (status === 'Confirmed') {
        // not checked in yet -> just a hint
        actionBtn = `<span style="color: #64748b; font-size: 0.85rem;">Wait for Check-In</span>`;
      }

      return `<tr>
        <td><strong>${escapeHtml(appt.queue_number || '—')}</strong></td>
        <td>${escapeHtml(patientName)}</td>
        <td>${escapeHtml(appt.doctor || '—')}</td>
        <td>${escapeHtml(appt.appt_time || '—')}</td>
        <td><span class="badge ${badgeClass}">${escapeHtml(status)}</span></td>
        <td>${actionBtn}</td>
      </tr>`;
    }).join('');
  } catch (err) {
    console.error(err);
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:red;">Error loading data.</td></tr>';
  }
}

// ============================================================
// 4. UPDATE QUEUE (updateQueue — POST action + room)
// ============================================================
async function updateQueue(appointmentId, action, roomNumber = null) {
  try {
    const res = await fetch('api/update_queue.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointment_id: appointmentId, action, room_number: roomNumber })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message);
    await loadNurseDashboard(); // refresh after the change
  } catch (err) {
    alert(err.message || 'Error updating.');
  }
}

// ============================================================
// 5. AUTO-START + AUTO-REFRESH (run on load + every 5s)
// ============================================================
if (document.getElementById('nurseTableBody')) {
  loadNurseDashboard();
  setInterval(loadNurseDashboard, 5000);
}