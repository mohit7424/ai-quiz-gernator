import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config';
import { errorHandler } from './middleware/error';
import logger from './utils/logger';

import authRoutes from './modules/auth/auth.routes';
import studentRoutes from './modules/student/student.routes';
import quizRoutes from './modules/quiz/quiz.routes';
import adaptiveRoutes from './modules/adaptive/adaptive.routes';
import attemptRoutes from './modules/attempt/attempt.routes';
import adminRoutes from './modules/admin/admin.routes';
import analysisRoutes from './modules/analysis/analysis.routes';
import instructorRoutes from './modules/instructor/instructor.routes';

const app = express();
const port = config.PORT;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: config.CORS_ORIGIN ? config.CORS_ORIGIN.split(',').map((origin) => origin.trim()) : true,
  credentials: true,
}));
app.use(express.json({ limit: config.API_BODY_LIMIT }));
app.use(express.urlencoded({ extended: false, limit: config.API_BODY_LIMIT }));
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) }
}));

app.use('/auth', authRoutes);
app.use('/students', studentRoutes);
app.use('/quizzes', quizRoutes);
app.use('/adaptive', adaptiveRoutes);
app.use('/attempts', attemptRoutes);
app.use('/admin', adminRoutes);
app.use('/instructors', instructorRoutes);
app.use('/analysis', analysisRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.send('Parakh Adaptive Quiz API is running');
});

app.use(errorHandler);

app.listen(port, () => {
  logger.info(`Server is running at http://localhost:${port}`);
});
