<?php
// ============================================================
// SHARED DB CONNECTION — FILE CONTENTS
//  1. RESPONSE HEADERS          (JSON + CORS)
//  2. PREFLIGHT HANDLER         (OPTIONS -> exit)
//  3. DATABASE CONNECTION       (credentials + connect)
//  4. JSON BODY HELPER          (body_json())
// ============================================================

// ============================================================
// 1. RESPONSE HEADERS (JSON + CORS)
// ============================================================
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');


if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

// ============================================================
// 3. DATABASE CONNECTION (credentials + connect)
// ============================================================
$DB_HOST = 'localhost';
$DB_USER = 'root';       // default XAMPP MySQL user
$DB_PASS = '';           // default XAMPP MySQL password is empty here 
$DB_NAME = 'clinic_db';

$conn = new mysqli($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'DB connection failed: ' . $conn->connect_error]);
    exit;
}
$conn->set_charset('utf8mb4');

// ============================================================
// 4. JSON BODY HELPER (body_json())
// ============================================================
function body_json() {
    $raw = file_get_contents('php://input');
    return json_decode($raw, true) ?: [];
}