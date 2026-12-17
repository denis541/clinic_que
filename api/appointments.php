<?php
// ============================================================
// APPOINTMENTS API — FILE CONTENTS
// ------------------------------------------------------------
//  1. VIEW APPOINTMENTS      (GET)
//  2. BOOK APPOINTMENT       (POST)
//  3. CANCEL APPOINTMENT     (DELETE)
//  4. INVALID METHOD         (fallback -> 405)
// ============================================================

require __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'];

// ============================================================
// 1. VIEW APPOINTMENTS (GET)
// ============================================================
if ($method === 'GET') {
    $patientId = intval($_GET['patient_id'] ?? 0);
    if (!$patientId) {
        echo json_encode(['success'=>false,'message'=>'patient_id required']);
        exit;
    }

    $stmt = $conn->prepare(
      "SELECT id, doctor, department, appt_date AS date, appt_time AS time,
              reason, queue_number AS queueNumber, status
       FROM appointments WHERE patient_id = ?
       ORDER BY appt_date DESC, appt_time DESC"
    );
    $stmt->bind_param('i', $patientId);
    $stmt->execute();
    $res = $stmt->get_result();
    $rows = [];
    while ($r = $res->fetch_assoc()) $rows[] = $r;
    echo json_encode(['success' => true, 'appointments' => $rows]);
    $stmt->close();
    $conn->close();
    exit;
}

// ============================================================
// 2. BOOK APPOINTMENT (POST)
// ============================================================
if ($method === 'POST') {
    $data = body_json();

    $patientId  = intval($data['patient_id'] ?? 0);
    $doctor     = $data['doctor']     ?? '';
    $department = $data['department'] ?? '';
    $date       = $data['date']       ?? '';
    $time       = $data['time']       ?? '';
    $reason     = $data['reason']     ?? '';

    if (!$patientId || !$doctor || !$date || !$time) {
        echo json_encode(['success'=>false,'message'=>'Missing fields']);
        exit;
    }

    // check for double booking (same doctor + date + time, not cancelled)
    $stmt = $conn->prepare(
      "SELECT id FROM appointments
       WHERE doctor=? AND appt_date=? AND appt_time=? AND status <> 'Cancelled'"
    );
    $stmt->bind_param('sss', $doctor, $date, $time);
    $stmt->execute();
    $stmt->store_result();
    if ($stmt->num_rows > 0) {
        echo json_encode(['success'=>false,'message'=>'That slot is already booked']);
        exit;
    }
    $stmt->close();

    // generate next queue number for that date (A-001, A-002, ...)
    $stmt = $conn->prepare("SELECT COUNT(*) AS c FROM appointments WHERE appt_date = ?");
    $stmt->bind_param('s', $date);
    $stmt->execute();
    $c = $stmt->get_result()->fetch_assoc()['c'];
    $stmt->close();
    $queueNumber = 'A-' . str_pad($c + 1, 3, '0', STR_PAD_LEFT);

    $stmt = $conn->prepare(
      "INSERT INTO appointments
       (patient_id, doctor, department, appt_date, appt_time, reason, queue_number, status)
       VALUES (?,?,?,?,?,?,?, 'Confirmed')"
    );
    $stmt->bind_param('issssss',
      $patientId, $doctor, $department, $date, $time, $reason, $queueNumber
    );

    if ($stmt->execute()) {
        echo json_encode([
          'success'      => true,
          'message'      => 'Booked',
          'queue_number' => $queueNumber
        ]);
    } else {
        echo json_encode(['success'=>false,'message'=>$stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

// ============================================================
// 3. CANCEL APPOINTMENT (DELETE)
// ============================================================
if ($method === 'DELETE') {
    $data = body_json();
    $id   = intval($data['id'] ?? 0);

    if (!$id) {
        echo json_encode(['success'=>false,'message'=>'id required']);
        exit;
    }

    $stmt = $conn->prepare(
      "UPDATE appointments SET status='Cancelled' WHERE id=? AND status <> 'Cancelled'"
    );
    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        echo json_encode([
          'success' => $stmt->affected_rows > 0,
          'message' => $stmt->affected_rows > 0
                        ? 'Cancelled'
                        : 'Appointment not found or already cancelled'
        ]);
    } else {
        echo json_encode(['success'=>false,'message'=>$stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

// ============================================================
// 4. INVALID METHOD (fallback -> 405)
// ============================================================
http_response_code(405);
echo json_encode(['success'=>false,'message'=>'Method not allowed']);