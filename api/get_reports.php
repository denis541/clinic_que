<?php
// api/get_reports.php 
header('Content-Type: application/json');
require 'db.php'; // Uses your mysqli $conn in the db.php file to contact the db for data

try {
    // 1. Get Overall Totals
    $totalsQuery = "
        SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed,
            SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled,
            SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) as pending
        FROM appointments
    ";
    $result = $conn->query($totalsQuery);
    $totals = $result->fetch_assoc();

    // 2. Get Breakdown by Department
    $deptQuery = "
        SELECT department, COUNT(*) as count 
        FROM appointments 
        GROUP BY department 
        ORDER BY count DESC
    ";
    $deptResult = $conn->query($deptQuery);
    $departments = [];
    while($row = $deptResult->fetch_assoc()) {
        $departments[] = $row;
    }

    // 3. Get Breakdown by Doctor 
    $docQuery = "
        SELECT doctor, COUNT(*) as count 
        FROM appointments 
        GROUP BY doctor 
        ORDER BY count DESC
    ";
    $docResult = $conn->query($docQuery);
    $doctors = [];
    while($row = $docResult->fetch_assoc()) {
        $doctors[] = $row;
    }
// encodes the data as a json for easy formating 
    echo json_encode([
        'success' => true,
        'totals' => $totals,
        'departments' => $departments,
        'doctors' => $doctors
    ]);

} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>