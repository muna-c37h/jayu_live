import Joi from 'joi';

export const registerSchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().allow('', null).optional(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('client', 'model', 'customer', 'host', 'admin').default('client'),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(60).optional(),
  phone: Joi.string().allow('', null).optional(),
  bio: Joi.string().max(500).allow('', null).optional(),
  avatar: Joi.string().allow('', null).optional(),
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required(),
});
