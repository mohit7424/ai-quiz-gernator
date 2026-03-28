import { Router } from 'express';
import { HierarchyController } from './controllers/hierarchy.controller';
import { InstructorController } from './controllers/instructor.controller';
import { QuizController } from './controllers/quiz.controller';
import { CategoryController } from './controllers/category.controller';
import { authMiddleware, roleMiddleware } from '../../middleware/auth';

const router: Router = Router();
const hierarchyController = new HierarchyController();
const instructorController = new InstructorController();
const quizController = new QuizController();
const categoryController = new CategoryController();

// 1. PUBLIC/AUTHENTICATED-ONLY (No role needed yet)
router.use(authMiddleware);

// 2. INSTRUCTOR PROFILE (Only instructors)
router.get('/profile/me', instructorController.getProfile);
router.put('/profile/me', instructorController.updateProfile);

// 3. SHARED RESOURCES (Instructors and Admins)
// Group shared routes to be super explicit
const sharedRoles = roleMiddleware(['instructor', 'admin']);

router.post('/upload-csv', sharedRoles, QuizController.uploadMiddleware, quizController.uploadCsv);
router.post('/generate-practice', sharedRoles, quizController.generatePracticeSet);
router.post('/upload-notes', sharedRoles, QuizController.uploadPdfMiddleware, quizController.generatePracticeSetFromNotes);
router.post('/quizzes/merge-subjects', sharedRoles, quizController.createMergeQuiz);
router.get('/question-banks', sharedRoles, quizController.getQuestionBanks);
router.get('/question-banks/:questionBankId/questions', sharedRoles, quizController.getQuestionsByQuestionBank);
router.get('/questions', sharedRoles, quizController.getQuestionsByHierarchy);
router.patch('/question-banks/questions/:questionId', sharedRoles, quizController.updateQuestionInQuestionBank);
router.delete('/question-banks/questions/:questionId', sharedRoles, quizController.archiveQuestionInQuestionBank);
router.post('/quizzes/from-question-bank', sharedRoles, quizController.createQuizFromQuestionBank);
router.post('/quizzes/from-hierarchy', sharedRoles, quizController.createQuizFromHierarchy);
router.post('/quizzes/from-ai', sharedRoles, quizController.createQuizFromAi);

// Analytics explicitly shared
router.get('/analytics/question-stats', sharedRoles, instructorController.getQuestionStats);
router.get('/analytics/student-progress', sharedRoles, instructorController.getStudentProgress);
router.get('/analytics/quiz-analytics', sharedRoles, instructorController.getQuizAnalytics);
router.get('/upload-jobs', sharedRoles, instructorController.getUploadJobs);

// Read-only Hierarchy shared (Students, Instructors need to view courses to select for profile/upload)
const hierarchyRoles = roleMiddleware(['instructor', 'admin', 'student']);
router.get('/courses', hierarchyRoles, hierarchyController.getCourses);
router.get('/courses/:courseId', hierarchyRoles, hierarchyController.getCourseById);
router.get('/courses/:courseId/branches', hierarchyRoles, hierarchyController.getBranchesByCourse);
router.get('/academic-years', hierarchyRoles, hierarchyController.getAcademicYears);
router.get('/semesters', hierarchyRoles, hierarchyController.getSemesters);
router.get('/semesters/:semester/subjects', hierarchyRoles, hierarchyController.getSubjectsBySemester);
router.get('/list-all-subjects', hierarchyRoles, hierarchyController.getAllSubjects);

// 4. ADMIN-ONLY MANAGEMENT
const adminOnly = roleMiddleware(['admin']);

// Manage Instructors
router.get('/', adminOnly, instructorController.getInstructors);
router.get('/analytics/instructor-question-uploads', adminOnly, instructorController.getInstructorQuestionUploads);
router.get('/id/:instructorId', adminOnly, instructorController.getInstructorById);
router.put('/id/:instructorId', adminOnly, instructorController.updateInstructor);
router.delete('/id/:instructorId', adminOnly, instructorController.deleteInstructor);

// Manage Hierarchy
router.post('/courses', adminOnly, hierarchyController.createCourse);
router.put('/courses/:courseId', adminOnly, hierarchyController.updateCourse);
router.delete('/courses/:courseId', adminOnly, hierarchyController.deleteCourse);

router.post('/branches', adminOnly, hierarchyController.createBranch);
router.put('/branches/:branchId', adminOnly, hierarchyController.updateBranch);
router.delete('/branches/:branchId', adminOnly, hierarchyController.deleteBranch);

router.post('/academic-years', adminOnly, hierarchyController.createAcademicYear);
router.put('/academic-years/:yearId', adminOnly, hierarchyController.updateAcademicYear);
router.delete('/academic-years/:yearId', adminOnly, hierarchyController.deleteAcademicYear);


router.post('/subjects', adminOnly, hierarchyController.createSubject);
router.put('/subjects/:subjectId', adminOnly, hierarchyController.updateSubject);
router.delete('/subjects/:subjectId', adminOnly, hierarchyController.deleteSubject);

export default router;
