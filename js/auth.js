function togglePassword(id, btn) {
  const input = document.getElementById(id);
  if (input) {
    input.type = input.type === 'password' ? 'text' : 'password';
    if (btn) btn.setAttribute('aria-pressed', input.type === 'text');
  }
}

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg || '';
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('mq_user') || 'null');
  } catch {
    return null;
  }
}

function redirectByRole(role) {
  if (role === 'patient') {
    window.location.replace('patient-dashboard.html');
  } else if (role === 'nurse') {
    window.location.replace('nurse-dashboard.html');
  } else {
    window.location.replace('admin-dashboard.html');
  }
}

function logout() {
  localStorage.removeItem('mq_user');
  window.location.href = 'index.html';
}

document.addEventListener('DOMContentLoaded', () => {
  const user = getCurrentUser();
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');

  // Show the signed-in patient's name.
  const nameEl = document.getElementById('patientName');
  if (user && nameEl) {
    nameEl.textContent = user.name || user.email || 'Patient';
  }

  // Keep signed-in users off the login and signup pages.
  if (user && (loginForm || signupForm)) {
    redirectByRole(user.role);
    return;
  }

  // Apply staff-specific dashboard labels and navigation.
  if (user) {
    const navSchedules = document.getElementById('navSchedules');
    const navReports = document.getElementById('navReports');
    const pageTitle = document.querySelector('.page h1');
    const logo = document.querySelector('.topbar .logo');

    if (user.role === 'nurse') {
      // If a nurse somehow visits the admin page, hide everything and send them to go to their page
      if (window.location.pathname.includes('admin-dashboard.html')) {
        if (pageTitle) pageTitle.textContent = 'Please use the Nurse Dashboard';
        if (document.getElementById('adminTableBody')) {
            document.getElementById('adminTableBody').innerHTML = `<tr><td colspan="6" style="text-align:center;"><a href="nurse-dashboard.html" class="btn btn-primary" style="margin-top: 10px;">Go to Nurse Dashboard</a></td></tr>`;
        }
      }
    } else if (user.role === 'receptionist') {
      if (logo) logo.textContent = '🩺 MediQueue Reception';
      if (navReports) navReports.style.display = 'none';
      
      // Only change the title if we are on the main dashboard
      if (pageTitle && window.location.pathname.includes('admin-dashboard.html')) {
        pageTitle.textContent = 'Reception Dashboard';
      }
    }

    // for Security Redirects (this prevents the patients from accessing admin pages)
    if (user.role === 'patient' && !window.location.pathname.endsWith('patient-dashboard.html') && !window.location.pathname.endsWith('book-appointment.html') && !window.location.pathname.endsWith('queue-status.html')) {
      window.location.replace('patient-dashboard.html');
      return;
    }
    
    if (user.role !== 'patient' && window.location.pathname.endsWith('patient-dashboard.html')) {
      redirectByRole(user.role);
      return;
    }
  }

  // ---the main LOGIN LOGIC ---
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;

      try {
        const res = await fetch('api/login.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }) 
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showError('passwordError', data.message || 'Login failed.');
          return;
        }

        localStorage.setItem('mq_user', JSON.stringify(data.user));
        redirectByRole(data.user.role);
      } catch (err) {
        alert('Server error. Open http://localhost/clinic_que/ rather than Live Server.');
      }
    });
  }

  // --- SIGNUP LOGIC ---
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const data = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('signupEmail').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        dob: document.getElementById('dob').value,
        gender: document.getElementById('gender').value,
        password: document.getElementById('signupPassword').value
      };

      if (data.password.length < 8) {
        showError('signupPasswordError', 'Min 8 characters');
        return;
      }

      try {
        const res = await fetch('api/register.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();

        if (!res.ok || !result.success) {
          showError('signupEmailError', result.message || 'Signup failed.');
          return;
        }

        alert('Account created! Please sign in.');
        window.location.href = 'index.html';
      } catch (err) {
        alert('Server error. Open http://localhost/clinic_que/ rather than Live Server.');
      }
    });
  }
});