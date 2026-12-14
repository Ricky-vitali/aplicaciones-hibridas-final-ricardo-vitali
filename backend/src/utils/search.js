// La búsqueda se trata como texto literal: se escapan los caracteres especiales de regex.
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Condición de MongoDB "contiene este texto", sin distinguir mayúsculas.
export const contains = (text) => ({ $regex: escapeRegex(text), $options: 'i' });
