<?php
// api/update_queue.php
header('Content-Type: application/json');
require 'db.php'; 

$data = json_decode(file_get_contents('php://input'), true);
$appointment_id = $data['appointment_id'] ?? 0;
$action = $data['action'] ?? '';
$room_number = $data['room_number'] ?? null;

if (!$appointment_id || !$action) {
    echo json_encode(['success' => false, 'message' => 'Missing data']);
    exit;
}

try {
    if ($action === 'call') {
        // 1. Update the queue table to Serving
        $conn->query("UPDATE queue SET status = 'Serving' WHERE appointment_id = $appointment_id");
        // 2. Update the appointments table to Serving
        $conn->query("UPDATE appointments SET status = 'Serving' WHERE id = $appointment_id");

    } elseif ($action === 'done') {
        // 1. Update the queue table to Done
        $conn->query("UPDATE queue SET status = 'Done' WHERE appointment_id = $appointment_id");
        // 2. Update the appointments table to Completed
        $conn->query("UPDATE appointments SET status = 'Completed' WHERE id = $appointment_id");

    } elseif ($action === 'assign_room') {
        $conn->query("UPDATE appointments SET room_number = '$room_number', status = 'Ready' WHERE id = $appointment_id");

    } elseif ($action === 'checkin') {
        $conn->query("UPDATE appointments SET status = 'Waiting' WHERE id = $appointment_id");
        $conn->query("INSERT IGNORE INTO queue (appointment_id, queue_number, status) SELECT id, queue_number, 'Waiting' FROM appointments WHERE id = $appointment_id");
    } elseif ($action === 'cancel') {
        $conn->query("UPDATE appointments SET status = 'Cancelled' WHERE id = $appointment_id");
        $conn->query("DELETE FROM queue WHERE appointment_id = $appointment_id");
    }

    echo json_encode(['success' => true]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>