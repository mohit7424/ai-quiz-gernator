import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { AuthRepository } from '../repositories/auth.repository';
import { config } from '../../../config';
import { isForgotPasswordMailConfigured, sendForgotPasswordOtp } from '../../../utils/mailer';

interface RegisterStudentInput {
  email: string;
  password: string;
  roll_no: string;
  name: string;
  phone?: string;
  college_id?: string;
  course_id?: string;
  branch_id?: string;
  year?: number;
  semester?: number;
}

interface RegisterPrivilegedInput {
  email: string;
  password: string;
  name: string;
}

export class AuthService {
  private authRepository: AuthRepository;

  constructor() {
    this.authRepository = new AuthRepository();
  }

  async register(data: RegisterStudentInput) {
    const normalizedEmail = data.email.trim().toLowerCase();
    const {
      password,
      roll_no,
      name,
      phone,
      college_id,
      course_id,
      branch_id,
      year,
      semester,
    } = data;

    const existingUser = await this.authRepository.findUserByEmail(normalizedEmail);
    if (existingUser) {
      throw { status: 400, message: 'User with this email already exists' };
    }

    const password_hash = await bcrypt.hash(password, 12);
    const effectiveRole = 'student';

    const userData = {
      email: normalizedEmail,
      name,
      password_hash,
      role: effectiveRole,
    };

    let studentData = null;
    if (effectiveRole === 'student') {
      const existingStudent = await this.authRepository.findStudentByRollNo(roll_no, college_id);
      if (existingStudent) {
        throw { status: 400, message: 'Student with this roll number already exists' };
      }

      studentData = {
        roll_no,
        name,
        email: normalizedEmail,
        phone,
        password_hash,
        college_id,
        course_id,
        branch_id,
        year,
        semester,
      };
    }

    const user = await this.authRepository.createUser(userData, studentData);
    const token = this.generateToken(user);

    return { user: this.toPublicUser(user), token };
  }

  async registerAdmin(data: RegisterPrivilegedInput, bypassKey: string) {
    if (!config.ADMIN_BYPASS_KEY || bypassKey.trim() !== config.ADMIN_BYPASS_KEY.trim()) {
      throw { status: 403, message: 'Invalid admin bypass key' };
    }

    return await this.createPrivilegedAccount(data, 'admin');
  }

  async createInstructorByAdmin(data: RegisterPrivilegedInput) {
    return await this.createPrivilegedAccount(data, 'instructor');
  }

  async login(email: string, pass: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(normalizedEmail);
    if (!user) {
      throw { status: 401, message: 'Invalid credentials' };
    }

    const isMatch = await bcrypt.compare(pass, user.password_hash);
    if (!isMatch) {
      throw { status: 401, message: 'Invalid credentials' };
    }

    const token = this.generateToken(user);

    return { user: this.toPublicUser(user), token };
  }

  async requestForgotPassword(email: string) {
    if (!isForgotPasswordMailConfigured()) {
      throw { status: 503, message: 'Forgot password is not configured on this server' };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(normalizedEmail);

    // Avoid account enumeration while still indicating accepted request.
    if (!user) {
      return { message: 'If this email exists, an OTP has been sent.' };
    }

    const otp = this.generateOtp();
    const otpHash = this.hashOtp(otp);
    const expiryMinutes = config.FORGOT_PASSWORD_OTP_EXPIRY_MINUTES;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    await this.authRepository.invalidateActivePasswordResetOtps(user.id);
    await this.authRepository.createPasswordResetOtp(user.id, otpHash, expiresAt);
    await sendForgotPasswordOtp(user.email, otp, expiryMinutes);

    return { message: 'If this email exists, an OTP has been sent.' };
  }

  async resetPassword(email: string, otp: string, newPassword: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.authRepository.findUserByEmail(normalizedEmail);
    if (!user) {
      throw { status: 400, message: 'Invalid OTP or email' };
    }

    const otpHash = this.hashOtp(otp);
    const otpRecord = await this.authRepository.findValidPasswordResetOtp(user.id, otpHash);
    if (!otpRecord) {
      throw { status: 400, message: 'Invalid or expired OTP' };
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    await this.authRepository.updateUserPassword(user.id, newPasswordHash);
    await this.authRepository.markPasswordResetOtpUsed(otpRecord.id);

    return { message: 'Password reset successful' };
  }

  private async createPrivilegedAccount(data: RegisterPrivilegedInput, role: 'admin' | 'instructor') {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existingUser = await this.authRepository.findUserByEmail(normalizedEmail);
    if (existingUser) {
      throw { status: 400, message: 'User with this email already exists' };
    }

    const password_hash = await bcrypt.hash(data.password, 12);
    const user = await this.authRepository.createUser({
      email: normalizedEmail,
      name: data.name,
      password_hash,
      role,
    });

    const token = this.generateToken(user);
    return { user: this.toPublicUser(user), token };
  }

  private generateOtp() {
    return (Math.floor(100000 + Math.random() * 900000)).toString();
  }

  private hashOtp(otp: string) {
    return crypto.createHash('sha256').update(otp).digest('hex');
  }

  private generateToken(user: any) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role, student_id: user.student_id },
      config.JWT_SECRET as string,
      { expiresIn: config.JWT_EXPIRES_IN } as any
    );
  }

  private toPublicUser(user: any) {
    const { password_hash, ...safeUser } = user;
    return safeUser;
  }
}
