import { WATER_PARAMETERS } from './waterParameters';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateEmail(value) {
  if (!value || !value.trim()) return 'validation.emailRequired';
  if (!EMAIL_REGEX.test(value.trim())) return 'validation.emailInvalid';
  return null;
}

export function validateMobile(value) {
  if (!value || !value.trim()) return 'validation.mobileRequired';
  const cleaned = value.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!INDIAN_MOBILE_REGEX.test(cleaned)) return 'validation.mobileInvalid';
  return null;
}

export function validatePassword(value) {
  if (!value) return 'validation.passwordRequired';
  if (value.length < 8) return 'validation.passwordMinLength';
  return null;
}

export function validateWaterParameters(values) {
  const errors = {};
  for (const param of WATER_PARAMETERS) {
    const raw = values[param.key];
    if (raw === '' || raw === null || raw === undefined) {
      errors[param.key] = { key: 'validation.fieldRequired' };
      continue;
    }
    const num = Number(raw);
    if (Number.isNaN(num)) {
      errors[param.key] = { key: 'validation.mustBeNumber' };
      continue;
    }
    if (num < param.min || num > param.max) {
      errors[param.key] = {
        key: 'validation.rangeError',
        params: { min: param.min, max: param.max, unit: param.unit },
      };
    }
  }
  return errors;
}

export function validateShrimpImage(file) {
  if (!file) return { key: 'validation.imageRequired' };
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return { key: 'validation.imageFormatInvalid' };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { key: 'validation.imageTooLarge' };
  }
  return null;
}
