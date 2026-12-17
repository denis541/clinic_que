<?php
// api/register.php
header('Content-Type: application/json');
require 'db.php'; // This brings in your $conn

$data = json_decode(file_get_contents('php://input'), true);

if (!$data) {
    echo json_encode(['success' => false, 'message' => 'Invalid data']);
    exit;
}

$firstName = $data['firstName'];
$lastName  = $data['lastName'];
$email     = $data['email'];
$phone     = $data['phone'];
$dob       = $data['dob'];
$gender    = $data['gender'];
$password  = $data['password'];

// Hash the password securely
$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

try {
    // Check if email already exists
    $checkStmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $checkStmt->bind_param("s", $email);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();
    
    if ($checkResult->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'Email is already registered']);
        exit;
    }

    // Insert new user (default role is 'patient')
    $stmt = $conn->prepare("INSERT INTO users (first_name, last_name, email, password, phone, dob, gender, role) VALUES (?, ?, ?, ?, ?, ?, ?, 'patient')");
    $stmt->bind_param("sssssss", $firstName, $lastName, $email, $hashedPassword, $phone, $dob, $gender);
    $stmt->execute();
    
    echo json_encode(['success' => true, 'message' => 'Account created successfully']);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Registration failed: ' . $e->getMessage()]);
}
?>