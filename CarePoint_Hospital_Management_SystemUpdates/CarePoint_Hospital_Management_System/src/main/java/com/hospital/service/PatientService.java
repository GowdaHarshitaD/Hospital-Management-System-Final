package com.hospital.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.hospital.dto.PatientRequest;
import com.hospital.entity.Patient;

public interface PatientService {
    List<Patient> getAllPatients();
    Patient getPatientById(Integer patientId);
    Patient createPatient(PatientRequest request);
    Patient updatePatient(Integer patientId, PatientRequest request);
    void deletePatient(Integer patientId);
    List<Patient> findAdmissionsBetween(LocalDate start, LocalDate end);
    List<Patient> findByAilment(String ailment);
    List<Patient> findByDoctor(String doctor);
    List<Map<String, Object>> getDoctorMetrics();
    List<Map<String, Object>> getAilmentMetrics();
}
