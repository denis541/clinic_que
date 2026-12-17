<?php

// api/get_admin_data.php gets the data from the db to the admin page
header('Content-Type: application/json');
require 'db.php'; 

$today = date('Y-m-d');

try {
    
    // 1. STATS FOR TODAY (gets todays data)
    $statsQuery = "
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed
        FROM appointments 
        WHERE appt_date = '$today'
    ";
    $statsResult = $conn->query($statsQuery);
    $stats = $statsResult->fetch_assoc();

    // 2. QUEUE STATS (shows the live queue)
    
    $queueStatsQuery = "SELECT COUNT(*) as in_queue FROM queue WHERE status IN ('Waiting', 'Serving')";
    $queueResult = $conn->query($queueStatsQuery);
    $inQueue = $queueResult->fetch_assoc()['in_queue'];

    // 3. TODAY'S APPOINTMENTS LIST (with patient name + queue status)
    $listQuery = "
        SELECT a.id, a.queue_number, a.doctor, a.appt_time, a.status, a.room_number,
               u.first_name, u.last_name
        FROM appointments a
        JOIN users u ON a.patient_id = u.id
        WHERE a.appt_date = '$today'
        ORDER BY a.appt_time ASC
    ";
    $listResult = $conn->query($listQuery);

    $appointments = [];
    if ($listResult) {
        while ($row = $listResult->fetch_assoc()) {
            // check the queue table: if this appointment is being served,
            // override the status so the admin sees "Serving"
            $checkQueue = $conn->query("SELECT status FROM queue WHERE appointment_id = " . $row['id']);
            if ($checkQueue && $checkQueue->num_rows > 0) {
                $qStatus = $checkQueue->fetch_assoc()['status'];
                if ($qStatus === 'Serving') {
                    $row['status'] = 'Serving'; 
                }
            }
            $appointments[] = $row;
        }
    }

    // 4. RESPONSE / ERROR HANDLER (JSON output or error message)
    echo json_encode([
        'success' => true,
        'stats' => [
            'total' => $stats['total'] ?? 0,
            'inQueue' => $inQueue,
            'completed' => $stats['completed'] ?? 0
        ],
        'appointments' => $appointments
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>