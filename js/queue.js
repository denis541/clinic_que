async function fetchQueue() {
  try {
    const res = await fetch('api/queue.php');
    const data = await res.json();

    if (data.success) {
      // 1. Update "Now Serving"
      const nowEl = document.getElementById('nowServing');
      if (nowEl) nowEl.textContent = data.nowServing;

      // 2. Update Room
      const deskEl = document.getElementById('roomNumberText');
      if (deskEl) deskEl.textContent = data.roomNumber;

      // 3. Update "My Number"
      const myNumEl = document.getElementById('myNumber');
      const myStatusEl = document.getElementById('myStatus');
      
      if (myNumEl) myNumEl.textContent = data.myNumber;
      if (myStatusEl) myStatusEl.textContent = data.myStatus;

      // 4. Render the Queue List
      const listEl = document.getElementById('queueList');
      if (listEl) {
        if (data.list.length === 0) {
          listEl.innerHTML = `<p style="text-align:center;color:#64748b;padding:20px;">No patients in the queue right now.</p>`;
        } else {
          listEl.innerHTML = data.list.map(item => `
            <div class="queue-item ${item.status === 'Serving' ? 'current' : ''}">
              <span class="q-num">${item.num}</span>
              <span class="q-name">${item.name}</span>
              <span class="q-status">${item.status}</span>
            </div>
          `).join('');
        }
      }
    }
  } catch (err) {
    console.error("Error fetching queue:", err);
  }
}

if (document.getElementById('queueList')) {
  fetchQueue();
  setInterval(fetchQueue, 15000); 
}