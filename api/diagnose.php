<?php
header('Content-Type: text/plain'); 
// this file work is to check if the entire php is working perfectly including the db connections

// ============================================================
// 1. PHP RUNNING CHECK (version)
// ============================================================
echo "=== 1. PHP is running ===\n";
echo "PHP version: " . phpversion() . "\n\n";

// ============================================================
// 2. MYSQL CONNECTION CHECK (can we connect?)
// ============================================================
echo "=== 2. Can we connect to MySQL? ===\n";
$conn = new mysqli('localhost', 'root', '', 'clinic_db');
if ($conn->connect_error) {
    echo "❌ FAIL: " . $conn->connect_error . "\n";
    echo "   → Start MySQL in XAMPP, or check DB name.\n";
    exit;
}
echo "✅ Connected to clinic_db\n\n";

// ============================================================
// 3. TABLES EXIST CHECK (users, appointments)
// ============================================================
echo "=== 3. Do the tables exist? ===\n";
$tables = ['users', 'appointments'];
foreach ($tables as $t) {
    $r = $conn->query("SHOW TABLES LIKE '$t'");
    if ($r && $r->num_rows > 0) {
        $count = $conn->query("SELECT COUNT(*) c FROM $t")->fetch_assoc()['c'];
        echo "✅ $t exists ($count rows)\n";
    } else {
        echo "❌ $t MISSING\n";
    }
}
echo "\n";

// ============================================================
// 4. USERS TABLE COLUMNS CHECK (are all columns there?)
// ============================================================
echo "=== 4. Does the users table have the right columns? ===\n";
$expected = ['id','first_name','last_name','email','phone','dob','gender','password_hash','role','created_at'];
$r = $conn->query("SHOW COLUMNS FROM users");
$actual = [];
while ($row = $r->fetch_assoc()) $actual[] = $row['Field'];
foreach ($expected as $col) {
    echo (in_array($col, $actual) ? "✅" : "❌ MISSING:") . " $col\n";
}
echo "\nActual columns: " . implode(', ', $actual) . "\n\n";

// ============================================================
// 5. INSERT TEST ROW (write + cleanup)
// ============================================================
echo "=== 5. Can we INSERT a test row? ===\n";
$email = 'diag_' . time() . '@test.com';
$hash  = password_hash('test1234', PASSWORD_DEFAULT);
$stmt = $conn->prepare(
  "INSERT INTO users (first_name,last_name,email,phone,dob,gender,password_hash,role)
   VALUES ('Diag','Test',?,'0700','1990-01-01','other',?,'patient')"
);
$stmt->bind_param('ss', $email, $hash);
if ($stmt->execute()) {
    echo "Insert worked. New id: " . $stmt->insert_id . "\n";
    echo "   email: $email\n";
    echo "   Now go to phpMyAdmin → clinic_db → users → Browse. You should see Diag Test.\n";
    // clean up
    $conn->query("DELETE FROM users WHERE email='$email'");
    echo "   (test row deleted)\n";
} else {
    echo " Insert FAILED: " . $stmt->error . "\n";
}
$conn->close();