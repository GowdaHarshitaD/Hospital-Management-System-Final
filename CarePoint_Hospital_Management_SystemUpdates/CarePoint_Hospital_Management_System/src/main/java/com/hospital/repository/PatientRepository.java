package com.hospital.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.hospital.entity.Patient;

public interface PatientRepository extends JpaRepository<Patient, Integer> {

    List<Patient> findByAdmissionDateBetween(LocalDate startDate, LocalDate endDate);

    List<Patient> findByAilmentContainingIgnoreCase(String ailment);

    List<Patient> findByAssignedDoctorContainingIgnoreCase(String doctorName);

    @Query("select p.assignedDoctor, count(p) from Patient p group by p.assignedDoctor order by count(p) desc")
    List<Object[]> countPatientsByDoctor();

    @Query("select p.ailment, count(p) from Patient p group by p.ailment order by count(p) desc")
    List<Object[]> countPatientsByAilment();

    @Query("select count(p) from Patient p where lower(p.assignedDoctor) = lower(:doctor)")
    long countByDoctorName(@Param("doctor") String doctor);
}
