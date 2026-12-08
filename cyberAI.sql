CREATE DATABASE IF NOT EXISTS cybershield_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE cybershield_db;

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE submissions (
    submission_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    input_type ENUM('text', 'screenshot') NOT NULL,
    raw_text TEXT NULL,                        -- Used when input_type = 'text'
    screenshot_path VARCHAR(500) NULL,         -- File path/URL when input_type = 'screenshot'
    ocr_extracted_text TEXT NULL,              -- Output from Preprocessing OCR step
    ocr_status ENUM('not_required', 'pending', 'completed', 'failed') NOT NULL DEFAULT 'not_required',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_submissions_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE CASCADE
);

CREATE TABLE guidelines (
    guideline_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    category VARCHAR(100) NOT NULL,            -- e.g., Cyberbullying, Hate Speech, Doxxing, Harassment
    description TEXT NOT NULL,
    severity_level ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    managed_by INT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT fk_guidelines_admin
        FOREIGN KEY (managed_by) REFERENCES users(user_id)
        ON DELETE RESTRICT
);

CREATE TABLE laws (
    law_id INT AUTO_INCREMENT PRIMARY KEY,
    law_code VARCHAR(80) NOT NULL,             -- e.g., "Section 66A", "Cybercrime Act §12"
    title VARCHAR(255) NOT NULL,
    jurisdiction VARCHAR(100) DEFAULT 'National',
    summary TEXT NOT NULL,
    document_file_path VARCHAR(500) NULL,      -- Uploaded PDF/DOCX legal document path
    uploaded_by INT NOT NULL,                  -- Admin user_id
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_laws_admin
        FOREIGN KEY (uploaded_by) REFERENCES users(user_id)
        ON DELETE RESTRICT
);

