package com.hospital.controller;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.hospital.dto.PatientRequest;
import com.hospital.entity.Patient;
import com.hospital.service.PatientService;

@RestController
@RequestMapping("/api/v1/patients")
public class PatientController {

    private final PatientService patientService;

    public PatientController(PatientService patientService) {
        this.patientService = patientService;
    }

    @GetMapping
    public ResponseEntity<List<Patient>> getAllPatients() {
        return ResponseEntity.ok(patientService.getAllPatients());
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<Patient> getPatientById(@PathVariable Integer patientId) {
        return ResponseEntity.ok(patientService.getPatientById(patientId));
    }

    @PostMapping
    public ResponseEntity<Patient> createPatient(@Valid @RequestBody PatientRequest request) {
        Patient saved = patientService.createPatient(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(saved.getPatientId()).toUri();
        return ResponseEntity.created(location).body(saved);
    }

    @PutMapping("/{patientId}")
    public ResponseEntity<Patient> updatePatient(@PathVariable Integer patientId,
                                                  @Valid @RequestBody PatientRequest request) {
        return ResponseEntity.ok(patientService.updatePatient(patientId, request));
    }

    @DeleteMapping("/{patientId}")
    public ResponseEntity<Void> deletePatient(@PathVariable Integer patientId) {
        patientService.deletePatient(patientId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/reports/admissions")
    public ResponseEntity<List<Patient>> reportByAdmissions(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(patientService.findAdmissionsBetween(start, end));
    }

    @GetMapping("/reports/ailment")
    public ResponseEntity<List<Patient>> reportByAilment(@RequestParam String ailment) {
        return ResponseEntity.ok(patientService.findByAilment(ailment));
    }

    @GetMapping("/reports/doctor")
    public ResponseEntity<List<Patient>> reportByDoctor(@RequestParam String doctor) {
        return ResponseEntity.ok(patientService.findByDoctor(doctor));
    }

    @GetMapping("/reports/metrics/doctors")
    public ResponseEntity<List<Map<String, Object>>> doctorMetrics() {
        return ResponseEntity.ok(patientService.getDoctorMetrics());
    }

    @GetMapping("/reports/metrics/ailments")
    public ResponseEntity<List<Map<String, Object>>> ailmentMetrics() {
        return ResponseEntity.ok(patientService.getAilmentMetrics());
    }
}
