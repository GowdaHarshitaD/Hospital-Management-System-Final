-- Run this script once in MySQL Workbench or phpMyAdmin.
CREATE DATABASE IF NOT EXISTS hospital_management_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hospital_management_db;

-- The patients table is created/updated automatically by Spring Data JPA
-- when the Spring Boot application starts (spring.jpa.hibernate.ddl-auto=update).
