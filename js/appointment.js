/* ============================================================
   APPOINTMENT.JS — FILE CONTENTS
   ------------------------------------------------------------
   1. PATIENT DASHBOARD          (load + render table + stats)
   2. CANCEL APPOINTMENT         (DELETE request)
   3. BOOKING FORM               (submit + POST request)
   4. DOCTOR FILTERING           (department -> doctor dropdown)
   ============================================================ */

/* APPOINTMENT.JS — booking + listing against api/appointments.php */

// ============================================================
// 1. PATIENT DASHBOARD (load + render table + stats)
// ============================================================
const apptBody = document.getElementById('appointmentsBody');
if (apptBody) {
  (async () => {
    const user = getCurrentUser();
    if (!user) { window.location.href = 'index.html'; return; }

    try {
      // fetch this patient's appointments
      const res = await fetch(`api/appointments.php?patient_id=${user.id}`);
      const data = await res.json();
      const list = data.success ? data.appointments : [];

      // empty state
      if (list.length === 0) {
        apptBody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:24px;">
          No appointments yet. <a href="book-appointment.html">Book your first one →</a></td></tr>`;
      } else {
        // build one row per appointment
        apptBody.innerHTML = list.map(a => `
          <tr>
            <td>${a.date}</td>
            <td>${a.time}</td>
            <td>${a.doctor}</td>
            <td>${a.department}</td>
            <td>
              <span class="badge ${
                a.status === 'Confirmed' ? 'confirmed' : 
                a.status === 'Completed' ? 'completed' : 
                a.status === 'Cancelled' ? 'cancelled' : 
                'waiting' /* Defaults to orange for Waiting/Pending */
              }">${a.status}</span>
            </td>
            <td>
              ${a.status === 'Cancelled'
                ? '—'
                : `<button class="btn btn-sm" onclick="cancelAppointment(${a.id})">Cancel</button>`}
            </td>
          </tr>`).join('');

        // next appointment (first non-cancelled)
        const next = list.find(a => a.status !== 'Cancelled');
        if (next) document.getElementById('nextAppt').textContent = `${next.date} @ ${next.time}`;

        // queue number from the patient's active appointment
        const active = list.find(a => a.status === 'Confirmed' || a.status === 'Waiting' || a.status === 'Serving');
        if (active) {
          document.getElementById('queueNumber').textContent = active.queueNumber || '—';
        }
      }
    } catch (err) {
      console.error('Load appointments error:', err);
      apptBody.innerHTML = `<tr><td colspan="6" style="color:#ef4444;padding:16px;">
        Failed to load appointments. Check the console.</td></tr>`;
    }
  })();
}

// ============================================================
// 2. CANCEL APPOINTMENT (DELETE request)
// ============================================================
async function cancelAppointment(id) {
  if (!confirm('Cancel this appointment?')) return;
  try {
    const res = await fetch('api/appointments.php', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    const data = await res.json();
    if (data.success) {
      location.reload(); // refresh the table after cancelling
    } else {
      alert(data.message || 'Could not cancel');
    }
  } catch (err) {
    console.error(err);
    alert('Server error — check the console');
  }
}

// ============================================================
// 3. BOOKING FORM (submit + POST request)
// ============================================================
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  const dateInput = document.getElementById('date');
  // don't allow picking a date in the past
  dateInput.min = new Date().toISOString().split('T')[0];

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // stop the page from reloading

    const user = getCurrentUser();
    if (!user || !user.id) { window.location.href = 'index.html'; return; }

    // grab all form values
    const appt = {
      department: document.getElementById('department').value,
      doctor:     document.getElementById('doctor').value,
      date:       dateInput.value,
      time:       document.getElementById('time').value,
      reason:     document.getElementById('reason').value
    };

    // required fields check
    if (!appt.department || !appt.doctor || !appt.date || !appt.time) {
      alert('Please fill all required fields.');
      return;
    }

    try {
      const res = await fetch('api/appointments.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: user.id,
          doctor:     appt.doctor,
          department: appt.department,
          date:       appt.date,
          time:       appt.time,
          reason:     appt.reason
        })
      });
      const result = await res.json();

      if (result.success) {
        alert(`✅ Appointment booked!\nQueue number: ${result.queue_number}`);
        window.location.href = 'patient-dashboard.html';
      } else {
        alert(result.message || 'Booking failed');
      }
    } catch (err) {
      console.error('Booking error:', err);
      alert('Server error — check the console');
    }
  });
}

// ============================================================
// 4. DOCTOR FILTERING (department -> doctor dropdown)
// ============================================================
// map of which doctors belong to which department
const doctorsByDept = {
  general: ["Dr. Sarah Kimani", "Dr. James Otieno"],
  pediatrics: ["Dr. James Otieno"],
  cardiology: ["Dr. Aisha Bello", "Dr. Michael Mutua"],
  dermatology: ["Dr. Fatuma Ali"],
  dental: ["Dr. Sarah Kimani"],
  gynecology: ["Dr. Grace Wambui"],
  orthopedics: ["Dr. David Ochieng", "Dr. Fatuma Ali"],
  neurology: ["Dr. Michael Mutua"],
  ophthalmology: ["Dr. Peter Njoroge"],
  psychiatry: ["Dr. Fatuma Ali"],
  physiotherapy: ["Dr. David Ochieng", "Dr. Fatuma Ali"],
  radiology: ["Dr. Aisha Bello"],
  urology: ["Dr. Peter Njoroge"]
};

const deptSelect = document.getElementById('department');
const docSelect = document.getElementById('doctor');

if (deptSelect && docSelect) {
  deptSelect.addEventListener('change', function() {
    const selectedDept = this.value;
    
    // Clear the current doctor options
    docSelect.innerHTML = '<option value="">Select doctor</option>';
    
    if (selectedDept && doctorsByDept[selectedDept]) {
      // Enable the dropdown
      docSelect.disabled = false;
      
      // Add the doctors for this department
      doctorsByDept[selectedDept].forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor;
        option.textContent = doctor;
        docSelect.appendChild(option);
      });
    } else {
      // Disable if no department is selected
      docSelect.disabled = true;
      docSelect.innerHTML = '<option value="">Select department first</option>';
    }
  });
}