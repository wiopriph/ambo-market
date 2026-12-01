import { object, string } from 'yup';


export const PASSWORD_MIN_LENGTH = 6;

const REQUIRED_MESSAGE = 'Este campo é obrigatório';

const email = string()
  .trim()
  .required(REQUIRED_MESSAGE)
  .email('Introduza um e-mail válido');

const newPassword = string()
  .required(REQUIRED_MESSAGE)
  .min(PASSWORD_MIN_LENGTH, `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres`);

export const loginSchema = object({
  email,
  password: string().required(REQUIRED_MESSAGE),
});

export const registerSchema = object({
  email,
  password: newPassword,
});

export const forgotPasswordSchema = object({ email });

export const newPasswordSchema = object({ password: newPassword });
