import { API_BASE_URL } from '../api/axiosInstance';

const baseUrl = API_BASE_URL || window.location.origin;

const ensureAbsoluteUrl = (pathOrUrl = '') => {
  if (!pathOrUrl) return '';
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }

  const cleaned = pathOrUrl.replace(/^\/+/, '');
  const prefixed = cleaned.startsWith('storage/') ? cleaned : `storage/${cleaned}`;
  return `${baseUrl}/${prefixed}`;
};

export const resolveFileUrl = (pathOrUrl) => {
  return ensureAbsoluteUrl(pathOrUrl);
};

export const resolveAttachmentUrl = (attachment) => {
  if (!attachment) return '';
  return ensureAbsoluteUrl(attachment.url || attachment.file_path);
};

