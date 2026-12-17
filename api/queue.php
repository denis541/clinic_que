<?php
// api/queue.php
header('Content-Type: application/json');
require 'db.php';
session_start();

$today = date('Y-m-d');
$current_user_id = $_SESSION['user_id'] ?? 0;

try {
    // 1. Get the MOST RECENT serving patient
    $servingQuery = "
        SELECT q.queue_number, a.room_number 
        FROM queue q
        JOIN appointments a ON q.appointment_id = a.id
        WHERE q.status = 'Serving' AND a.appt_date = ?
        ORDER BY q.updated_at DESC
        LIMIT 1
    ";
    $stmt = $conn->prepare($servingQuery);
    $stmt->bind_param("s", $today);
    $stmt->execute();
    $serving = $stmt->get_result()->fetch_assoc();

    // 2. Get the list of waiting AND serving patients
    $waitingQuery = "
        SELECT q.queue_number, q.status, a.patient_id
        FROM queue q
        JOIN appointments a ON q.appointment_id = a.id
        WHERE q.status IN ('Waiting', 'Serving') AND a.appt_date = ?
        ORDER BY q.id ASC
    ";
    $stmt2 = $conn->prepare($waitingQuery);
    $stmt2->bind_param("s", $today);
    $stmt2->execute();
    $waitingResult = $stmt2->get_result();
    
    $queueList = [];
    $myItem = null;

    while ($row = $waitingResult->fetch_assoc()) {
        $isMe = ($row['patient_id'] == $current_user_id) ? 'You' : 'Patient';
        
        if ($row['patient_id'] == $current_user_id) {
            $myItem = [
                'num' => $row['queue_number'],
                'status' => $row['status']
            ];
        }

        $queueList[] = [
            'num' => $row['queue_number'],
            'name' => $isMe,
            'status' => $row['status']
        ];
    }

    //encode data into json for easy manipulation
    echo json_encode([
        'success' => true,
        'nowServing' => $serving ? $serving['queue_number'] : '—',
        'roomNumber' => $serving && $serving['room_number'] ? $serving['room_number'] : 'Consultation Room',
        'myNumber' => $myItem ? $myItem['num'] : '—',
        'myStatus' => $myItem ? $myItem['status'] : 'No active appointment',
        'list' => $queueList
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>