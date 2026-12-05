package com.hospital.service.impl;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hospital.dto.PatientRequest;
import com.hospital.entity.Patient;
import com.hospital.exception.ResourceNotFoundException;
import com.hospital.repository.PatientRepository;
import com.hospital.service.PatientService;

@Service
@Transactional
public class PatientServiceImpl implements PatientService {

    private final PatientRepository patientRepository;

    public PatientServiceImpl(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Patient> getAllPatients() {
        return patientRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Patient getPatientById(Integer patientId) {
        return patientRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + patientId));
    }

    @Override
    public Patient createPatient(PatientRequest request) {
        Patient patient = new Patient();
        copyRequest(request, patient);
        return patientRepository.save(patient);
    }

    @Override
    public Patient updatePatient(Integer patientId, PatientRequest request) {
        Patient patient = getPatientById(patientId);
        copyRequest(request, patient);
        return patientRepository.save(patient);
    }

    @Override
    public void deletePatient(Integer patientId) {
        Patient patient = getPatientById(patientId);
        patientRepository.delete(patient);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Patient> findAdmissionsBetween(LocalDate start, LocalDate end) {
        if (start == null || end == null) {
            throw new IllegalArgumentException("Both start and end dates are required");
        }
        if (start.isAfter(end)) {
            throw new IllegalArgumentException("Start date must be on or before end date");
        }
        return patientRepository.findByAdmissionDateBetween(start, end);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Patient> findByAilment(String ailment) {
        if (ailment == null || ailment.isBlank()) {
            throw new IllegalArgumentException("Ailment keyword is required");
        }
        return patientRepository.findByAilmentContainingIgnoreCase(ailment.trim());
    }

    @Override
    @Transactional(readOnly = true)
    public List<Patient> findByDoctor(String doctor) {
        if (doctor == null || doctor.isBlank()) {
            throw new IllegalArgumentException("Doctor name is required");
        }
        return patientRepository.findByAssignedDoctorContainingIgnoreCase(doctor.trim());
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getDoctorMetrics() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : patientRepository.countPatientsByDoctor()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("doctor", row[0]);
            item.put("patientCount", row[1]);
            result.add(item);
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAilmentMetrics() {
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : patientRepository.countPatientsByAilment()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("ailment", row[0]);
            item.put("patientCount", row[1]);
            result.add(item);
        }
        return result;
    }

    private void copyRequest(PatientRequest request, Patient patient) {
        patient.setPatientName(request.getPatientName().trim());
        patient.setAge(request.getAge());
        patient.setGender(request.getGender().trim());
        patient.setAdmissionDate(request.getAdmissionDate());
        patient.setAilment(request.getAilment().trim());
        patient.setAssignedDoctor(request.getAssignedDoctor().trim());
    }
}
