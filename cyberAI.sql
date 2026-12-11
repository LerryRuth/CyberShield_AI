CREATE DATABASE IF NOT EXISTS cybershield_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cybershield_db;

CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS submissions (
    submission_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    input_type ENUM('text', 'screenshot') NOT NULL,
    raw_text TEXT NULL,
    screenshot_path VARCHAR(500) NULL,
    ocr_extracted_text TEXT NULL,
    ocr_status ENUM('not_required', 'pending', 'completed', 'failed') NOT NULL DEFAULT 'not_required',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_submissions_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS guidelines (
    guideline_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) NULL,
    title_my VARCHAR(200) NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    description_en TEXT NULL,
    description_my TEXT NULL,
    severity_level ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    managed_by INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_guidelines_admin
        FOREIGN KEY (managed_by) REFERENCES users(user_id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS law_sections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    law_name_my VARCHAR(255) NULL,
    law_name_en VARCHAR(255) NULL,
    section_number VARCHAR(50) NOT NULL,
    section_title_my VARCHAR(255) NULL,
    section_title_en VARCHAR(255) NULL,
    crime_category VARCHAR(100) NULL,
    description_my TEXT NULL,
    description_en TEXT NULL,
    examples_my TEXT NULL,
    examples_en TEXT NULL,
    punishment_my TEXT NULL,
    punishment_en TEXT NULL,
    max_imprisonment VARCHAR(100) NULL,
    fine_info TEXT NULL,
    source_reference VARCHAR(500) NULL,
    uploaded_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_law_sections_user
        FOREIGN KEY (uploaded_by) REFERENCES users(user_id)
        ON DELETE SET NULL,

    INDEX idx_law_sections_category (crime_category),
    INDEX idx_law_sections_section (section_number)
);

CREATE TABLE IF NOT EXISTS detection_results (
    result_id INT AUTO_INCREMENT PRIMARY KEY,
    submission_id INT NOT NULL,
    detected_language VARCHAR(20) NOT NULL DEFAULT 'auto',
    predicted_category VARCHAR(100) NOT NULL,
    confidence_score DECIMAL(5, 4) NULL,
    is_threat BOOLEAN NOT NULL DEFAULT FALSE,
    matched_guideline_id INT NULL,
    matched_law_section_id INT NULL,
    analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_results_submission
        FOREIGN KEY (submission_id) REFERENCES submissions(submission_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_results_guideline
        FOREIGN KEY (matched_guideline_id) REFERENCES guidelines(guideline_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_results_law_section
        FOREIGN KEY (matched_law_section_id) REFERENCES law_sections(id)
        ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS user_reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    result_id INT NULL,
    user_id INT NULL,
    reported_category VARCHAR(100) NOT NULL,
    expected_category VARCHAR(100) NULL,
    notes TEXT NULL,
    screenshot_path VARCHAR(255) NULL,
    status ENUM('pending', 'reviewed', 'resolved', 'dismissed') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_reports_result
        FOREIGN KEY (result_id) REFERENCES detection_results(result_id)
        ON DELETE SET NULL
);

USE cybershield_db;

INSERT INTO users (full_name, email, password_hash, role)
VALUES (
    'CyberShield Admin',
    'adminCyberShield@gmail.com',
    'scrypt:32768:8:1$3sCUOx15w8a3ILC0$f88cff19783d4f16c7525829baed7dd0befe0b835bb946a3dff9302a0c5030e0949fa32d0f571b6f437d2cf9bd9b6a5fdd4c781d9f2dbef47e1a25bada876a1b',
    'admin'
)
ON DUPLICATE KEY UPDATE
    full_name = VALUES(full_name),
    password_hash = VALUES(password_hash),
    role = VALUES(role);