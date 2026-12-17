<?php
// api/get_schedules.php
header('Content-Type: application/json');
require 'db.php'; // Uses your mysqli $conn

$date = $_GET['date'] ?? date('Y-m-d');

$query = "
    SELECT a.queue_number, a.appt_time, a.doctor AS doctor_name, a.department, a.status,
           u.first_name, u.last_name, u.phone
    FROM appointments a
    JOIN users u ON a.patient_id = u.id
    WHERE a.appt_date = ? AND a.status != 'Cancelled'
    ORDER BY a.appt_time ASC
";

$stmt = $conn->prepare($query);
$stmt->bind_param("s", $date);
$stmt->execute();
$result = $stmt->get_result();

$appointments = [];
while ($row = $result->fetch_assoc()) {
    $appointments[] = $row;
}

echo json_encode(['success' => true, 'appointments' => $appointments]);
?>