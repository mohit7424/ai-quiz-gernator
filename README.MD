# Product Requirements Document (PRD)

## Project Name

Parakh Adaptive Quiz System For Online Assesment

## 1. Overview

A scalable adaptive quiz platform for colleges where students practice subject-wise quizzes. Questions are uploaded via CSV and grouped by academic hierarchy (course → branch → year → semester → subject). The system adapts quiz difficulty based on student performance and provides analytics dashboards for students and instructors.

## 2. Goals

* Provide personalized quiz difficulty based on student understanding.
* Allow administrators to upload large question banks via CSV.
* Support academic hierarchy for quiz management.
* Offer subject mastery dashboards.
* Handle high concurrent student traffic.

## 3. Users

* Students
* Instructors
* Administrators

## 4. Core Features

### Student

* Register using Phone, Email, Roll Number,College id ,course, branch
* **then selects year, semester**
* Personalized adaptive quizzes
* Quiz attempt history
* Dashboard showing subject mastery

### Instructor/Admin

* CSV question upload
* Quiz creation
* Category merging of subjects
* Question performance analytics

## 5.1. quiz Hierarchy

Course
Branch
Year
Semester
Subject
Quiz
Question
### 5.2. quiz assigning Hierarchy

Course
Branch
Year
Semester
Subject

- i am not getting how it will be handled 
by default the student get prepared Quizes for his subjects of that particular semester ( i am confused how they will be uploaded)
the admin have 2 sections of quiz regular quiz that will go into the semester wise things as on above line
another is live quiz admin can merge multiple subjects merge them chose every thing like time,no of quizes no, and a live Now button after the creation and selection of the hierirchy in cascade manner 

## 6. Adaptive Difficulty

Skill score per subject: 0–100

0–40 Easy
41–70 Medium
71–100 Hard

Quiz composition adjusts difficulty mix based on skill.

## 7. Data Model

Entities:
Courses
Branches
Semesters
Subjects
Quizzes
Questions
Students
Attempts
AttemptAnswers
StudentSubjectMastery

## 8. CSV Upload

CSV includes:
quiz_title, subject, course, branch, year, semester, difficulty, question, options, correct_option, explanation

Admin upload pipeline validates and inserts questions.

## 9. Personalization Engine

Uses student_subject_mastery table to adjust difficulty and subject distribution.

## 10. Dashboard

Student dashboard includes:

* Subject mastery scores
* Progress charts
* Weak subjects
* Recent quiz attempts

Admin dashboard includes:

* Question analytics
* Upload history

## 11. APIs

Auth APIs
Quiz APIs
Personalized quiz API
Attempt APIs
Analytics APIs

## 12. Scalability

* Redis caching
* PostgreSQL with indexing
* Read replicas
* Partitioned questions table

## 13. Security

* JWT authentication
* Role-based access
* Secure password hashing

## 14. Metrics

* Quiz completion rate
* Subject mastery improvement
* Question difficulty statistics

## 15. Future Enhancements

* Gamification
* Spaced repetition
* Mobile app
* LMS integration

## 16. Success Metrics

* Student engagement
* Learning improvement
* System uptime


## Project report 
* [click to view](/.github/report.md)